export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 97);
export const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL || "https://data-seed-prebsc-1-s1.bnbchain.org:8545";
export const EXPLORER_URL = (
  process.env.NEXT_PUBLIC_EXPLORER_URL || "https://testnet.bscscan.com"
).replace(/\/$/, "");
export const ECHO_URL = process.env.NEXT_PUBLIC_ECHO_URL || "https://api.ipify.org";
export const TOKEN_ADDRESS = (process.env.NEXT_PUBLIC_TOKEN_ADDRESS || "").trim();
export const VAULT_ADDRESS = (process.env.NEXT_PUBLIC_VAULT_ADDRESS || "").trim();

export const IS_CONTRACT_CONFIGURED = /^0x[a-fA-F0-9]{40}$/.test(TOKEN_ADDRESS) &&
  /^0x[a-fA-F0-9]{40}$/.test(VAULT_ADDRESS);

export const VERIFIED_TESTNET_CONTRACTS = [
  {
    name: "WBNB",
    role: "Wrapped gas token · testnet reference",
    address: "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd",
  },
  {
    name: "BUSD",
    role: "Test stablecoin · testnet reference",
    address: "0xed24fc36d5ee211ea25a80239fb8c4cfd80f12ee",
  },
  {
    name: "PancakeSwap V2 Router",
    role: "Testnet router",
    address: "0xD99D1c33F9fC3444f8101754aBC46c52416550D1",
  },
  {
    name: "PancakeSwap V2 Factory",
    role: "Testnet factory",
    address: "0x6725F303b657a9451d8BA641348b6761A6CC7a17",
  },
  {
    name: "Multicall3",
    role: "Canonical multicall helper",
    address: "0xca11bde05977b3631167028862be2a173976ca11",
  },
] as const;

export const APP_VERSION = "0.1.0";
