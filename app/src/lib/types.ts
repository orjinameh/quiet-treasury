export type RunMode = "live" | "rehearsal";

export type CheckStatus = "idle" | "running" | "pass" | "fail";

export interface CheckResult {
  status: CheckStatus;
  detail?: string;
  simulated?: boolean;
  at?: string;
}

export interface FlowRecord {
  id: string;
  label: string;
  host: string;
  method: string;
  phase: "canary" | "setup" | "warmup" | "app" | "baseline" | "blocked";
  route: "mixnet" | "clearnet" | "blocked";
  status: "ok" | "error" | "blocked";
  durationMs: number | null;
  timestamp: string;
  simulated?: boolean;
}

export interface LeakEvent {
  id: string;
  host: string;
  url: string;
  api: "fetch" | "xhr" | "csp-fixture";
  source: "guard" | "fixture";
  timestamp: string;
}

export interface Checks {
  canary: CheckResult;
  tunnel: CheckResult;
  sourceIp: CheckResult;
  guard: CheckResult;
}

export interface TranscriptChecks {
  cspCanaryBlocked: boolean;
  tunnelReady: boolean;
  ipsDiffer: boolean;
  mixnetIpHash: string;
  directIpHash: string;
  leakEvents: number;
}

export interface TranscriptFlow {
  host: string;
  method: string;
  phase: string;
  route: string;
  status: string;
}

export interface RoutingTranscript {
  version: 1;
  runNonce: string;
  timestampUtc: string;
  chainId: number;
  vault: string;
  token: string;
  recipient: string;
  amount: string;
  nonce: number;
  checks: TranscriptChecks;
  flows: TranscriptFlow[];
  simulated: boolean;
}

export interface PreparedPayout {
  transcript: RoutingTranscript;
  digest: `0x${string}`;
  amountWei: bigint;
  amountDisplay: string;
  recipient: `0x${string}`;
  nonce: number;
  gasEstimate: bigint | null;
  simulated: boolean;
}

export interface PayoutResult {
  id: string;
  hash: `0x${string}` | null;
  status: "pending" | "confirmed" | "rehearsal";
  digest: `0x${string}`;
  eventDigest: `0x${string}` | null;
  payoutId: string | null;
  blockNumber: string | null;
  explorerUrl: string | null;
  simulated: boolean;
  at: string;
}

export interface RoutingReportData {
  mode: RunMode;
  simulated: boolean;
  generatedAt: string;
  chainId: number;
  rpcHost: string;
  echoHost: string;
  vault: string;
  token: string;
  checks: Checks;
  leaks: LeakEvent[];
  flows: FlowRecord[];
  setupMs: number | null;
  directIpRedacted: string | null;
  mixnetIpRedacted: string | null;
  digest: `0x${string}` | null;
  transcript: RoutingTranscript | null;
  payout: PayoutResult | null;
  verified: boolean | null;
}
