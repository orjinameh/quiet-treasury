import { describe, expect, it } from "vitest";
import { canonicalJson, digestTranscript, hashIp, redactIp } from "../canonical";
import { buildReportData, buildReportMarkdown, buildTranscript, flowLatencyRows } from "../transcript";
import type { Checks, FlowRecord } from "../types";

const baseChecks: Checks = {
  canary: { status: "pass", detail: "blocked" },
  tunnel: { status: "pass", detail: "ready" },
  sourceIp: { status: "pass", detail: "differ" },
  guard: { status: "pass", detail: "active" },
};

function flow(partial: Partial<FlowRecord>): FlowRecord {
  return {
    id: "flow-1",
    label: "eth_blockNumber",
    host: "rpc.example",
    method: "eth_blockNumber",
    phase: "app",
    route: "mixnet",
    status: "ok",
    durationMs: 500,
    timestamp: "2026-12-16T00:00:00.000Z",
    ...partial,
  };
}

describe("canonicalJson", () => {
  it("sorts object keys deeply and omits undefined", () => {
    const value = { b: 1, a: { z: true, y: [3, { d: "x", c: null }] }, skip: undefined };
    expect(canonicalJson(value)).toBe('{"a":{"y":[3,{"c":null,"d":"x"}],"z":true},"b":1}');
  });

  it("produces the same digest regardless of key insertion order", () => {
    const first = { version: 1, checks: { b: true, a: "x" }, flows: [{ status: "ok", method: "m" }] };
    const second = { flows: [{ method: "m", status: "ok" }], checks: { a: "x", b: true }, version: 1 };
    expect(digestTranscript(first)).toBe(digestTranscript(second));
    expect(digestTranscript(first)).toMatch(/^0x[0-9a-f]{64}$/);
  });

  it("changes digest when a check changes", () => {
    const a = { checks: { canary: true } };
    const b = { checks: { canary: false } };
    expect(digestTranscript(a)).not.toBe(digestTranscript(b));
  });
});

describe("redaction and hashing", () => {
  it("redacts IPv4 and masks IPv6", () => {
    expect(redactIp("198.51.100.24")).toBe("198.51.100.x");
    expect(redactIp("2001:db8:abcd::1")).toBe("2001:db8:••••");
    expect(redactIp(null)).toBeNull();
  });

  it("hashes IP with run nonce and never includes raw IP", () => {
    const hashed = hashIp("198.51.100.24", "0xabc");
    expect(hashed).toMatch(/^0x[0-9a-f]{64}$/);
    expect(hashed).not.toContain("198.51.100.24");
    expect(hashIp("198.51.100.24", "0xabc")).toBe(hashed);
    expect(hashIp("198.51.100.24", "0xdef")).not.toBe(hashed);
  });
});

describe("transcript and routing report", () => {
  const transcript = buildTranscript({
    runNonce: "0x1234",
    timestampUtc: "2026-12-16T00:00:00.000Z",
    vault: "0xvault",
    token: "0xtoken",
    recipient: "0xrecipient",
    amount: "1000",
    nonce: 4,
    checks: {
      cspCanaryBlocked: true,
      tunnelReady: true,
      ipsDiffer: true,
      mixnetIpHash: hashIp("198.51.100.24", "0x1234"),
      directIpHash: hashIp("203.0.113.10", "0x1234"),
      leakEvents: 0,
    },
    flows: [
      flow({ id: "1", method: "eth_blockNumber", durationMs: 400 }),
      flow({ id: "2", method: "eth_blockNumber", durationMs: 600 }),
      flow({ id: "3", method: "eth_call", durationMs: 700 }),
      flow({ id: "4", phase: "blocked", route: "blocked", method: "direct-fetch", durationMs: 1 }),
      flow({ id: "5", phase: "canary", route: "blocked", method: "canary", durationMs: 2 }),
    ],
    simulated: false,
  });

  it("excludes blocked flows and blocked phases from transcript", () => {
    expect(transcript.flows).toHaveLength(3);
    expect(transcript.flows.every((f) => f.route === "mixnet")).toBe(true);
    expect(transcript.simulated).toBe(false);
  });

  it("computes median per method", () => {
    const rows = flowLatencyRows([
      flow({ id: "1", method: "eth_blockNumber", durationMs: 400 }),
      flow({ id: "2", method: "eth_blockNumber", durationMs: 600 }),
      flow({ id: "3", method: "eth_call", durationMs: 700 }),
    ]);
    const blockRow = rows.find((r) => r.method === "eth_blockNumber");
    expect(blockRow).toEqual({ method: "eth_blockNumber", samples: 2, medianMs: 500 });
  });

  it("watermarks rehearsal reports and avoids raw IPs", () => {
    const data = buildReportData({
      mode: "rehearsal",
      checks: baseChecks,
      leaks: [],
      flows: [
        flow({ id: "1", method: "eth_blockNumber", durationMs: 400 }),
        flow({ id: "2", method: "eth_call", durationMs: 500 }),
        flow({ id: "3", method: "eth_getCode", durationMs: 450 }),
      ],
      setupMs: 1840,
      directIp: "203.0.113.10",
      mixnetIp: "198.51.100.24",
      digest: digestTranscript(transcript),
      transcript,
      payout: null,
      verified: null,
      vault: "0xvault",
      token: "0xtoken",
    });
    const md = buildReportMarkdown(data);
    expect(md).toContain("REHEARSAL / SIMULATED RUN");
    expect(md).toContain("## 1. Outbound flows");
    expect(md).toContain("## 2. Source IP check");
    expect(md).toContain("## 3. Bypass check");
    expect(md).toContain("## 4. Latency");
    expect(md).toContain("## 5. Route attestation");
    expect(md).toContain("203.0.113.x");
    expect(md).not.toContain("203.0.113.10");
    expect(md).not.toContain("198.51.100.24");
  });
});
