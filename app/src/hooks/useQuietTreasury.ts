"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatUnits, isAddress, parseUnits, zeroAddress, type Address, type Hash } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import {
  CHAIN_ID,
  ECHO_URL,
  EXPLORER_URL,
  IS_CONTRACT_CONFIGURED,
  RPC_URL,
  TOKEN_ADDRESS,
  VAULT_ADDRESS,
} from "@/lib/config";
import {
  createMixPublicClient,
  createMixWalletClient,
  createRecordedFetch,
  erc20Abi,
  parsePayoutExecuted,
  vaultAbi,
  waitForReceiptWithRetry,
} from "@/lib/chain";
import {
  digestTranscript,
  hashIp,
  randomNonceHex,
  redactIp,
  shortAddress,
} from "@/lib/canonical";
import { installGuard, onLeak, setBaselineAllowed } from "@/lib/guard";
import {
  disconnectNymTunnel,
  fetchDirectIp,
  fetchMixnetIp,
  runCspCanary,
  setupNymTunnel,
} from "@/lib/nym";
import { buildReportData, buildReportMarkdown, buildTranscript } from "@/lib/transcript";
import type {
  Checks,
  FlowRecord,
  LeakEvent,
  PayoutResult,
  PreparedPayout,
  RoutingTranscript,
  RunMode,
} from "@/lib/types";

export type PolicyStatus = "idle" | "preflight" | "ready" | "blocked";

export interface ToastItem {
  id: string;
  kind: "success" | "error" | "info";
  title: string;
  detail?: string;
}

export interface BalanceState {
  status: "idle" | "loading" | "ready" | "error";
  symbol: string;
  decimals: number;
  signerQusd: string | null;
  vaultQusd: string | null;
  signerGas: string | null;
  error: string | null;
}

const INITIAL_CHECKS: Checks = {
  canary: { status: "idle" },
  tunnel: { status: "idle" },
  sourceIp: { status: "idle" },
  guard: { status: "idle" },
};

const INITIAL_BALANCES: BalanceState = {
  status: "idle",
  symbol: "qUSD",
  decimals: 18,
  signerQusd: null,
  vaultQusd: null,
  signerGas: null,
  error: null,
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function rpcHost(): string {
  try {
    return new URL(RPC_URL).host;
  } catch {
    return RPC_URL;
  }
}

function echoHost(): string {
  try {
    return new URL(ECHO_URL).host;
  } catch {
    return ECHO_URL;
  }
}

export function useQuietTreasury() {
  const [mode, setMode] = useState<RunMode | null>(null);
  const [policy, setPolicy] = useState<PolicyStatus>("idle");
  const [policyDetail, setPolicyDetail] = useState("Run preflight to enable signing.");
  const [checks, setChecks] = useState<Checks>(INITIAL_CHECKS);
  const [flows, setFlows] = useState<FlowRecord[]>([]);
  const [leaks, setLeaks] = useState<LeakEvent[]>([]);
  const [setupMs, setSetupMs] = useState<number | null>(null);
  const [ips, setIps] = useState<{ direct: string | null; mixnet: string | null }>({
    direct: null,
    mixnet: null,
  });
  const [signer, setSigner] = useState<{
    address: Address;
    privateKey: `0x${string}`;
  } | null>(null);
  const [balances, setBalances] = useState<BalanceState>(INITIAL_BALANCES);
  const [prepared, setPrepared] = useState<PreparedPayout | null>(null);
  const [payout, setPayout] = useState<PayoutResult | null>(null);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const flowsRef = useRef<FlowRecord[]>([]);
  const leaksRef = useRef<LeakEvent[]>([]);
  const usedDigestsRef = useRef<Set<string>>(new Set());
  const rehearsalBalancesRef = useRef({ signer: 0, vault: 125_000 });
  const rehearsalPayoutCountRef = useRef(0);
  const busyRef = useRef<string | null>(null);

  const pushToast = useCallback((kind: ToastItem["kind"], title: string, detail?: string) => {
    const item: ToastItem = { id: makeId("toast"), kind, title, detail };
    setToasts((prev) => [...prev.slice(-1), item]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== item.id));
    }, 6500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushFlow = useCallback((flow: Omit<FlowRecord, "id" | "timestamp">) => {
    const record: FlowRecord = {
      ...flow,
      id: makeId("flow"),
      timestamp: new Date().toISOString(),
    };
    flowsRef.current = [...flowsRef.current, record];
    setFlows(flowsRef.current);
    return record;
  }, []);

  const pushLeak = useCallback((partial: Omit<LeakEvent, "id" | "timestamp">) => {
    const record: LeakEvent = {
      ...partial,
      id: makeId("leak"),
      timestamp: new Date().toISOString(),
    };
    leaksRef.current = [...leaksRef.current, record];
    setLeaks(leaksRef.current);
    return record;
  }, []);

  const blockPolicy = useCallback((reason: string) => {
    setPolicy("blocked");
    setPolicyDetail(reason);
  }, []);

  const setBusySafe = useCallback((value: string | null) => {
    busyRef.current = value;
    setBusy(value);
  }, []);

  useEffect(() => {
    installGuard();
    setChecks((prev) => ({
      ...prev,
      guard: { status: "pass", detail: "fetch/XHR guard installed at startup" },
    }));
    const unsubscribe = onLeak((event) => {
      const record = pushLeak({
        host: event.host,
        url: event.url,
        api: event.api,
        source: event.source,
      });
      pushFlow({
        label: `blocked direct ${event.api}`,
        host: record.host,
        method: event.api.toUpperCase(),
        phase: "blocked",
        route: "blocked",
        status: "blocked",
        durationMs: 0,
      });
      blockPolicy(`Blocked direct request to ${event.host}; signing disabled.`);
    });
    return unsubscribe;
  }, [blockPolicy, pushFlow, pushLeak]);

  // Deep-link demo fixtures: ?demo=tunnel-off or ?demo=ip-match
  const fixtureAppliedRef = useRef(false);
  useEffect(() => {
    if (fixtureAppliedRef.current || typeof window === "undefined") return;
    fixtureAppliedRef.current = true;
    const demo = new URLSearchParams(window.location.search).get("demo");
    if (demo === "tunnel-off" || demo === "ip-match") {
      window.setTimeout(() => {
        enterRehearsal(demo === "tunnel-off" ? "tunnel-off" : "ip-match");
      }, 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetRunState = useCallback(() => {
    flowsRef.current = [];
    leaksRef.current = [];
    setFlows([]);
    setLeaks([]);
    setChecks({ ...INITIAL_CHECKS, guard: { status: "pass", detail: "fetch/XHR guard installed at startup" } });
    setSetupMs(null);
    setIps({ direct: null, mixnet: null });
    setPrepared(null);
    setPayout(null);
    setVerified(null);
    setBalances((prev) => ({
      ...INITIAL_BALANCES,
      symbol: prev.symbol,
      decimals: prev.decimals,
    }));
  }, []);

  const runPreflight = useCallback(async () => {
    if (busyRef.current) return;
    setBusySafe("preflight");
    setMode("live");
    setPolicy("preflight");
    setPolicyDetail("Running canary, tunnel setup and source-IP checks…");
    resetRunState();

    const startedAt = new Date().toISOString();
    setChecks((prev) => ({
      ...prev,
      canary: { status: "running", detail: "Attempting direct RPC fetch…", at: startedAt },
    }));

    // 1. Live CSP canary (uses raw fetch; CSP must block before transmission)
    const canaryFlowStart = performance.now();
    const canary = await runCspCanary(RPC_URL);
    pushFlow({
      label: "CSP canary direct RPC attempt",
      host: rpcHost(),
      method: "canary",
      phase: "canary",
      route: "blocked",
      status: canary.blocked ? "blocked" : "error",
      durationMs: Math.round(performance.now() - canaryFlowStart),
    });
    if (!canary.blocked) {
      setChecks((prev) => ({
        ...prev,
        canary: { status: "fail", detail: canary.detail, at: new Date().toISOString() },
      }));
      blockPolicy(`CSP canary failed: ${canary.detail}`);
      pushToast("error", "CSP canary failed", "Signing is disabled because direct RPC traffic is not blocked.");
      setBusySafe(null);
      return;
    }
    setChecks((prev) => ({
      ...prev,
      canary: {
        status: "pass",
        detail: canary.detail,
        at: new Date().toISOString(),
      },
    }));

    // 2. Tunnel setup
    setChecks((prev) => ({
      ...prev,
      tunnel: { status: "running", detail: "Starting Nym mixnet tunnel (can take up to 60s)…" },
    }));
    try {
      const { elapsedMs } = await setupNymTunnel();
      setSetupMs(elapsedMs);
      pushFlow({
        label: "Nym tunnel setup (topology + gateway)",
        host: "validator.nymtech.net / entry gateway",
        method: "setup",
        phase: "setup",
        route: "clearnet",
        status: "ok",
        durationMs: elapsedMs,
      });
      setChecks((prev) => ({
        ...prev,
        tunnel: {
          status: "pass",
          detail: `Tunnel ready in ${elapsedMs} ms`,
          at: new Date().toISOString(),
        },
      }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setChecks((prev) => ({
        ...prev,
        tunnel: { status: "fail", detail: `Tunnel setup failed: ${detail}` },
      }));
      blockPolicy(`Tunnel unavailable: ${detail}`);
      pushToast("error", "Tunnel setup failed", "Fail-closed: signing is disabled until preflight passes.");
      setBusySafe(null);
      return;
    }

    // 3. Source-IP comparison: direct baseline (echo allowed) and mixnet echo
    setChecks((prev) => ({
      ...prev,
      sourceIp: { status: "running", detail: "Fetching echo IP via mixnet and direct baseline…" },
    }));
    try {
      const directStart = performance.now();
      setBaselineAllowed(true);
      let directIp = "";
      try {
        directIp = await fetchDirectIp(ECHO_URL);
      } finally {
        setBaselineAllowed(false);
      }
      pushFlow({
        label: "Echo source IP (baseline)",
        host: echoHost(),
        method: "echo-baseline",
        phase: "baseline",
        route: "clearnet",
        status: "ok",
        durationMs: Math.round(performance.now() - directStart),
      });

      const mixStart = performance.now();
      const mixIp = await fetchMixnetIp(ECHO_URL);
      pushFlow({
        label: "Echo source IP (mixnet)",
        host: echoHost(),
        method: "echo-mixnet",
        phase: "app",
        route: "mixnet",
        status: "ok",
        durationMs: Math.round(performance.now() - mixStart),
      });
      setIps({ direct: directIp, mixnet: mixIp });

      if (directIp === mixIp) {
        setChecks((prev) => ({
          ...prev,
          sourceIp: {
            status: "fail",
            detail: `Mixnet and direct IP are equal (${redactIp(mixIp)}); fail closed.`,
          },
        }));
        blockPolicy("Source-IP check failed: mixnet and direct echo IPs match.");
        pushToast("error", "Source-IP check failed", "Mixnet and direct IPs matched.");
        setBusySafe(null);
        return;
      }
      setChecks((prev) => ({
        ...prev,
        sourceIp: {
          status: "pass",
          detail: `Mixnet IP ${redactIp(mixIp)} differs from direct ${redactIp(directIp)}`,
          at: new Date().toISOString(),
        },
      }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setChecks((prev) => ({
        ...prev,
        sourceIp: { status: "fail", detail: `Source-IP check failed: ${detail}` },
      }));
      blockPolicy(`Source-IP check failed: ${detail}`);
      pushToast("error", "Source-IP check failed", detail);
      setBusySafe(null);
      return;
    }

    if (leaksRef.current.length > 0) {
      blockPolicy(`Leak events recorded during preflight (${leaksRef.current.length}).`);
      setBusySafe(null);
      return;
    }

    setPolicy("ready");
    setPolicyDetail("All routing checks passed. Signing enabled for this session.");
    pushToast("success", "Preflight passed", "Canary blocked, mixnet tunnel ready, source IPs differ, zero leaks.");
    setBusySafe(null);
  }, [blockPolicy, pushFlow, pushToast, resetRunState, setBusySafe]);

  const enterRehearsal = useCallback(
    (fixture?: "tunnel-off" | "ip-match") => {
      setBusySafe(null);
      setMode("rehearsal");
      setSigner(null);
      resetRunState();
      rehearsalPayoutCountRef.current = 0;
      usedDigestsRef.current.clear();
      rehearsalBalancesRef.current = { signer: 0, vault: 125_000 };

      const tunnelFail = fixture === "tunnel-off";
      const ipFail = fixture === "ip-match";

      setChecks({
        canary: {
          status: "pass",
          detail: "SIMULATED: connect-src blocked direct request",
          simulated: true,
        },
        tunnel: {
          status: tunnelFail ? "fail" : "pass",
          detail: tunnelFail
            ? "SIMULATED: tunnel unavailable (demo fixture)"
            : "SIMULATED: tunnel ready",
          simulated: true,
        },
        sourceIp: {
          status: ipFail ? "fail" : "pass",
          detail: ipFail
            ? "SIMULATED: mixnet and direct IP match (demo fixture)"
            : "SIMULATED: mixnet IP 198.51.100.x differs from direct 203.0.113.x",
          simulated: true,
        },
        guard: {
          status: "pass",
          detail: "fetch/XHR guard active (live); checks simulated for rehearsal",
          simulated: true,
        },
      });
      setSetupMs(tunnelFail ? null : 1840);
      setIps(
        ipFail
          ? { direct: "203.0.113.10", mixnet: "203.0.113.10" }
          : { direct: "203.0.113.10", mixnet: "198.51.100.24" },
      );
      pushFlow({
        label: "CSP canary direct RPC attempt",
        host: rpcHost(),
        method: "canary",
        phase: "canary",
        route: "blocked",
        status: "blocked",
        durationMs: 4,
        simulated: true,
      });
      if (!tunnelFail) {
        pushFlow({
          label: "Nym tunnel setup (topology + gateway)",
          host: "validator.nymtech.net / entry gateway",
          method: "setup",
          phase: "setup",
          route: "clearnet",
          status: "ok",
          durationMs: 1840,
          simulated: true,
        });
        pushFlow({
          label: "Echo source IP (baseline)",
          host: echoHost(),
          method: "echo-baseline",
          phase: "baseline",
          route: "clearnet",
          status: "ok",
          durationMs: 112,
          simulated: true,
        });
        pushFlow({
          label: "Echo source IP (mixnet)",
          host: echoHost(),
          method: "echo-mixnet",
          phase: "app",
          route: "mixnet",
          status: "ok",
          durationMs: 1390,
          simulated: true,
        });
      }
      setBalances({
        status: "ready",
        symbol: "qUSD",
        decimals: 18,
        signerQusd: "0",
        vaultQusd: "125000",
        signerGas: "0.25",
        error: null,
      });

      if (tunnelFail) {
        blockPolicy("Rehearsal fixture: tunnel unavailable — signing disabled.");
        setPolicyDetail("Rehearsal fixture: tunnel unavailable — signing disabled.");
      } else if (ipFail) {
        blockPolicy("Rehearsal fixture: source IPs match — signing disabled.");
        setPolicyDetail("Rehearsal fixture: source IPs match — signing disabled.");
      } else {
        setPolicy("ready");
        setPolicyDetail("Rehearsal mode: all checks simulated. NOT valid routing evidence.");
        pushToast(
          "info",
          "Rehearsal mode",
          "UI flow only — simulated checks and local vault. Reports are watermarked.",
        );
      }
    },
    [blockPolicy, pushFlow, pushToast, resetRunState, setBusySafe],
  );

  const refreshBalances = useCallback(
    async (signerArg?: { address: Address; privateKey: `0x${string}` } | null) => {
      const activeSigner = signerArg ?? signer;
      if (mode === "rehearsal") {
        setBalances({
          status: "ready",
          symbol: "qUSD",
          decimals: 18,
          signerQusd: rehearsalBalancesRef.current.signer.toFixed(2),
          vaultQusd: rehearsalBalancesRef.current.vault.toFixed(2),
          signerGas: "0.25",
          error: null,
        });
        return;
      }
      if (!IS_CONTRACT_CONFIGURED) {
        setBalances({
          ...INITIAL_BALANCES,
          status: "error",
          error: "Token and vault addresses are not configured (see README §5).",
        });
        return;
      }
      if (mode !== "live" || policy !== "ready") {
        setBalances((prev) => ({
          ...prev,
          status: "error",
          error: "Run live preflight before reading chain state.",
        }));
        return;
      }
      setBalances((prev) => ({ ...prev, status: "loading", error: null }));
      try {
        const fetchFn = createRecordedFetch((flow) => {
          pushFlow(flow);
        });
        const publicClient = createMixPublicClient(fetchFn);
        const token = TOKEN_ADDRESS as Address;
        const vault = VAULT_ADDRESS as Address;
        const [symbol, decimals, vaultBal, signerBal, gasBal] = await Promise.all([
          publicClient.readContract({ address: token, abi: erc20Abi, functionName: "symbol" }),
          publicClient.readContract({ address: token, abi: erc20Abi, functionName: "decimals" }),
          publicClient.readContract({
            address: token,
            abi: erc20Abi,
            functionName: "balanceOf",
            args: [vault],
          }),
          activeSigner
            ? publicClient.readContract({
                address: token,
                abi: erc20Abi,
                functionName: "balanceOf",
                args: [activeSigner.address],
              })
            : Promise.resolve(null),
          activeSigner
            ? publicClient.getBalance({ address: activeSigner.address })
            : Promise.resolve(null),
        ]);
        const dec = Number(decimals);
        setBalances({
          status: "ready",
          symbol,
          decimals: dec,
          vaultQusd: formatUnits(vaultBal as bigint, dec),
          signerQusd: signerBal != null ? formatUnits(signerBal as bigint, dec) : null,
          signerGas: gasBal != null ? formatUnits(gasBal as bigint, 18) : null,
          error: null,
        });
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        setBalances((prev) => ({
          ...prev,
          status: "error",
          error: `Could not read chain state: ${detail}`,
        }));
      }
    },
    [mode, policy, pushFlow, signer],
  );

  const generateSigner = useCallback(() => {
    const privateKey = generatePrivateKey();
    const account = privateKeyToAccount(privateKey);
    const nextSigner = { address: account.address, privateKey };
    setSigner(nextSigner);
    setPrepared(null);
    setPayout(null);
    setVerified(null);
    pushToast("success", "Local demo signer ready", `${shortAddress(account.address)} · testnet only, memory only`);
    if (mode === "rehearsal") {
      setBalances({
        status: "ready",
        symbol: "qUSD",
        decimals: 18,
        signerQusd: rehearsalBalancesRef.current.signer.toFixed(2),
        vaultQusd: rehearsalBalancesRef.current.vault.toFixed(2),
        signerGas: "0.25",
        error: null,
      });
    } else if (mode === "live" && policy === "ready") {
      void refreshBalances(nextSigner);
    }
  }, [mode, policy, pushToast, refreshBalances]);

  const importSigner = useCallback(
    (privateKeyInput: string): boolean => {
      const privateKey = privateKeyInput.trim();
      if (!/^0x[0-9a-fA-F]{64}$/.test(privateKey)) {
        pushToast("error", "Invalid testnet private key", "Expected 0x followed by 64 hex characters.");
        return false;
      }
      try {
        const account = privateKeyToAccount(privateKey as `0x${string}`);
        const nextSigner = { address: account.address, privateKey: privateKey as `0x${string}` };
        setSigner(nextSigner);
        setPrepared(null);
        setPayout(null);
        setVerified(null);
        pushToast(
          "success",
          "Testnet signer loaded",
          `${shortAddress(account.address)} · memory only, never persisted`,
        );
        if (mode === "rehearsal") {
          setBalances({
            status: "ready",
            symbol: "qUSD",
            decimals: 18,
            signerQusd: rehearsalBalancesRef.current.signer.toFixed(2),
            vaultQusd: rehearsalBalancesRef.current.vault.toFixed(2),
            signerGas: "0.25",
            error: null,
          });
        } else if (mode === "live" && policy === "ready") {
          void refreshBalances(nextSigner);
        }
        return true;
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        pushToast("error", "Could not load signer key", detail);
        return false;
      }
    },
    [mode, policy, pushToast, refreshBalances],
  );

  const requestFaucet = useCallback(async () => {
    if (!signer || busyRef.current) return;
    if (mode === "rehearsal") {
      rehearsalBalancesRef.current.signer += 1000;
      setBalances({
        status: "ready",
        symbol: "qUSD",
        decimals: 18,
        signerQusd: rehearsalBalancesRef.current.signer.toFixed(2),
        vaultQusd: rehearsalBalancesRef.current.vault.toFixed(2),
        signerGas: "0.25",
        error: null,
      });
      pushFlow({
        label: "qUSD faucet (rehearsal)",
        host: rpcHost(),
        method: "faucet",
        phase: "app",
        route: "mixnet",
        status: "ok",
        durationMs: 620,
        simulated: true,
      });
      pushToast("success", "+1,000 qUSD (rehearsal)", "Local simulated faucet.");
      return;
    }
    if (policy !== "ready" || mode !== "live") {
      pushToast("error", "Preflight required", "Run live preflight before requesting faucet tokens.");
      return;
    }
    if (!IS_CONTRACT_CONFIGURED) {
      pushToast("error", "Contracts not configured", "Deploy contracts and set NEXT_PUBLIC_TOKEN_ADDRESS / NEXT_PUBLIC_VAULT_ADDRESS.");
      return;
    }
    setBusySafe("faucet");
    try {
      const fetchFn = createRecordedFetch((flow) => pushFlow(flow));
      const walletClient = createMixWalletClient(signer.privateKey, fetchFn);
      const hash = await walletClient.writeContract({
        address: TOKEN_ADDRESS as Address,
        abi: erc20Abi,
        functionName: "faucet",
        chain: walletClient.chain,
      });
      pushToast("info", "Faucet transaction sent", `${shortAddress(hash)} via mixnet`);
      const publicClient = createMixPublicClient(fetchFn);
      await waitForReceiptWithRetry(publicClient, hash);
      pushToast("success", "Faucet confirmed", "1,000 qUSD minted to the demo signer.");
      await refreshBalances(signer);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      pushToast("error", "Faucet failed", detail);
    } finally {
      setBusySafe(null);
    }
  }, [mode, policy, pushFlow, pushToast, refreshBalances, setBusySafe, signer]);

  const preparePayout = useCallback(
    async (recipientInput: string, amountInput: string) => {
      if (busyRef.current) return;
      if (!signer) {
        pushToast("error", "Generate a signer first", "A local demo signer is needed to simulate the payout.");
        return;
      }
      if (policy !== "ready" || !mode) {
        pushToast("error", "Routing policy is not ready", policyDetail);
        return;
      }
      const recipient = recipientInput.trim();
      if (!isAddress(recipient) || recipient.toLowerCase() === zeroAddress) {
        pushToast("error", "Invalid recipient", "Enter a non-zero 0x address.");
        return;
      }
      let amountWei: bigint;
      try {
        amountWei = parseUnits(amountInput.trim(), balances.decimals);
      } catch {
        pushToast("error", "Invalid amount", "Enter a positive decimal amount.");
        return;
      }
      if (amountWei <= 0n) {
        pushToast("error", "Invalid amount", "Amount must be greater than zero.");
        return;
      }
      if (leaksRef.current.length > 0) {
        blockPolicy("Leak events present; signing disabled.");
        pushToast("error", "Leak events recorded", "Rerun preflight before preparing a payout.");
        return;
      }
      const checksAllPass =
        checks.canary.status === "pass" &&
        checks.tunnel.status === "pass" &&
        checks.sourceIp.status === "pass";
      if (!checksAllPass) {
        pushToast("error", "Checks incomplete", "All routing checks must pass.");
        return;
      }

      setBusySafe("prepare");
      try {
        const runNonce = randomNonceHex();
        const timestampUtc = new Date().toISOString();
        const vaultAddress = mode === "rehearsal" ? "0xPreviewVaultNotDeployed" : VAULT_ADDRESS;
        const tokenAddress = mode === "rehearsal" ? "0xPreviewTokenNotDeployed" : TOKEN_ADDRESS;

        if (mode === "rehearsal") {
          if (amountWei > BigInt(rehearsalBalancesRef.current.vault) * 10n ** 18n) {
            throw new Error("Insufficient vault qUSD balance (rehearsal).");
          }
          pushFlow({
            label: "eth_chainId (rehearsal)",
            host: rpcHost(),
            method: "eth_chainId",
            phase: "app",
            route: "mixnet",
            status: "ok",
            durationMs: 510,
            simulated: true,
          });
          pushFlow({
            label: "balanceOf(vault) (rehearsal)",
            host: rpcHost(),
            method: "eth_call",
            phase: "app",
            route: "mixnet",
            status: "ok",
            durationMs: 640,
            simulated: true,
          });
          const rawIpDirect = ips.direct ?? "203.0.113.10";
          const rawIpMix = ips.mixnet ?? "198.51.100.24";
          const transcript = buildTranscript({
            runNonce,
            timestampUtc,
            vault: vaultAddress,
            token: tokenAddress,
            recipient,
            amount: amountWei.toString(),
            nonce: rehearsalPayoutCountRef.current,
            checks: {
              cspCanaryBlocked: true,
              tunnelReady: true,
              ipsDiffer: rawIpDirect !== rawIpMix,
              mixnetIpHash: hashIp(rawIpMix, runNonce),
              directIpHash: hashIp(rawIpDirect, runNonce),
              leakEvents: 0,
            },
            flows: flowsRef.current,
            simulated: true,
          });
          const digest = digestTranscript(transcript);
          if (usedDigestsRef.current.has(digest)) {
            throw new Error("Route digest already used.");
          }
          pushFlow({
            label: "simulate executePayout (rehearsal)",
            host: rpcHost(),
            method: "eth_call",
            phase: "app",
            route: "mixnet",
            status: "ok",
            durationMs: 720,
            simulated: true,
          });
          pushFlow({
            label: "eth_estimateGas (rehearsal)",
            host: rpcHost(),
            method: "eth_estimateGas",
            phase: "app",
            route: "mixnet",
            status: "ok",
            durationMs: 580,
            simulated: true,
          });
          setPrepared({
            transcript,
            digest,
            amountWei,
            amountDisplay: amountInput.trim(),
            recipient: recipient as Address,
            nonce: rehearsalPayoutCountRef.current,
            gasEstimate: 68_000n,
            simulated: true,
          });
          setPayout(null);
          setVerified(null);
          pushToast("info", "Payout prepared (rehearsal)", `Route digest ${shortAddress(digest, 10, 6)}`);
          return;
        }

        // Live path: every read/simulation/estimate goes through mixFetch and is recorded.
        if (!IS_CONTRACT_CONFIGURED) {
          throw new Error("Contracts are not configured. Deploy MockBEP20 and QuietTreasuryVault first.");
        }
        const fetchFn = createRecordedFetch((flow) => pushFlow(flow));
        const publicClient = createMixPublicClient(fetchFn);
        const vault = VAULT_ADDRESS as Address;
        const token = TOKEN_ADDRESS as Address;

        const [chainId, vaultBal, decimals] = await Promise.all([
          publicClient.getChainId(),
          publicClient.readContract({
            address: token,
            abi: erc20Abi,
            functionName: "balanceOf",
            args: [vault],
          }),
          publicClient.readContract({
            address: token,
            abi: erc20Abi,
            functionName: "decimals",
          }),
        ]);
        if (chainId !== CHAIN_ID) {
          throw new Error(`RPC chain mismatch: expected ${CHAIN_ID}, got ${chainId}`);
        }
        const dec = Number(decimals);
        const liveAmountWei = parseUnits(amountInput.trim(), dec);
        if (liveAmountWei <= 0n) {
          throw new Error("Amount must be greater than zero.");
        }
        if (liveAmountWei > (vaultBal as bigint)) {
          throw new Error("Insufficient vault qUSD balance.");
        }
        const nonce = await publicClient.getTransactionCount({
          address: signer.address,
          blockTag: "pending",
        });

        const rawIpDirect = ips.direct;
        const rawIpMix = ips.mixnet;
        if (!rawIpDirect || !rawIpMix) throw new Error("Source IP evidence missing; rerun preflight.");

        const transcript = buildTranscript({
          runNonce,
          timestampUtc,
          vault,
          token,
          recipient,
          amount: liveAmountWei.toString(),
          nonce,
          checks: {
            cspCanaryBlocked: checks.canary.status === "pass",
            tunnelReady: checks.tunnel.status === "pass",
            ipsDiffer: rawIpDirect !== rawIpMix,
            mixnetIpHash: hashIp(rawIpMix, runNonce),
            directIpHash: hashIp(rawIpDirect, runNonce),
            leakEvents: leaksRef.current.length,
          },
          flows: flowsRef.current,
          simulated: false,
        });
        const digest = digestTranscript(transcript);

        const used = (await publicClient.readContract({
          address: vault,
          abi: vaultAbi,
          functionName: "usedRouteDigests",
          args: [digest],
        })) as boolean;
        if (used) throw new Error("Route digest already used on-chain; refusing to reuse.");

        await publicClient.simulateContract({
          address: vault,
          abi: vaultAbi,
          functionName: "executePayout",
          args: [token, recipient as Address, liveAmountWei, digest],
          account: signer.address,
        });
        const gasEstimate = await publicClient.estimateContractGas({
          address: vault,
          abi: vaultAbi,
          functionName: "executePayout",
          args: [token, recipient as Address, liveAmountWei, digest],
          account: signer.address,
        });

        if (leaksRef.current.length > 0) {
          throw new Error("Leak events appeared during preparation; refusing to prepare.");
        }

        setPrepared({
          transcript,
          digest,
          amountWei: liveAmountWei,
          amountDisplay: amountInput.trim(),
          recipient: recipient as Address,
          nonce,
          gasEstimate,
          simulated: false,
        });
        setPayout(null);
        setVerified(null);
        pushToast("success", "Payout prepared", `Route digest ${shortAddress(digest, 10, 6)}`);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        pushToast("error", "Could not prepare payout", detail);
      } finally {
        setBusySafe(null);
      }
    },
    [balances.decimals, blockPolicy, checks, ips, mode, policy, policyDetail, pushFlow, pushToast, setBusySafe, signer],
  );

  const signAndBroadcast = useCallback(async () => {
    if (busyRef.current || !prepared || !signer) return;
    if (policy !== "ready" || !mode) {
      pushToast("error", "Signing disabled", policyDetail);
      return;
    }
    if (leaksRef.current.length > 0) {
      blockPolicy("Leak events present; signing disabled.");
      pushToast("error", "Signing blocked", "Leak events were recorded after preparation.");
      return;
    }
    setBusySafe("sign");
    try {
      if (mode === "rehearsal") {
        rehearsalPayoutCountRef.current += 1;
        rehearsalBalancesRef.current.vault -= Number(prepared.amountDisplay);
        usedDigestsRef.current.add(prepared.digest);
        pushFlow({
          label: "executePayout broadcast (rehearsal)",
          host: rpcHost(),
          method: "eth_sendRawTransaction",
          phase: "app",
          route: "mixnet",
          status: "ok",
          durationMs: 910,
          simulated: true,
        });
        setBalances({
          status: "ready",
          symbol: "qUSD",
          decimals: 18,
          signerQusd: rehearsalBalancesRef.current.signer.toFixed(2),
          vaultQusd: rehearsalBalancesRef.current.vault.toFixed(2),
          signerGas: "0.25",
          error: null,
        });
        setPayout({
          id: makeId("rehearsal"),
          hash: null,
          status: "rehearsal",
          digest: prepared.digest,
          eventDigest: prepared.digest,
          payoutId: String(rehearsalPayoutCountRef.current),
          blockNumber: null,
          explorerUrl: null,
          simulated: true,
          at: new Date().toISOString(),
        });
        setVerified(true);
        pushToast(
          "info",
          "Rehearsal payout complete",
          "Local simulated only — no transaction was signed or broadcast.",
        );
        return;
      }

      if (!IS_CONTRACT_CONFIGURED) throw new Error("Contracts are not configured.");
      const fetchFn = createRecordedFetch((flow) => pushFlow(flow));
      const publicClient = createMixPublicClient(fetchFn);
      const walletClient = createMixWalletClient(signer.privateKey, fetchFn);
      const vault = VAULT_ADDRESS as Address;
      const token = TOKEN_ADDRESS as Address;
      const hash = await walletClient.writeContract({
        address: vault,
        abi: vaultAbi,
        functionName: "executePayout",
        args: [token, prepared.recipient, prepared.amountWei, prepared.digest],
        chain: walletClient.chain,
        nonce: prepared.nonce,
        gas: prepared.gasEstimate ? prepared.gasEstimate + 30_000n : undefined,
      });
      // Record the hash immediately so a receipt timeout never loses the tx
      // reference or tempts a re-sign with a fresh nonce.
      setPayout({
        id: makeId("payout"),
        hash,
        status: "pending",
        digest: prepared.digest,
        eventDigest: null,
        payoutId: null,
        blockNumber: null,
        explorerUrl: `${EXPLORER_URL}/tx/${hash}`,
        simulated: false,
        at: new Date().toISOString(),
      });
      pushToast("info", "Payout broadcast via mixnet", `${shortAddress(hash)} · waiting for receipt`);
      const receipt = await waitForReceiptWithRetry(publicClient, hash as Hash);
      if (receipt.status !== "success") {
        throw new Error(`Transaction reverted in block ${receipt.blockNumber}.`);
      }
      const parsed = parsePayoutExecuted(receipt, vault);
      if (!parsed) throw new Error("Receipt has no PayoutExecuted event from the vault.");
      if (parsed.routeDigest.toLowerCase() !== prepared.digest.toLowerCase()) {
        throw new Error("On-chain routeDigest does not match the prepared transcript.");
      }
      setPayout({
        id: makeId("payout"),
        hash,
        status: "confirmed",
        digest: prepared.digest,
        eventDigest: parsed.routeDigest,
        payoutId: parsed.payoutId.toString(),
        blockNumber: receipt.blockNumber.toString(),
        explorerUrl: `${EXPLORER_URL}/tx/${hash}`,
        simulated: false,
        at: new Date().toISOString(),
      });
      setVerified(true);
      pushToast("success", "Payout confirmed", "PayoutExecuted event routeDigest matches the transcript.");
      await refreshBalances(signer);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      pushToast(
        "error",
        "Payout not confirmed",
        `${detail} Check the transaction hash/explorer before retrying; no automatic re-sign is attempted.`,
      );
    } finally {
      setBusySafe(null);
    }
  }, [blockPolicy, mode, policy, policyDetail, prepared, pushFlow, pushToast, refreshBalances, setBusySafe, signer]);

  const verifyAttestation = useCallback(async () => {
    if (!prepared) {
      pushToast("error", "No prepared transcript", "Prepare a payout first.");
      return;
    }
    if (!payout) {
      pushToast("error", "No payout result", "Broadcast a payout before verifying its event.");
      return;
    }
    setBusySafe("verify");
    try {
      if (mode === "rehearsal") {
        const ok = payout.eventDigest === prepared.digest;
        setVerified(ok);
        pushToast(
          ok ? "info" : "error",
          ok ? "Rehearsal digest matches" : "Rehearsal digest mismatch",
          "Simulated event only — not on-chain verification.",
        );
        return;
      }
      if (!payout.hash) throw new Error("Missing transaction hash.");
      if (!IS_CONTRACT_CONFIGURED) throw new Error("Contracts are not configured.");
      const fetchFn = createRecordedFetch((flow) => pushFlow(flow));
      const publicClient = createMixPublicClient(fetchFn);
      const receipt = await publicClient.getTransactionReceipt({ hash: payout.hash as Hash });
      const parsed = parsePayoutExecuted(receipt, VAULT_ADDRESS as Address);
      if (!parsed) throw new Error("No PayoutExecuted event found in receipt.");
      const ok = parsed.routeDigest.toLowerCase() === prepared.digest.toLowerCase();
      setVerified(ok);
      pushToast(
        ok ? "success" : "error",
        ok ? "Attestation verified" : "Attestation mismatch",
        ok
          ? `On-chain routeDigest matches ${shortAddress(prepared.digest, 10, 6)}`
          : "On-chain routeDigest does not match transcript digest.",
      );
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setVerified(false);
      pushToast("error", "Verification failed", detail);
    } finally {
      setBusySafe(null);
    }
  }, [mode, payout, prepared, pushFlow, pushToast, setBusySafe]);

  const fixtureDirectLeak = useCallback(async () => {
    const started = performance.now();
    const result = await runCspCanary(RPC_URL);
    pushFlow({
      label: "Fixture: direct RPC fetch (CSP)",
      host: rpcHost(),
      method: "direct-fetch",
      phase: "canary",
      route: "blocked",
      status: result.blocked ? "blocked" : "error",
      durationMs: Math.round(performance.now() - started),
    });
    if (result.blocked) {
      pushLeak({
        host: rpcHost(),
        url: RPC_URL,
        api: "csp-fixture",
        source: "fixture",
      });
      blockPolicy("Fixture: CSP blocked direct RPC request; signing disabled until preflight reruns.");
      pushToast("success", "CSP blocked direct request", result.detail);
    } else {
      blockPolicy("Fixture: direct request was NOT blocked by CSP.");
      pushToast("error", "CSP did not block direct request", result.detail);
    }
  }, [blockPolicy, pushFlow, pushLeak, pushToast]);

  const fixtureTunnelOff = useCallback(() => {
    setChecks((prev) => ({
      ...prev,
      tunnel: { status: "fail", detail: "Tunnel unavailable (demo fixture)" },
    }));
    blockPolicy("Demo fixture: tunnel unavailable — signing disabled.");
    pushToast("error", "Tunnel-off refusal", "Policy entered BLOCKED; no signature can be created.");
  }, [blockPolicy, pushToast]);

  const fixtureIpMatch = useCallback(() => {
    setChecks((prev) => ({
      ...prev,
      sourceIp: { status: "fail", detail: "Mixnet and direct IP match (demo fixture)" },
    }));
    blockPolicy("Demo fixture: source IPs match — signing disabled.");
    pushToast("error", "IP-match refusal", "Policy entered BLOCKED; no signature can be created.");
  }, [blockPolicy, pushToast]);

  const resetSession = useCallback(async () => {
    await disconnectNymTunnel();
    setMode(null);
    setPolicy("idle");
    setPolicyDetail("Run preflight to enable signing.");
    setSigner(null);
    resetRunState();
    setBalances(INITIAL_BALANCES);
    pushToast("info", "Session reset", "Tunnel disconnected and ephemeral state cleared.");
  }, [pushToast, resetRunState]);

  const report = useMemo(() => {
    const reportData = buildReportData({
      mode: mode ?? "live",
      checks,
      leaks,
      flows,
      setupMs,
      directIp: ips.direct,
      mixnetIp: ips.mixnet,
      digest: prepared?.digest ?? null,
      transcript: prepared?.transcript ?? null,
      payout,
      verified,
      vault: mode === "rehearsal" ? "0xPreviewVaultNotDeployed" : VAULT_ADDRESS,
      token: mode === "rehearsal" ? "0xPreviewTokenNotDeployed" : TOKEN_ADDRESS,
    });
    return {
      data: reportData,
      markdown: buildReportMarkdown(reportData),
    };
  }, [checks, flows, ips, leaks, mode, payout, prepared, setupMs, verified]);

  return {
    mode,
    policy,
    policyDetail,
    checks,
    flows,
    leaks,
    setupMs,
    ips,
    signer,
    balances,
    prepared,
    payout,
    verified,
    busy,
    toasts,
    report,
    contractConfigured: IS_CONTRACT_CONFIGURED,
    vaultAddress: VAULT_ADDRESS,
    tokenAddress: TOKEN_ADDRESS,
    runPreflight,
    enterRehearsal,
    generateSigner,
    importSigner,
    requestFaucet,
    refreshBalances: () => refreshBalances(),
    preparePayout,
    signAndBroadcast,
    verifyAttestation,
    fixtureDirectLeak,
    fixtureTunnelOff,
    fixtureIpMatch,
    resetSession,
    dismissToast,
    pushToast,
  };
}

export type QuietTreasuryApi = ReturnType<typeof useQuietTreasury>;
