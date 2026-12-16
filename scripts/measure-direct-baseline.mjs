#!/usr/bin/env node
/**
 * Direct clearnet latency baseline for BSC testnet JSON-RPC.
 *
 * The browser app intentionally blocks direct RPC via CSP, so it cannot measure
 * a direct baseline in-app. Run this script from a clearnet host to produce a
 * separate baseline file alongside the app's mixnet routing report.
 *
 * Usage:
 *   node scripts/measure-direct-baseline.mjs \
 *     [--rpc https://data-seed-prebsc-1-s1.bnbchain.org:8545] \
 *     [--samples 5] \
 *     [--out evidence/direct-baseline.json]
 *
 * The output is latency evidence only. It does not prove mixnet routing and
 * must never be presented as a routing report or attestation.
 */
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) {
      args[key.slice(2)] = true;
    } else {
      args[key.slice(2)] = value;
      i += 1;
    }
  }
  return args;
}

const args = parseArgs(process.argv);
const rpcUrl =
  args.rpc || process.env.BSC_TESTNET_RPC_URL || "https://data-seed-prebsc-1-s1.bnbchain.org:8545";
const samples = Math.max(1, Number(args.samples || 5));
const outPath = args.out || "evidence/direct-baseline.json";

const calls = [
  { method: "eth_chainId", params: [] },
  { method: "eth_blockNumber", params: [] },
  { method: "eth_getBalance", params: ["0x0000000000000000000000000000000000000001", "latest"] },
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : Math.round(sorted[mid]);
}

async function rpc(method, params, id) {
  const started = performance.now();
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    signal: AbortSignal.timeout(30_000),
  });
  const durationMs = Math.round(performance.now() - started);
  if (!res.ok) throw new Error(`${method} HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(`${method} RPC error: ${body.error.message || JSON.stringify(body.error)}`);
  return { durationMs, result: body.result };
}

async function main() {
  const rows = [];
  let id = 1;
  for (const call of calls) {
    const durations = [];
    for (let i = 0; i < samples; i += 1) {
      const { durationMs } = await rpc(call.method, call.params, id++);
      durations.push(durationMs);
    }
    rows.push({
      method: call.method,
      samples: durations.length,
      durationsMs: durations,
      medianMs: median(durations),
    });
  }

  const report = {
    kind: "direct-clearnet-baseline",
    note:
      "Clearnet latency baseline only. NOT a routing report, NOT proof of mixnet traversal, and NOT valid routing evidence on its own.",
    rpcUrl,
    measuredAt: new Date().toISOString(),
    samplesPerFlow: samples,
    flows: rows,
  };

  const outDir = path.dirname(outPath);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));

  console.log(`Direct clearnet baseline — ${rpcUrl}`);
  console.log("| Flow | Samples | Median ms |");
  console.log("|---|---:|---:|");
  for (const row of rows) {
    console.log(`| ${row.method} | ${row.samples} | ${row.medianMs} |`);
  }
  console.log(`\nWrote ${outPath} (not a routing report).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
