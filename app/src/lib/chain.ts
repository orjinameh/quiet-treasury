import {
  createPublicClient,
  createWalletClient,
  decodeEventLog,
  http,
  parseAbi,
  type Address,
  type Hash,
  type PublicClient,
  type TransactionReceipt,
} from "viem";
import { bsc, bscTestnet } from "viem/chains";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { CHAIN_ID, RPC_URL } from "./config";
import { nymMixFetch } from "./nym";
import type { FlowRecord } from "./types";

export const activeChain = CHAIN_ID === 56 ? bsc : bscTestnet;

export const erc20Abi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function faucet()",
  "function ownerMint(address to, uint256 amount)",
  "function lastFaucetAt(address owner) view returns (uint256)",
]);

export const vaultAbi = parseAbi([
  "function executePayout(address token, address recipient, uint256 amount, bytes32 routeDigest) returns (uint256)",
  "function usedRouteDigests(bytes32 routeDigest) view returns (bool)",
  "function payoutCount() view returns (uint256)",
  "function owner() view returns (address)",
  "event PayoutExecuted(uint256 indexed payoutId, address indexed token, address indexed recipient, uint256 amount, bytes32 routeDigest)",
]);

export type FlowSink = (
  flow: Omit<FlowRecord, "id" | "timestamp"> & { simulated?: boolean },
) => void;

function jsonRpcMethodFromInit(init?: RequestInit): string {
  try {
    const body = init?.body;
    if (typeof body === "string") {
      const parsed = JSON.parse(body) as { method?: unknown };
      if (typeof parsed.method === "string") return parsed.method;
    }
  } catch {
    // not JSON-RPC
  }
  return "POST";
}

function hostOf(input: RequestInfo | URL): string {
  try {
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    return new URL(raw).host;
  } catch {
    return "unknown";
  }
}

/**
 * Fetch implementation for viem's http transport. Every RPC call goes through
 * mixFetch (or the provided rehearsal fetch), and every call is recorded with
 * method, host, route, status and latency.
 */
export function createRecordedFetch(sink: FlowSink, realMixnet = true): typeof fetch {
  return async (input, init) => {
    const host = hostOf(input);
    const method = jsonRpcMethodFromInit(init);
    const started = performance.now();
    try {
      const response = realMixnet
        ? await nymMixFetch(input, init)
        : await new Response(
            JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              result: "0x1",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
      sink({
        label: `${method}`,
        host,
        method,
        phase: "app",
        route: realMixnet ? "mixnet" : "mixnet",
        status: response.ok ? "ok" : "error",
        durationMs: Math.round(performance.now() - started),
        simulated: !realMixnet,
      });
      return response;
    } catch (error) {
      sink({
        label: `${method}`,
        host,
        method,
        phase: "app",
        route: "mixnet",
        status: "error",
        durationMs: Math.round(performance.now() - started),
        simulated: !realMixnet,
      });
      throw error;
    }
  };
}

export function createMixPublicClient(fetchFn: typeof fetch): PublicClient {
  return createPublicClient({
    chain: activeChain,
    transport: http(RPC_URL, {
      fetchFn,
      timeout: 60_000,
      retryCount: 1,
    }),
  }) as PublicClient;
}

export function createMixWalletClient(privateKey: `0x${string}`, fetchFn: typeof fetch) {
  const account = privateKeyToAccount(privateKey);
  return createWalletClient({
    account,
    chain: activeChain,
    transport: http(RPC_URL, {
      fetchFn,
      timeout: 60_000,
      retryCount: 0,
    }),
  });
}

export function accountFromKey(privateKey: `0x${string}`): PrivateKeyAccount {
  return privateKeyToAccount(privateKey);
}

export interface PayoutEventArgs {
  payoutId: bigint;
  token: Address;
  recipient: Address;
  amount: bigint;
  routeDigest: `0x${string}`;
}

export function parsePayoutExecuted(
  receipt: TransactionReceipt,
  vaultAddress: Address,
): PayoutEventArgs | null {
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== vaultAddress.toLowerCase()) continue;
    try {
      const decoded = decodeEventLog({
        abi: vaultAbi,
        eventName: "PayoutExecuted",
        data: log.data,
        topics: log.topics,
      });
      if (decoded.eventName === "PayoutExecuted") {
        return decoded.args as unknown as PayoutEventArgs;
      }
    } catch {
      // not our event
    }
  }
  return null;
}

export async function waitForReceiptWithRetry(
  publicClient: PublicClient,
  hash: Hash,
): Promise<TransactionReceipt> {
  return publicClient.waitForTransactionReceipt({
    hash,
    timeout: 180_000,
    pollingInterval: 5_000,
    confirmations: 1,
  });
}
