import type { SetupMixTunnelOpts } from "@nymproject/mix-fetch";
import { RPC_URL } from "./config";
import { getRawFetch, setBaselineAllowed } from "./guard";

type NymModule = typeof import("@nymproject/mix-fetch");

let nymModulePromise: Promise<NymModule> | null = null;

async function loadNym(): Promise<NymModule> {
  if (!nymModulePromise) {
    nymModulePromise = import("@nymproject/mix-fetch");
  }
  return nymModulePromise;
}

export async function nymMixFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const mod = await loadNym();
  return mod.mixFetch(input as string | URL | Request, init);
}

export async function setupNymTunnel(
  opts: SetupMixTunnelOpts = {},
  timeoutMs = 75_000,
): Promise<{ state: unknown; elapsedMs: number }> {
  const mod = await loadNym();
  const started = performance.now();
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    await Promise.race([
      mod.setupMixTunnel({ connectTimeoutMs: 30_000, ...opts }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Tunnel setup timed out")), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
  const state = mod.getTunnelState();
  return { state, elapsedMs: Math.round(performance.now() - started) };
}

export async function disconnectNymTunnel(): Promise<void> {
  try {
    const mod = await loadNym();
    await mod.disconnectMixTunnel();
  } catch {
    // ignore cleanup failures
  }
}

export interface CanaryResult {
  blocked: boolean;
  blockedUri: string | null;
  detail: string;
}

function isIp(value: string): boolean {
  return (
    /^(\d{1,3}\.){3}\d{1,3}$/.test(value) ||
    /^[0-9a-fA-F:]{2,39}$/.test(value) && value.includes(":")
  );
}

/**
 * Deliberately attempts a direct POST from the page to the routed RPC host.
 * Success requires BOTH a rejected fetch AND a CSP violation event: a page
 * without the connect-src policy must fail closed.
 */
export async function runCspCanary(rpcUrl = RPC_URL, timeoutMs = 6000): Promise<CanaryResult> {
  const rawFetch = getRawFetch();
  let violationUri: string | null = null;
  const onViolation = (event: SecurityPolicyViolationEvent) => {
    if (
      event.effectiveDirective === "connect-src" ||
      event.violatedDirective === "connect-src"
    ) {
      violationUri = event.blockedURI || "connect-src";
    }
  };
  document.addEventListener("securitypolicyviolation", onViolation);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let fetchRejected = false;
  let errorDetail = "";
  try {
    await rawFetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal: controller.signal,
    });
  } catch (error) {
    fetchRejected = true;
    errorDetail = error instanceof Error ? error.message : String(error);
  } finally {
    clearTimeout(timer);
  }
  // Give the browser a tick to dispatch securitypolicyviolation.
  await new Promise((resolve) => setTimeout(resolve, 250));
  document.removeEventListener("securitypolicyviolation", onViolation);

  if (fetchRejected && violationUri) {
    return {
      blocked: true,
      blockedUri: violationUri,
      detail: `connect-src blocked direct request (${violationUri})`,
    };
  }
  if (fetchRejected && !violationUri) {
    return {
      blocked: false,
      blockedUri: null,
      detail: "Request rejected but no CSP violation was observed; fail closed.",
    };
  }
  return {
    blocked: false,
    blockedUri: null,
    detail: errorDetail || "Direct request was not blocked by CSP.",
  };
}

export async function fetchDirectIp(echoUrl: string): Promise<string> {
  const rawFetch = getRawFetch();
  setBaselineAllowed(true);
  try {
    const res = await rawFetch(echoUrl, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`Echo service returned HTTP ${res.status}`);
    const ip = (await res.text()).trim();
    if (!isIp(ip)) throw new Error("Echo service returned an invalid IP");
    return ip;
  } finally {
    setBaselineAllowed(false);
  }
}

export async function fetchMixnetIp(echoUrl: string): Promise<string> {
  const mod = await loadNym();
  const res = await mod.mixFetch(echoUrl, {
    method: "GET",
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Mixnet echo returned HTTP ${res.status}`);
  const ip = (await res.text()).trim();
  if (!isIp(ip)) throw new Error("Mixnet echo returned an invalid IP");
  return ip;
}
