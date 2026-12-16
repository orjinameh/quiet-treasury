"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CircleDashed,
  Droplets,
  ExternalLink,
  FlaskConical,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Network,
  Play,
  RadioTower,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";
import { useQuietTreasury } from "@/hooks/useQuietTreasury";
import { EXPLORER_URL, IS_CONTRACT_CONFIGURED, RPC_URL, VAULT_ADDRESS, TOKEN_ADDRESS } from "@/lib/config";
import { shortAddress } from "@/lib/canonical";
import type { CheckResult, FlowRecord, LeakEvent } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { ThemeToggle } from "./ThemeToggle";
import { Toasts } from "./Toasts";
import { StatusPill } from "./StatusPill";
import { ContractsPanel } from "./ContractsPanel";
import { ReportTabs } from "./ReportTabs";

function rpcHostLabel(): string {
  try {
    return new URL(RPC_URL).host;
  } catch {
    return RPC_URL;
  }
}

function CheckRow({
  icon,
  label,
  check,
  fallback,
}: {
  icon: React.ReactNode;
  label: string;
  check: CheckResult;
  fallback: string;
}) {
  return (
    <div className="check-row">
      <span className="check-icon" aria-hidden="true">
        {icon}
      </span>
      <div className="check-copy">
        <p className="check-label">{label}</p>
        <p className="check-detail">{check.detail ?? fallback}</p>
      </div>
      <div className="check-right">
        <StatusPill status={check.status} />
      </div>
    </div>
  );
}

function PipelineRow({
  index,
  title,
  detail,
  status,
}: {
  index: string;
  title: string;
  detail: string;
  status: CheckResult["status"];
}) {
  return (
    <div className="pipeline-row">
      <span className="pipeline-index" aria-hidden="true">
        {index}
      </span>
      <div className="pipeline-copy">
        <p className="pipeline-title">{title}</p>
        <p className="pipeline-detail">{detail}</p>
      </div>
      <span className="pipeline-status">
        <StatusPill status={status} />
      </span>
    </div>
  );
}

export function TreasuryConsole() {
  const api = useQuietTreasury();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("250");
  const [fixtureBusy, setFixtureBusy] = useState<string | null>(null);
  const [showImportKey, setShowImportKey] = useState(false);
  const [importKey, setImportKey] = useState("");

  const policyPillStatus =
    api.policy === "ready"
      ? "pass"
      : api.policy === "blocked"
        ? "fail"
        : api.policy === "preflight"
          ? "running"
          : "idle";

  const policyPillLabel =
    api.policy === "ready"
      ? "Ready"
      : api.policy === "blocked"
        ? "Blocked"
        : api.policy === "preflight"
          ? "Running"
          : "Idle";

  const liveDisabled = Boolean(api.busy) || api.policy === "preflight";
  const notReadyReason =
    api.policy !== "ready"
      ? "Run preflight first (or use rehearsal mode)."
      : !api.signer
        ? "Generate a local demo signer first."
        : api.mode === "live" && !api.contractConfigured
          ? "Contracts not configured (see README §5)."
          : undefined;

  const prepareDisabled =
    Boolean(api.busy) ||
    api.policy !== "ready" ||
    !api.signer ||
    (api.mode === "live" && !api.contractConfigured) ||
    !recipient.trim() ||
    !amount.trim();

  const signDisabled = Boolean(api.busy) || !api.prepared || api.policy !== "ready";

  const lastLeak: LeakEvent | undefined = api.leaks[api.leaks.length - 1];
  const recentBlockedFlow: FlowRecord | undefined = [...api.flows]
    .reverse()
    .find((flow) => flow.route === "blocked");

  async function handleFixture(name: string, action: () => void | Promise<void>) {
    if (fixtureBusy) return;
    setFixtureBusy(name);
    try {
      await action();
    } finally {
      setFixtureBusy(null);
    }
  }

  const guardStatus = api.checks.guard.status;
  const canaryStatus = api.checks.canary.status;
  const tunnelStatus = api.checks.tunnel.status;
  const sourceIpStatus = api.checks.sourceIp.status;

  return (
    <div className="page">
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <div className="brand-text">
              <p className="brand-name">Quiet Treasury</p>
              <p className="brand-sub">Route-attested payouts · Nym mixnet · BSC testnet</p>
            </div>
          </div>
          <div className="topbar-right">
            {api.mode === "rehearsal" ? <StatusPill status="rehearsal" /> : null}
            <span className="network-pill">
              <span className="dot" aria-hidden="true" />
              BSC Testnet · 97
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="main">
        <div className="shell">
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <span className="eyebrow">
                <ShieldCheck size={13} aria-hidden="true" />
                Nym track · Network privacy for wallets, apps and agents
              </span>
              <h1 id="hero-title" className="hero-title">
                Treasury payouts that cannot silently fall back to clearnet.
              </h1>
              <p className="hero-body">
                Prepare, simulate, sign and broadcast a BEP-20 payout while direct RPC paths are blocked
                before transmission, every read is routed through the Nym mixnet, and the signed transaction
                commits to a verifiable routing transcript.
              </p>
            </div>
            <div className="hero-actions">
              <button
                type="button"
                className="button button-primary"
                onClick={() => void api.runPreflight()}
                disabled={liveDisabled}
                title="Run CSP canary, Nym tunnel setup, source-IP comparison and enable signing"
              >
                {api.busy === "preflight" || api.policy === "preflight" ? (
                  <Loader2 size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Play size={15} aria-hidden="true" />
                )}
                Run live preflight
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => api.enterRehearsal()}
                disabled={Boolean(api.busy)}
                title="Explore the UI with simulated checks and a local vault. Reports are watermarked."
              >
                <FlaskConical size={15} aria-hidden="true" />
                Rehearsal mode
              </button>
              {api.mode ? (
                <button
                  type="button"
                  className="button button-ghost"
                  onClick={() => {
                    setShowImportKey(false);
                    setImportKey("");
                    void api.resetSession();
                  }}
                  disabled={Boolean(api.busy)}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset
                </button>
              ) : null}
            </div>
          </section>

          <div className="main-grid">
            <div className="column">
              {/* Routing preflight */}
              <section className="card" aria-labelledby="preflight-heading">
                <div className="card-head">
                  <div>
                    <h2 id="preflight-heading" className="card-title">
                      1 · Routing preflight
                    </h2>
                    <p className="card-subtitle">
                      Prove direct paths are blocked and routed calls leave through the mixnet before signing.
                    </p>
                  </div>
                  <StatusPill status={policyPillStatus} label={policyPillLabel} />
                </div>

                <div className="check-list">
                  <CheckRow
                    icon={<ShieldCheck size={16} />}
                    label="CSP canary · direct RPC blocked"
                    check={api.checks.canary}
                    fallback={`Attempts a plain fetch to ${rpcHostLabel()} — must be blocked by connect-src before transmission.`}
                  />
                  <CheckRow
                    icon={<RadioTower size={16} />}
                    label="Nym mixnet tunnel"
                    check={api.checks.tunnel}
                    fallback="setupMixTunnel() bootstraps topology and an entry gateway; tunnel must reach READY."
                  />
                  <CheckRow
                    icon={<Network size={16} />}
                    label="Source-IP comparison"
                    check={api.checks.sourceIp}
                    fallback="Echo service queried via mixFetch and via documented direct baseline; IPs must differ."
                  />
                  <CheckRow
                    icon={<Lock size={16} />}
                    label="Fail-closed leak guard"
                    check={api.checks.guard}
                    fallback="Wraps window.fetch and XHR at startup; any direct request to a routed host is blocked and recorded."
                  />
                </div>

                {api.ips.direct || api.ips.mixnet ? (
                  <div className="chips-row">
                    <span className="chip">
                      Mixnet IP <strong>{api.ips.mixnet ? shortAddress(api.ips.mixnet, 7, 3) : "—"}</strong>
                    </span>
                    <span className="chip">
                      Direct IP <strong>{api.ips.direct ? shortAddress(api.ips.direct, 7, 3) : "—"}</strong>
                    </span>
                    {api.setupMs != null ? (
                      <span className="chip">
                        Tunnel setup <strong>{api.setupMs} ms</strong>
                      </span>
                    ) : null}
                    <span className="chip chip-mono">raw IPs omitted from report</span>
                  </div>
                ) : null}

                {api.policy === "blocked" ? (
                  <div className="notice notice-danger" role="alert">
                    <AlertTriangle size={15} className="notice-icon" aria-hidden="true" />
                    <div>
                      <p className="notice-title">Signing disabled — policy blocked</p>
                      <p className="notice-body">{api.policyDetail}</p>
                    </div>
                  </div>
                ) : null}

                {api.policy === "ready" ? (
                  <div className={`notice ${api.mode === "rehearsal" ? "notice-warn" : "notice-success"}`} role="status">
                    <CheckCircle2 size={15} className="notice-icon" aria-hidden="true" />
                    <div>
                      <p className="notice-title">
                        {api.mode === "rehearsal"
                          ? "Rehearsal ready — simulated checks only"
                          : "Preflight passed — signing enabled for this session"}
                      </p>
                      <p className="notice-body">{api.policyDetail}</p>
                    </div>
                  </div>
                ) : null}

                {api.policy === "preflight" ? (
                  <div className="notice notice-info" role="status">
                    <Loader2 size={15} className="notice-icon spin" aria-hidden="true" />
                    <div>
                      <p className="notice-title">Running privacy preflight…</p>
                      <p className="notice-body">
                        CSP canary, tunnel setup and echo checks can take up to 60 seconds on cold start.
                      </p>
                    </div>
                  </div>
                ) : null}

                {api.policy === "idle" && api.mode !== "rehearsal" ? (
                  <div className="notice" role="note">
                    <Info size={15} className="notice-icon" aria-hidden="true" />
                    <div>
                      <p className="notice-title">Start with live preflight</p>
                      <p className="notice-body">
                        Live mode refuses to sign if the canary fails, the tunnel is down, the IPs match or any
                        direct request is caught. Use rehearsal mode only to explore the UI without Nym.
                      </p>
                    </div>
                  </div>
                ) : null}
              </section>

              {/* Payout */}
              <section className="card" aria-labelledby="payout-heading">
                <div className="card-head">
                  <div>
                    <h2 id="payout-heading" className="card-title">
                      2 · Route-attested payout
                    </h2>
                    <p className="card-subtitle">
                      Local key signing only. The vault emits PayoutExecuted with the transcript digest.
                    </p>
                  </div>
                  {api.mode === "rehearsal" ? <StatusPill status="rehearsal" /> : null}
                </div>

                <div className="context-row">
                  <span className="context-item">
                    <Lock size={13} aria-hidden="true" />
                    Vault
                    <span className="mono">
                      {api.vaultAddress ? shortAddress(api.vaultAddress, 8, 4) : "not configured"}
                    </span>
                    {api.vaultAddress ? <CopyButton value={api.vaultAddress} label="Copy vault address" compact /> : null}
                  </span>
                  <span className="context-divider" aria-hidden="true" />
                  <span className="context-item">
                    <Zap size={13} aria-hidden="true" />
                    Token
                    <span className="mono">
                      {api.tokenAddress ? shortAddress(api.tokenAddress, 8, 4) : "not configured"}
                    </span>
                    {api.tokenAddress ? <CopyButton value={api.tokenAddress} label="Copy token address" compact /> : null}
                  </span>
                </div>

                <div className="signer-block">
                  {!api.signer ? (
                    <>
                    <div className="signer-empty">
                      <div>
                        <div className="signer-title-row">
                          <KeyRound size={15} aria-hidden="true" />
                          <span className="signer-label">Local demo signer</span>
                        </div>
                        <p className="signer-help">
                          Generate an ephemeral testnet-only key, or load the vault owner testnet key for a live
                          payout. Keys stay in memory only, cleared on refresh or reset.
                        </p>
                      </div>
                      <div className="signer-empty-actions">
                        <button
                          type="button"
                          className="button button-secondary button-sm"
                          onClick={api.generateSigner}
                          disabled={Boolean(api.busy)}
                        >
                          <KeyRound size={14} aria-hidden="true" />
                          Generate signer
                        </button>
                        <button
                          type="button"
                          className="button button-ghost button-sm"
                          onClick={() => setShowImportKey((value) => !value)}
                          disabled={Boolean(api.busy)}
                          aria-expanded={showImportKey}
                          aria-controls="owner-key-form"
                        >
                          Use owner key
                        </button>
                      </div>
                    </div>
                    {showImportKey ? (
                      <form
                        id="owner-key-form"
                        className="signer-import-form"
                        onSubmit={(event) => {
                          event.preventDefault();
                          if (api.importSigner(importKey)) {
                            setImportKey("");
                            setShowImportKey(false);
                          }
                        }}
                      >
                        <label className="field">
                          <span className="field-label">Vault owner private key (testnet only)</span>
                          <input
                            className="input input-mono"
                            type="password"
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="0x… 64 hex characters"
                            value={importKey}
                            onChange={(event) => setImportKey(event.target.value)}
                            disabled={Boolean(api.busy)}
                            aria-describedby="owner-key-hint"
                          />
                          <span id="owner-key-hint" className="field-hint">
                            Needed for live executePayout because the vault is Ownable. Kept in JS memory only;
                            never stored, logged, or bundled.
                          </span>
                        </label>
                        <button
                          type="submit"
                          className="button button-secondary button-sm"
                          disabled={Boolean(api.busy) || !importKey.trim()}
                        >
                          Load key
                        </button>
                      </form>
                    ) : null}
                    </>
                  ) : (
                    <>
                      <div className="signer-top">
                        <div>
                          <div className="signer-title-row">
                            <KeyRound size={15} aria-hidden="true" />
                            <span className="signer-address">{shortAddress(api.signer.address, 10, 6)}</span>
                            <CopyButton value={api.signer.address} label="Copy signer address" compact />
                            <span className="pill pill-neutral">demo · memory only</span>
                          </div>
                          <p className="signer-help">
                            Local signing via viem. No wallet extension RPC paths are opened.
                          </p>
                        </div>
                        <div className="signer-actions">
                          <button
                            type="button"
                            className="button button-secondary button-sm"
                            onClick={() => void api.refreshBalances()}
                            disabled={Boolean(api.busy) || api.policy !== "ready"}
                            title="Refresh vault and signer balances via mixFetch (or rehearsal state)"
                          >
                            {api.balances.status === "loading" ? (
                              <Loader2 size={14} className="spin" aria-hidden="true" />
                            ) : (
                              <RefreshCw size={14} aria-hidden="true" />
                            )}
                            Refresh
                          </button>
                          <button
                            type="button"
                            className="button button-secondary button-sm"
                            onClick={() => void api.requestFaucet()}
                            disabled={Boolean(api.busy) || api.policy !== "ready"}
                            title="Mint 1,000 qUSD to the demo signer once per 24h on testnet"
                          >
                            {api.busy === "faucet" ? (
                              <Loader2 size={14} className="spin" aria-hidden="true" />
                            ) : (
                              <Droplets size={14} aria-hidden="true" />
                            )}
                            Faucet +1,000
                          </button>
                          <button
                            type="button"
                            className="button button-ghost button-sm"
                            onClick={api.generateSigner}
                            disabled={Boolean(api.busy)}
                            title="Replace the ephemeral demo signer"
                          >
                            Replace
                          </button>
                        </div>
                      </div>

                      <div className="balance-grid">
                        <div className="balance-card">
                          <span className="balance-label">Vault balance</span>
                          <span className="balance-value">
                            {api.balances.vaultQusd != null
                              ? `${api.balances.vaultQusd} ${api.balances.symbol}`
                              : api.balances.status === "loading"
                                ? "loading…"
                                : "—"}
                          </span>
                        </div>
                        <div className="balance-card">
                          <span className="balance-label">Signer balance</span>
                          <span className="balance-value">
                            {api.balances.signerQusd != null
                              ? `${api.balances.signerQusd} ${api.balances.symbol}`
                              : api.balances.status === "loading"
                                ? "loading…"
                                : "—"}
                          </span>
                        </div>
                        <div className="balance-card">
                          <span className="balance-label">Signer gas (tBNB)</span>
                          <span className="balance-value">
                            {api.balances.signerGas != null
                              ? api.balances.signerGas
                              : api.balances.status === "loading"
                                ? "loading…"
                                : "—"}
                          </span>
                        </div>
                      </div>

                      {api.balances.error ? (
                        <div className="notice notice-warn" role="status">
                          <AlertTriangle size={15} className="notice-icon" aria-hidden="true" />
                          <div>
                            <p className="notice-title">Chain state unavailable</p>
                            <p className="notice-body">{api.balances.error}</p>
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (prepareDisabled) return;
                    void api.preparePayout(recipient, amount);
                  }}
                >
                  <div className="field-grid">
                    <label className="field">
                      <span className="field-label">Recipient address</span>
                      <input
                        className="input input-mono"
                        type="text"
                        inputMode="text"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="0x…"
                        value={recipient}
                        onChange={(event) => setRecipient(event.target.value)}
                        disabled={Boolean(api.busy)}
                        aria-describedby="recipient-hint"
                      />
                      <span id="recipient-hint" className="field-hint">
                        Testnet recipient · non-zero valid 0x address
                      </span>
                    </label>
                    <label className="field">
                      <span className="field-label">Amount</span>
                      <span className="input-wrap">
                        <input
                          className="input input-amount"
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={amount}
                          onChange={(event) => setAmount(event.target.value)}
                          disabled={Boolean(api.busy)}
                        />
                        <span className="input-suffix">{api.balances.symbol}</span>
                      </span>
                      <span className="field-hint">Vault pays out · 18 decimals</span>
                    </label>
                  </div>

                  <div className="actions-row">
                    <button
                      type="submit"
                      className="button button-secondary"
                      disabled={prepareDisabled}
                      title={notReadyReason ?? "Read vault state, simulate executePayout and compute routeDigest"}
                    >
                      {api.busy === "prepare" ? (
                        <Loader2 size={15} className="spin" aria-hidden="true" />
                      ) : (
                        <Activity size={15} aria-hidden="true" />
                      )}
                      Prepare payout
                    </button>
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => void api.signAndBroadcast()}
                      disabled={signDisabled}
                      title={
                        !api.prepared
                          ? "Prepare a payout first."
                          : api.policy !== "ready"
                            ? "Routing policy is not ready."
                            : "Sign locally and broadcast executePayout via mixFetch"
                      }
                    >
                      {api.busy === "sign" ? (
                        <Loader2 size={15} className="spin" aria-hidden="true" />
                      ) : (
                        <Send size={15} aria-hidden="true" />
                      )}
                      Sign &amp; broadcast
                    </button>
                    <span className="actions-spacer" />
                    <span className="field-hint" id="payout-gate-hint">
                      {api.policy === "ready"
                        ? api.mode === "rehearsal"
                          ? "Simulated vault · no chain tx"
                          : "All routing gates armed"
                        : "Signing gate locked until policy ready"}
                    </span>
                  </div>
                </form>

                {api.prepared ? (
                  <div className="prepared-box">
                    <div className="prepared-head">
                      <span className="prepared-title">Prepared transcript</span>
                      <div className="card-heading-row">
                        {api.prepared.simulated ? <StatusPill status="rehearsal" /> : <StatusPill status="pass" label="Simulated OK" />}
                      </div>
                    </div>
                    <div className="digest-box">
                      <div className="digest-head">
                        <span className="kv-label">Route digest · keccak256(canonical transcript)</span>
                        <CopyButton value={api.prepared.digest} label="Copy route digest" compact />
                      </div>
                      <code className="digest-value">{api.prepared.digest}</code>
                    </div>
                    <div className="chips-row">
                      <span className="chip">
                        Recipient <strong>{shortAddress(api.prepared.recipient, 8, 4)}</strong>
                      </span>
                      <span className="chip">
                        Amount <strong>{api.prepared.amountDisplay} {api.balances.symbol}</strong>
                      </span>
                      <span className="chip">
                        Nonce <strong>{api.prepared.nonce}</strong>
                      </span>
                      <span className="chip">
                        Gas est.{" "}
                        <strong>{api.prepared.gasEstimate != null ? api.prepared.gasEstimate.toString() : "simulated"}</strong>
                      </span>
                    </div>
                  </div>
                ) : null}

                {api.payout ? (
                  <div className={`result-box ${api.payout.simulated ? "result-box-rehearsal" : ""}`} role="status">
                    <div className="result-head">
                      <span className="result-title">
                        {api.payout.status === "confirmed"
                          ? "Payout confirmed"
                          : api.payout.status === "pending"
                            ? "Payout broadcast — awaiting receipt"
                            : "Rehearsal payout complete"}
                      </span>
                      <StatusPill
                        status={
                          api.payout.status === "confirmed"
                            ? "confirmed"
                            : api.payout.status === "pending"
                              ? "running"
                              : "rehearsal"
                        }
                        label={
                          api.payout.simulated
                            ? "Simulated · not on-chain"
                            : api.payout.status === "pending"
                              ? "Pending"
                              : "Confirmed"
                        }
                      />
                    </div>
                    <div className="kv-grid">
                      <div className="kv-card">
                        <span className="kv-label">Transaction</span>
                        <span className="kv-value mono">
                          {api.payout.explorerUrl && api.payout.hash ? (
                            <a
                              className="text-link mono"
                              href={api.payout.explorerUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {shortAddress(api.payout.hash, 12, 8)}
                              <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          ) : (
                            "No on-chain transaction (rehearsal)"
                          )}
                        </span>
                      </div>
                      <div className="kv-card">
                        <span className="kv-label">PayoutExecuted.routeDigest</span>
                        <span className="kv-value mono">
                          {api.payout.eventDigest ? shortAddress(api.payout.eventDigest, 14, 8) : "—"}
                        </span>
                      </div>
                      <div className="kv-card">
                        <span className="kv-label">Payout ID</span>
                        <span className="kv-value mono">{api.payout.payoutId ?? "—"}</span>
                      </div>
                      <div className="kv-card">
                        <span className="kv-label">Block</span>
                        <span className="kv-value mono">{api.payout.blockNumber ?? "—"}</span>
                      </div>
                    </div>
                    <div className="actions-row">
                      <button
                        type="button"
                        className="button button-secondary button-sm"
                        onClick={() => void api.verifyAttestation()}
                        disabled={Boolean(api.busy)}
                      >
                        {api.busy === "verify" ? (
                          <Loader2 size={14} className="spin" aria-hidden="true" />
                        ) : (
                          <ShieldCheck size={14} aria-hidden="true" />
                        )}
                        Verify attestation
                      </button>
                      {api.verified === true ? (
                        <span className="chip">
                          <CheckCircle2 size={12} aria-hidden="true" />
                          {api.mode === "rehearsal" ? "Rehearsal digest match" : "Digest matches on-chain event"}
                        </span>
                      ) : null}
                      {api.payout.hash ? (
                        <a
                          className="button button-ghost button-sm"
                          href={`${EXPLORER_URL}/tx/${api.payout.hash}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open in explorer
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </section>
            </div>

            {/* Right rail */}
            <div className="column">
              <section className="card" aria-labelledby="pipeline-heading">
                <div className="card-head">
                  <div>
                    <h2 id="pipeline-heading" className="card-title">
                      Enforcement pipeline
                    </h2>
                    <p className="card-subtitle">Seven layers from browser egress to on-chain replay refusal.</p>
                  </div>
                </div>
                <div className="pipeline-list">
                  <PipelineRow
                    index="1"
                    title="CSP connect-src blocks routed hosts"
                    detail="RPC and explorer hosts are absent from connect-src; direct calls never leave."
                    status={canaryStatus}
                  />
                  <PipelineRow
                    index="2"
                    title="Live canary every session"
                    detail="A deliberate direct fetch must be blocked before signing is enabled."
                    status={canaryStatus}
                  />
                  <PipelineRow
                    index="3"
                    title="Fail-closed fetch/XHR guard"
                    detail="Any direct cross-origin attempt is rejected and recorded as a leak event."
                    status={guardStatus}
                  />
                  <PipelineRow
                    index="4"
                    title="Nym tunnel + source-IP proof"
                    detail="Tunnel ready and mixnet echo IP differs from the direct baseline."
                    status={
                      tunnelStatus === "pass" && sourceIpStatus === "pass"
                        ? "pass"
                        : tunnelStatus === "fail" || sourceIpStatus === "fail"
                          ? "fail"
                          : tunnelStatus === "running" || sourceIpStatus === "running"
                            ? "running"
                            : "idle"
                    }
                  />
                  <PipelineRow
                    index="5"
                    title="Refuse before signing"
                    detail="No signature or raw transaction is created while policy is BLOCKED."
                    status={api.policy === "ready" ? "pass" : api.policy === "blocked" ? "fail" : "idle"}
                  />
                  <PipelineRow
                    index="6"
                    title="Vault digest enforcement"
                    detail="Non-zero, unused routeDigest only; replay reverts before token transfer."
                    status={api.payout?.status === "confirmed" ? "pass" : "idle"}
                  />
                  <PipelineRow
                    index="7"
                    title="Transcript commitment"
                    detail="keccak256 of canonical transcript matches PayoutExecuted event."
                    status={api.verified === true ? "pass" : api.verified === false ? "fail" : "idle"}
                  />
                </div>
              </section>

              <section className="card" aria-labelledby="fixtures-heading">
                <div className="card-head">
                  <div>
                    <h2 id="fixtures-heading" className="card-title">
                      Refusal fixtures
                    </h2>
                    <p className="card-subtitle">
                      Exercise what happens when a privacy gate fails. Each block disables signing.
                    </p>
                  </div>
                </div>
                <div className="fixture-list">
                  <div className="fixture-row">
                    <div className="fixture-copy">
                      <p className="fixture-title">Attempt direct RPC</p>
                      <p className="fixture-detail">Raw fetch to RPC host; CSP must block before transmission.</p>
                    </div>
                    <button
                      type="button"
                      className="button button-danger-soft button-sm"
                      onClick={() => void handleFixture("leak", api.fixtureDirectLeak)}
                      disabled={Boolean(fixtureBusy) || Boolean(api.busy)}
                    >
                      {fixtureBusy === "leak" ? (
                        <Loader2 size={14} className="spin" aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={14} aria-hidden="true" />
                      )}
                      Test
                    </button>
                  </div>
                  <div className="fixture-row">
                    <div className="fixture-copy">
                      <p className="fixture-title">Tunnel unavailable</p>
                      <p className="fixture-detail">Simulates setup failure; policy enters BLOCKED.</p>
                    </div>
                    <button
                      type="button"
                      className="button button-secondary button-sm"
                      onClick={api.fixtureTunnelOff}
                      disabled={Boolean(api.busy)}
                    >
                      <WifiOff size={14} aria-hidden="true" />
                      Trigger
                    </button>
                  </div>
                  <div className="fixture-row">
                    <div className="fixture-copy">
                      <p className="fixture-title">Source IPs match</p>
                      <p className="fixture-detail">Simulates mixnet echo returning the direct IP; refuse.</p>
                    </div>
                    <button
                      type="button"
                      className="button button-secondary button-sm"
                      onClick={api.fixtureIpMatch}
                      disabled={Boolean(api.busy)}
                    >
                      <Network size={14} aria-hidden="true" />
                      Trigger
                    </button>
                  </div>
                </div>
                {api.leaks.length > 0 ? (
                  <div className="notice notice-danger" role="status">
                    <AlertTriangle size={15} className="notice-icon" aria-hidden="true" />
                    <div>
                      <p className="notice-title">{api.leaks.length} leak event(s) recorded</p>
                      <p className="notice-body">
                        Last: {lastLeak?.api} → {lastLeak?.host} ({lastLeak?.source})
                      </p>
                    </div>
                  </div>
                ) : recentBlockedFlow ? (
                  <div className="chips-row">
                    <span className="chip">
                      Last blocked <strong>{recentBlockedFlow.label}</strong>
                    </span>
                  </div>
                ) : null}
                <p className="fine-print">
                  Deep links: <span className="mono">?demo=tunnel-off</span> and{" "}
                  <span className="mono">?demo=ip-match</span> open blocked rehearsal scenes.
                </p>
              </section>

              <section className="card" aria-labelledby="guide-heading">
                <div className="card-head">
                  <div>
                    <h2 id="guide-heading" className="card-title">
                      Judge walkthrough
                    </h2>
                    <p className="card-subtitle">Three minutes from preflight to verified attestation.</p>
                  </div>
                </div>
                <ol className="walkthrough-list">
                  <li className="walkthrough-step">
                    <span className="walkthrough-num">1</span>
                    <p className="walkthrough-text">
                      <strong>Run live preflight.</strong> Watch the canary get blocked by CSP, tunnel come up,
                      and echo IPs differ.
                    </p>
                  </li>
                  <li className="walkthrough-step">
                    <span className="walkthrough-num">2</span>
                    <p className="walkthrough-text">
                      <strong>Load signer.</strong> Use the vault owner key for the deployed vault, or generate a
                      key and fund it with testnet tBNB and qUSD.
                    </p>
                  </li>
                  <li className="walkthrough-step">
                    <span className="walkthrough-num">3</span>
                    <p className="walkthrough-text">
                      <strong>Prepare payout.</strong> Reads, simulation and gas estimate run through mixFetch;
                      transcript digest is committed.
                    </p>
                  </li>
                  <li className="walkthrough-step">
                    <span className="walkthrough-num">4</span>
                    <p className="walkthrough-text">
                      <strong>Sign &amp; broadcast.</strong> Confirm receipt and open the PayoutExecuted event in
                      BscScan.
                    </p>
                  </li>
                  <li className="walkthrough-step">
                    <span className="walkthrough-num">5</span>
                    <p className="walkthrough-text">
                      <strong>Verify + download.</strong> Recompute digest against the event, then download
                      report, transcript and JSON evidence below.
                    </p>
                  </li>
                </ol>
                <p className="fine-print">
                  No owner key? Use <strong>Rehearsal mode</strong> to walk the UI, or deploy via{" "}
                  <span className="mono">contracts/</span> and set <span className="mono">NEXT_PUBLIC_*</span>{" "}
                  addresses.
                </p>
              </section>

              <ContractsPanel
                configured={IS_CONTRACT_CONFIGURED}
                tokenAddress={TOKEN_ADDRESS}
                vaultAddress={VAULT_ADDRESS}
              />
            </div>
          </div>

          <ReportTabs api={api} />
        </div>
      </main>

      <footer className="footer">
        <div className="shell footer-inner">
          <span>
            Quiet Treasury · Nym track · BNB Smart Chain testnet 97 ·{" "}
            <span className="mono">{api.mode === "rehearsal" ? "rehearsal" : "live"}</span>
          </span>
          <span>
            Mixnet hiding network metadata only. Addresses, amounts and timing stay public on-chain.
          </span>
        </div>
      </footer>

      <Toasts toasts={api.toasts} onDismiss={api.dismissToast} />
    </div>
  );
}
