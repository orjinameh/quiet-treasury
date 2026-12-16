import { keccak256, sha256, stringToBytes, toHex } from "viem";

/**
 * Deterministic JSON: object keys sorted lexicographically at every level,
 * arrays preserve order, no insignificant whitespace.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Non-finite number in canonical JSON");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort();
    return `{${keys
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
      .join(",")}}`;
  }
  throw new Error(`Unsupported value in canonical JSON: ${typeof value}`);
}

export function digestTranscript(transcript: unknown): `0x${string}` {
  return keccak256(stringToBytes(canonicalJson(transcript)));
}

export function hashIp(ip: string, runNonce: string): `0x${string}` {
  return sha256(stringToBytes(`${ip}:${runNonce}`));
}

export function randomNonceHex(bytes = 16): `0x${string}` {
  const data = new Uint8Array(bytes);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(data);
  } else {
    for (let i = 0; i < data.length; i += 1) data[i] = Math.floor(Math.random() * 256);
  }
  return toHex(data);
}

export function redactIp(ip: string | null): string | null {
  if (!ip) return null;
  if (ip.includes(":")) {
    const parts = ip.split(":").filter(Boolean);
    return `${parts.slice(0, 2).join(":")}:••••`;
  }
  const parts = ip.split(".");
  if (parts.length !== 4) return "•••";
  return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
}

export function shortAddress(address: string, head = 6, tail = 4): string {
  if (!address) return "";
  if (address.length <= head + tail + 2) return address;
  return `${address.slice(0, head)}…${address.slice(-tail)}`;
}
