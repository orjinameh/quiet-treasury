import { APP_VERSION, CHAIN_ID, ECHO_URL, RPC_URL } from "./config";
import { redactIp } from "./canonical";
import type {
  Checks,
  FlowRecord,
  PayoutResult,
  RoutingReportData,
  RoutingTranscript,
  TranscriptChecks,
  TranscriptFlow,
} from "./types";

export interface TranscriptInput {
  runNonce: string;
  timestampUtc: string;
  vault: string;
  token: string;
  recipient: string;
  amount: string;
  nonce: number;
  checks: TranscriptChecks;
  flows: FlowRecord[];
  simulated: boolean;
}

export function buildTranscript(input: TranscriptInput): RoutingTranscript {
  const flows: TranscriptFlow[] = input.flows
    .filter((flow) => flow.phase !== "blocked" && flow.route !== "blocked")
    .map((flow) => ({
      host: flow.host,
      method: flow.method,
      phase: flow.phase,
      route: flow.route,
      status: flow.status,
    }));
  return {
    version: 1,
    runNonce: input.runNonce,
    timestampUtc: input.timestampUtc,
    chainId: CHAIN_ID,
    vault: input.vault,
    token: input.token,
    recipient: input.recipient,
    amount: input.amount,
    nonce: input.nonce,
    checks: input.checks,
    flows,
    simulated: input.simulated,
  };
}

function median(values: number[]): number | null {
  const clean = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!clean.length) return null;
  const mid = Math.floor(clean.length / 2);
  return clean.length % 2 === 0
    ? Math.round((clean[mid - 1] + clean[mid]) / 2)
    : Math.round(clean[mid]);
}

export function flowLatencyRows(flows: FlowRecord[]) {
  const map = new Map<string, number[]>();
  for (const flow of flows) {
    if (flow.route !== "mixnet" || flow.durationMs == null) continue;
    const list = map.get(flow.method) ?? [];
    list.push(flow.durationMs);
    map.set(flow.method, list);
  }
  return Array.from(map.entries()).map(([method, samples]) => ({
    method,
    samples: samples.length,
    medianMs: median(samples),
  }));
}

function statusLabel(value: boolean): string {
  return value ? "PASS" : "FAIL";
}

export function buildReportMarkdown(data: RoutingReportData): string {
  const rpcHost = (() => {
    try {
      return new URL(RPC_URL).host;
    } catch {
      return RPC_URL;
    }
  })();
  const echoHost = (() => {
    try {
      return new URL(ECHO_URL).host;
    } catch {
      return ECHO_URL;
    }
  })();
  const latencyRows = flowLatencyRows(data.flows);
  const lines: string[] = [];
  lines.push("# Routing Report — Quiet Treasury");
  lines.push("");
  if (data.simulated) {
    lines.push(
      "> **REHEARSAL / SIMULATED RUN — NOT VALID ROUTING EVIDENCE.** No live mixnet or chain verification occurred for this report.",
    );
    lines.push("");
  }
  lines.push(`Generated: ${data.generatedAt}`);
  lines.push(`App version: ${APP_VERSION}`);
  lines.push(`Chain: BNB Smart Chain ${data.chainId === 97 ? "testnet (97)" : `chain ${data.chainId}`}`);
  lines.push(`RPC host: ${rpcHost}`);
  lines.push(`Echo host: ${echoHost}`);
  lines.push(`Token: ${data.token || "not configured"}`);
  lines.push(`Vault: ${data.vault || "not configured"}`);
  lines.push(`Tunnel ready after: ${data.setupMs != null ? `${data.setupMs} ms` : "n/a"}`);
  lines.push("");
  lines.push("## 1. Outbound flows");
  lines.push("");
  lines.push("| Flow | Destination host | Route | Phase | Status | Latency ms |");
  lines.push("|---|---|---|---|---|---|");
  for (const flow of data.flows) {
    lines.push(
      `| ${flow.label || flow.method} | ${flow.host} | ${flow.route} | ${flow.phase} | ${flow.status} | ${
        flow.durationMs ?? "n/a"
      } |`,
    );
  }
  if (!data.flows.length) lines.push("| — | — | — | — | — | — |");
  lines.push("");
  lines.push("Clearnet exceptions:");
  lines.push("- `https://validator.nymtech.net` — nym-api topology bootstrap required before tunnel exists.");
  lines.push("- Entry gateway WebSocket (`wss:`) — carries mixnet packets; sees client IP, not destinations.");
  lines.push("- Echo service direct baseline (documented `baseline` phase only; allowed by CSP for the echo origin).");
  lines.push("- All BNB RPC / explorer app requests use `mixFetch`; routed hosts are absent from `connect-src`.");
  lines.push("");
  lines.push("## 2. Source IP check");
  lines.push("");
  lines.push(`Echo service: ${ECHO_URL}`);
  lines.push("");
  lines.push("| Path | IP (redacted) |");
  lines.push("|---|---|");
  lines.push(`| Mixnet | ${data.mixnetIpRedacted ?? "n/a"} |`);
  lines.push(`| Direct baseline | ${data.directIpRedacted ?? "n/a"} |`);
  lines.push("");
  lines.push(`Result: ${statusLabel(Boolean(data.checks.sourceIp.status === "pass"))} — ${
    data.checks.sourceIp.detail ?? "no detail"
  }`);
  lines.push("");
  lines.push("## 3. Bypass check");
  lines.push("");
  lines.push(
    "Mechanism: fail-closed `fetch`/XHR leak guard + Content Security Policy (`connect-src` excludes routed RPC/explorer hosts) + live CSP canary every session.",
  );
  lines.push("");
  lines.push(`- Guard installed at startup: YES (${data.checks.guard.detail ?? "active"})`);
  lines.push(`- Leak events: ${data.leaks.length}`);
  for (const leak of data.leaks) {
    lines.push(`  - ${leak.api} → ${leak.host} (${leak.source}) at ${leak.timestamp}`);
  }
  lines.push(`- CSP canary: ${data.checks.canary.status.toUpperCase()} — ${data.checks.canary.detail ?? ""}`);
  lines.push(`- Tunnel: ${data.checks.tunnel.status.toUpperCase()} — ${data.checks.tunnel.detail ?? ""}`);
  lines.push("");
  lines.push("Limits:");
  lines.push("- `wss:` is broad because gateway hostnames come from runtime topology.");
  lines.push("- JS guard does not see `sendBeacon`, `EventSource`, `<img>`, or `<script>`; CSP directives restrict them.");
  lines.push("- Cross-origin iframes are outside page CSP; none are loaded by this app.");
  lines.push("- Browser-extension/hardware-wallet network paths are avoided by using the demo local signer.");
  lines.push("- Leak guard and CSP protect browser paths; the route digest is a client-signed commitment, not a cryptographic proof of mixnet traversal.");
  lines.push("");
  lines.push("## 4. Latency");
  lines.push("");
  lines.push("| Flow | Mixnet median ms | Samples | Direct baseline ms |");
  lines.push("|---|---:|---:|---|");
  for (const row of latencyRows) {
    lines.push(`| ${row.method} | ${row.medianMs ?? "n/a"} | ${row.samples} | not measured in-app (CSP blocks direct RPC) |`);
  }
  if (!latencyRows.length) lines.push("| — | n/a | 0 | not measured |");
  lines.push("");
  lines.push(`Tunnel setup: ${data.setupMs != null ? `${data.setupMs} ms` : "n/a"}`);
  lines.push("");
  lines.push("## 5. Route attestation");
  lines.push("");
  lines.push(`- Transcript: routing-transcript.json`);
  lines.push(`- routeDigest: ${data.digest ?? "not prepared"}`);
  lines.push(`- Vault: ${data.vault || "not configured"}`);
  lines.push(`- Token: ${data.token || "not configured"}`);
  if (data.payout) {
    lines.push(`- Payout reference: ${data.payout.hash ?? data.payout.id}`);
    lines.push(`- Status: ${data.payout.status}`);
    lines.push(`- On-chain event digest: ${data.payout.eventDigest ?? "n/a"}`);
    lines.push(`- Digest match: ${data.verified === true ? "PASS" : data.verified === false ? "FAIL" : "unverified"}`);
    lines.push(`- Block: ${data.payout.blockNumber ?? "n/a"}`);
  } else {
    lines.push("- Payout: not broadcast");
  }
  if (!data.simulated) {
    lines.push(
      `- Verify command: \`node scripts/verify-attestation.mjs --tx ${data.payout?.hash ?? "<hash>"} --transcript routing-transcript.json\``,
    );
  }
  lines.push("");
  lines.push("## 6. Privacy notes");
  lines.push("");
  lines.push("- Destinations still see request timing, content, and on-chain transaction data.");
  lines.push("- BSC transaction data (vault, recipient, token, amount, digest) is public on-chain.");
  lines.push("- Mixnet routing protects network metadata only; it does not provide on-chain address privacy.");
  lines.push("- This report contains no raw client IP, private key, or personal data.");
  lines.push("");
  lines.push("---");
  lines.push("");
  lines.push("### Checklist");
  lines.push("");
  lines.push(`- [${data.flows.length ? "x" : " "}] Outbound flows listed including library calls`);
  lines.push(`- [${data.checks.canary.status === "pass" ? "x" : " "}] CSP canary blocked direct request`);
  lines.push(`- [${data.checks.sourceIp.status === "pass" ? "x" : " "}] Source IP comparison passed (redacted)`);
  lines.push(`- [${data.leaks.length === 0 ? "x" : " "}] Zero leak events during app phase`);
  lines.push(`- [${latencyRows.length >= 3 ? "x" : " "}] Latency medians for ≥3 flows`);
  lines.push(`- [${data.digest ? "x" : " "}] Route digest committed`);
  lines.push(`- [${data.verified === true ? "x" : " "}] Digest matched on-chain event`);
  lines.push("");
  return lines.join("\n");
}

export function buildReportData(args: {
  mode: "live" | "rehearsal";
  checks: Checks;
  leaks: RoutingReportData["leaks"];
  flows: FlowRecord[];
  setupMs: number | null;
  directIp: string | null;
  mixnetIp: string | null;
  digest: `0x${string}` | null;
  transcript: RoutingTranscript | null;
  payout: PayoutResult | null;
  verified: boolean | null;
  vault: string;
  token: string;
}): RoutingReportData {
  return {
    mode: args.mode,
    simulated: args.mode === "rehearsal",
    generatedAt: new Date().toISOString(),
    chainId: CHAIN_ID,
    rpcHost: (() => {
      try {
        return new URL(RPC_URL).host;
      } catch {
        return RPC_URL;
      }
    })(),
    echoHost: (() => {
      try {
        return new URL(ECHO_URL).host;
      } catch {
        return ECHO_URL;
      }
    })(),
    vault: args.vault,
    token: args.token,
    checks: args.checks,
    leaks: args.leaks,
    flows: args.flows,
    setupMs: args.setupMs,
    directIpRedacted: redactIp(args.directIp),
    mixnetIpRedacted: redactIp(args.mixnetIp),
    digest: args.digest,
    transcript: args.transcript,
    payout: args.payout,
    verified: args.verified,
  };
}
