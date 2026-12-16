#!/usr/bin/env node
/**
 * Judge verifier for Quiet Treasury route attestations.
 *
 * Usage:
 *   node scripts/verify-attestation.mjs \
 *     --tx 0x<hash> \
 *     --transcript routing-transcript.json \
 *     [--rpc https://data-seed-prebsc-1-s1.bnbchain.org:8545]
 *
 * Recomputes keccak256(canonicalJson(transcript)) and checks it equals the
 * routeDigest emitted in PayoutExecuted by the vault encoded in the tx.
 */
import fs from "node:fs";
import { createPublicClient, decodeEventLog, http, keccak256, parseAbi, stringToBytes } from "viem";

const vaultAbi = parseAbi([
  "event PayoutExecuted(uint256 indexed payoutId, address indexed token, address indexed recipient, uint256 amount, bytes32 routeDigest)",
]);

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

function canonicalJson(value) {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Non-finite number in transcript");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  throw new Error(`Unsupported transcript value: ${typeof value}`);
}

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

const args = parseArgs(process.argv);
if (!args.tx || !args.transcript) {
  console.error(
    "Usage: node scripts/verify-attestation.mjs --tx <hash> --transcript <file> [--rpc <url>]",
  );
  process.exit(2);
}

const rpcUrl =
  args.rpc || process.env.BSC_TESTNET_RPC_URL || "https://data-seed-prebsc-1-s1.bnbchain.org:8545";

let transcript;
try {
  transcript = JSON.parse(fs.readFileSync(args.transcript, "utf8"));
} catch (error) {
  fail(`Could not read transcript: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

if (transcript.simulated === true) {
  fail("Transcript is marked simulated: true. Rehearsal runs are not valid routing evidence.");
  process.exit(1);
}

const expectedDigest = keccak256(stringToBytes(canonicalJson(transcript)));
const client = createPublicClient({ transport: http(rpcUrl, { timeout: 45_000 }) });

try {
  const receipt = await client.getTransactionReceipt({ hash: args.tx });
  if (receipt.status !== "success") {
    fail(`Transaction reverted (status ${receipt.status}).`);
    process.exit(1);
  }
  if (!transcript.vault || !/^0x[a-fA-F0-9]{40}$/.test(transcript.vault)) {
    fail("Transcript has no valid vault address.");
    process.exit(1);
  }
  let event = null;
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== transcript.vault.toLowerCase()) continue;
    try {
      const decoded = decodeEventLog({
        abi: vaultAbi,
        eventName: "PayoutExecuted",
        data: log.data,
        topics: log.topics,
      });
      if (decoded.eventName === "PayoutExecuted") {
        event = decoded.args;
        break;
      }
    } catch {
      // unrelated log from vault
    }
  }
  if (!event) {
    fail("No PayoutExecuted event from the transcript vault in this transaction.");
    process.exit(1);
  }
  const matches = event.routeDigest.toLowerCase() === expectedDigest.toLowerCase();
  const tokenMatches =
    !transcript.token ||
    !/^0x[a-fA-F0-9]{40}$/.test(transcript.token) ||
    event.token.toLowerCase() === transcript.token.toLowerCase();
  const recipientMatches =
    !transcript.recipient ||
    event.recipient.toLowerCase() === transcript.recipient.toLowerCase();
  const amountMatches = !transcript.amount || event.amount.toString() === String(transcript.amount);

  console.log(`tx:              ${args.tx}`);
  console.log(`block:           ${receipt.blockNumber}`);
  console.log(`vault:           ${transcript.vault}`);
  console.log(`payoutId:        ${event.payoutId}`);
  console.log(`computed digest: ${expectedDigest}`);
  console.log(`event digest:    ${event.routeDigest}`);
  console.log(`token/recipient/amount match: ${tokenMatches && recipientMatches && amountMatches}`);
  if (!matches) {
    fail("Computed transcript digest does not match on-chain PayoutExecuted.routeDigest.");
    process.exit(1);
  }
  if (!tokenMatches || !recipientMatches || !amountMatches) {
    fail("PayoutExecuted token/recipient/amount does not match the transcript.");
    process.exit(1);
  }
  console.log("PASS: routeDigest and payout parameters match.");
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
