import { ECHO_URL, EXPLORER_URL, RPC_URL } from "./config";
import type { LeakEvent } from "./types";

type LeakListener = (event: LeakEvent) => void;

interface GuardState {
  installed: boolean;
  baselineAllowed: boolean;
  rawFetch: typeof fetch | null;
  listeners: Set<LeakListener>;
  originalXhrOpen: XMLHttpRequest["open"] | null;
}

declare global {
  interface Window {
    __quietTreasuryGuard?: GuardState;
  }
}

const ROUTED_HOSTS = new Set<string>(
  [RPC_URL, EXPLORER_URL]
    .map((url) => safeHost(url))
    .filter((host): host is string => Boolean(host)),
);
const ECHO_HOST = safeHost(ECHO_URL);

function safeHost(raw: string): string | null {
  try {
    return new URL(raw).host;
  } catch {
    return null;
  }
}

function isSameOrigin(url: URL): boolean {
  return typeof window !== "undefined" && url.origin === window.location.origin;
}

function shouldBlockDirect(rawUrl: string): { blocked: boolean; host: string } {
  let url: URL;
  try {
    url = new URL(rawUrl, typeof window !== "undefined" ? window.location.href : "http://localhost");
  } catch {
    return { blocked: false, host: "" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { blocked: false, host: url.host };
  }
  if (isSameOrigin(url)) return { blocked: false, host: url.host };
  const host = url.host;
  const state = typeof window !== "undefined" ? window.__quietTreasuryGuard : undefined;
  if (host === ECHO_HOST && state?.baselineAllowed) {
    return { blocked: false, host };
  }
  // Any cross-origin browser request is treated as a potential leak.
  return { blocked: true, host };
}

function emitLeak(partial: Omit<LeakEvent, "id" | "timestamp">): void {
  if (typeof window === "undefined" || !window.__quietTreasuryGuard) return;
  const event: LeakEvent = {
    ...partial,
    id: `leak-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
  };
  window.__quietTreasuryGuard.listeners.forEach((listener) => listener(event));
}

export class DirectRequestBlockedError extends Error {
  host: string;
  constructor(host: string, url: string) {
    super(`Blocked direct request to ${host}. Routed hosts must use mixFetch.`);
    this.name = "DirectRequestBlockedError";
    this.host = host;
    this.url = url;
  }
  url: string;
}

export function installGuard(): void {
  if (typeof window === "undefined" || window.__quietTreasuryGuard?.installed) return;

  const rawFetch = window.fetch.bind(window);
  const originalXhrOpen = XMLHttpRequest.prototype.open;

  const state: GuardState = {
    installed: true,
    baselineAllowed: false,
    rawFetch,
    listeners: new Set(),
    originalXhrOpen,
  };
  window.__quietTreasuryGuard = state;

  const guardedFetch: typeof fetch = async (input, init) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const decision = shouldBlockDirect(url);
    if (decision.blocked) {
      emitLeak({ host: decision.host, url, api: "fetch", source: "guard" });
      throw new DirectRequestBlockedError(decision.host, url);
    }
    return rawFetch(input, init);
  };
  window.fetch = guardedFetch;

  XMLHttpRequest.prototype.open = function patchedOpen(
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    ...rest: unknown[]
  ) {
    const rawUrl = typeof url === "string" ? url : url.toString();
    const decision = shouldBlockDirect(rawUrl);
    if (decision.blocked) {
      emitLeak({ host: decision.host, url: rawUrl, api: "xhr", source: "guard" });
      throw new DirectRequestBlockedError(decision.host, rawUrl);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (originalXhrOpen as any).call(this, method, url, ...rest);
  } as XMLHttpRequest["open"];
}

export function setBaselineAllowed(allowed: boolean): void {
  if (typeof window === "undefined" || !window.__quietTreasuryGuard) return;
  window.__quietTreasuryGuard.baselineAllowed = allowed;
}

export function onLeak(listener: LeakListener): () => void {
  if (typeof window === "undefined" || !window.__quietTreasuryGuard) return () => {};
  window.__quietTreasuryGuard.listeners.add(listener);
  return () => {
    window.__quietTreasuryGuard?.listeners.delete(listener);
  };
}

export function getRawFetch(): typeof fetch {
  if (typeof window === "undefined") return fetch;
  return window.__quietTreasuryGuard?.rawFetch ?? window.fetch.bind(window);
}

export function guardMeta(): { routedHosts: string[]; echoHost: string | null } {
  return { routedHosts: Array.from(ROUTED_HOSTS), echoHost: ECHO_HOST };
}
