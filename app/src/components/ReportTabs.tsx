"use client";

import { useMemo, useState } from "react";
import { Download, FileJson, FileText, ShieldCheck } from "lucide-react";
import { CopyButton } from "./CopyButton";
import { StatusPill } from "./StatusPill";
import type { QuietTreasuryApi } from "@/hooks/useQuietTreasury";
import { flowLatencyRows } from "@/lib/transcript";

type TabId = "flows" | "ip" | "bypass" | "latency" | "attestation" | "markdown";

const TABS: { id: TabId; label: string }[] = [
  { id: "flows", label: "Flows" },
  { id: "ip", label: "Source IP" },
  { id: "bypass", label: "Bypass" },
  { id: "latency", label: "Latency" },
  { id: "attestation", label: "Attestation" },
  { id: "markdown", label: "Markdown" },
];

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function ReportTabs({ api }: { api: QuietTreasuryApi }) {
  const [tab, setTab] = useState<TabId>("flows");
  const { data, markdown } = api.report;
  const latencyRows = useMemo(() => flowLatencyRows(data.flows), [data.flows]);
  const simulated = data.simulated;

  function downloadReportMd() {
    download("routing-report.md", markdown, "text/markdown");
  }
  function downloadReportJson() {
    download("routing-report.json", JSON.stringify(data, null, 2), "application/json");
  }
  function downloadTranscript() {
    if (!data.transcript) {
      api.pushToast("error", "No transcript yet", "Prepare a payout to build the routing transcript.");
      return;
    }
    download(
      "routing-transcript.json",
      JSON.stringify(data.transcript, null, 2),
      "application/json",
    );
  }

  return (
    <section className="card report-card" aria-labelledby="report-heading">
      <div className="card-head report-head">
        <div>
          <h2 id="report-heading" className="card-title">
            Routing report
          </h2>
          <p className="card-subtitle">
            Four required Nym sections plus route attestation. Redacted; no raw IP or private key.
          </p>
        </div>
        <div className="report-actions">
          <button type="button" className="button button-secondary button-sm" onClick={downloadReportMd}>
            <Download size={14} aria-hidden="true" />
            Report .md
          </button>
          <button type="button" className="button button-secondary button-sm" onClick={downloadReportJson}>
            <FileJson size={14} aria-hidden="true" />
            .json
          </button>
          <button type="button" className="button button-secondary button-sm" onClick={downloadTranscript}>
            <FileText size={14} aria-hidden="true" />
            Transcript
          </button>
        </div>
      </div>

      {simulated ? (
        <div className="notice notice-warn" role="note">
          <span className="notice-dot" aria-hidden="true" />
          <div>
            <p className="notice-title">Rehearsal report — not valid routing evidence</p>
            <p className="notice-body">
              Checks and latencies in this report are simulated for UI rehearsal. Run live preflight for
              evidence.
            </p>
          </div>
        </div>
      ) : null}

      <div className="tab-row" role="tablist" aria-label="Routing report sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab ${tab === item.id ? "tab-active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="tab-panel" role="tabpanel">
        {tab === "flows" ? (
          <div className="panel-stack">
            <div className="panel-summary-row">
              <span className="muted">
                {data.flows.length} recorded flow{data.flows.length === 1 ? "" : "s"}
              </span>
              <span className="muted">Routed hosts absent from CSP connect-src</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Flow</th>
                    <th>Host</th>
                    <th>Route</th>
                    <th>Phase</th>
                    <th>Status</th>
                    <th className="num">ms</th>
                  </tr>
                </thead>
                <tbody>
                  {data.flows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-cell">
                        No flows yet. Run preflight to record traffic.
                      </td>
                    </tr>
                  ) : (
                    data.flows.map((flow) => (
                      <tr key={flow.id}>
                        <td className="cell-strong">{flow.label || flow.method}</td>
                        <td className="mono cell-host">{flow.host}</td>
                        <td>
                          <span
                            className={`route-tag ${
                              flow.route === "mixnet"
                                ? "route-mixnet"
                                : flow.route === "blocked"
                                  ? "route-blocked"
                                  : "route-clearnet"
                            }`}
                          >
                            {flow.route}
                          </span>
                        </td>
                        <td>{flow.phase}</td>
                        <td>{flow.status}</td>
                        <td className="num mono">{flow.durationMs ?? "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="fine-print">
              Clearnet exceptions: nym-api topology bootstrap, entry gateway WebSocket, and the documented
              direct echo baseline (echo origin only). All BSC RPC calls use mixFetch.
            </p>
          </div>
        ) : null}

        {tab === "ip" ? (
          <div className="panel-stack">
            <div className="kv-grid">
              <div className="kv-card">
                <span className="kv-label">Echo service</span>
                <span className="kv-value mono">{data.echoHost}</span>
              </div>
              <div className="kv-card">
                <span className="kv-label">Mixnet source IP (redacted)</span>
                <span className="kv-value mono">{data.mixnetIpRedacted ?? "not run"}</span>
              </div>
              <div className="kv-card">
                <span className="kv-label">Direct baseline IP (redacted)</span>
                <span className="kv-value mono">{data.directIpRedacted ?? "not run"}</span>
              </div>
              <div className="kv-card">
                <span className="kv-label">Comparison</span>
                <span className="kv-value">
                  <StatusPill status={data.checks.sourceIp.status} />
                </span>
              </div>
            </div>
            <p className="panel-text">{data.checks.sourceIp.detail ?? "Run preflight to compare source IPs."}</p>
            <p className="fine-print">
              Transcript stores only salted SHA-256 hashes of IPs (`sha256(ip:runNonce)`), never raw
              addresses.
            </p>
          </div>
        ) : null}

        {tab === "bypass" ? (
          <div className="panel-stack">
            <div className="bypass-list">
              <div className="bypass-row">
                <span className="bypass-key">CSP canary</span>
                <span className="bypass-val">{data.checks.canary.detail ?? "not run"}</span>
                <StatusPill status={data.checks.canary.status} />
              </div>
              <div className="bypass-row">
                <span className="bypass-key">Leak guard</span>
                <span className="bypass-val">{data.checks.guard.detail ?? "not installed"}</span>
                <StatusPill status={data.checks.guard.status} />
              </div>
              <div className="bypass-row">
                <span className="bypass-key">Tunnel</span>
                <span className="bypass-val">{data.checks.tunnel.detail ?? "not run"}</span>
                <StatusPill status={data.checks.tunnel.status} />
              </div>
              <div className="bypass-row">
                <span className="bypass-key">Leak events</span>
                <span className="bypass-val">
                  {data.leaks.length === 0 ? "Zero leaks recorded" : `${data.leaks.length} blocked attempts`}
                </span>
                <StatusPill status={data.leaks.length === 0 ? "pass" : "fail"} />
              </div>
            </div>
            {data.leaks.length > 0 ? (
              <ul className="leak-list">
                {data.leaks.map((leak) => (
                  <li key={leak.id} className="mono">
                    {leak.api} → {leak.host} ({leak.source})
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="limits-block">
              <p className="limits-title">Stated limits</p>
              <ul className="limits-list">
                <li>`wss:` is broad because gateway hostnames come from runtime topology.</li>
                <li>JS guard misses `sendBeacon`, `EventSource`, `&lt;img&gt;`, `&lt;script&gt;`; CSP restricts them.</li>
                <li>Cross-origin iframes are outside page CSP; none are loaded.</li>
                <li>Route digest is a client-signed commitment to the transcript, not a cryptographic proof of mixnet traversal.</li>
              </ul>
            </div>
          </div>
        ) : null}

        {tab === "latency" ? (
          <div className="panel-stack">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Flow</th>
                    <th className="num">Mixnet median ms</th>
                    <th className="num">Samples</th>
                    <th>Direct baseline ms</th>
                  </tr>
                </thead>
                <tbody>
                  {latencyRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="empty-cell">
                        No mixnet latency samples yet.
                      </td>
                    </tr>
                  ) : (
                    latencyRows.map((row) => (
                      <tr key={row.method}>
                        <td className="cell-strong mono">{row.method}</td>
                        <td className="num mono">{row.medianMs ?? "—"}</td>
                        <td className="num mono">{row.samples}</td>
                        <td className="muted">Not measured in-app (CSP blocks direct RPC)</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="fine-print">
              Tunnel setup: {data.setupMs != null ? `${data.setupMs} ms` : "not run"}. Direct RPC baselines
              must come from a separate clearnet CLI run; browsers in this app intentionally block direct RPC.
            </p>
          </div>
        ) : null}

        {tab === "attestation" ? (
          <div className="panel-stack">
            <div className="digest-box">
              <div className="digest-head">
                <span className="kv-label">Route digest (keccak256 of canonical transcript)</span>
                {data.digest ? <CopyButton value={data.digest} label="Copy route digest" compact /> : null}
              </div>
              <code className="digest-value">{data.digest ?? "Prepare a payout to compute route digest"}</code>
            </div>
            <div className="kv-grid">
              <div className="kv-card">
                <span className="kv-label">Vault</span>
                <span className="kv-value mono">{data.vault || "not configured"}</span>
              </div>
              <div className="kv-card">
                <span className="kv-label">Token</span>
                <span className="kv-value mono">{data.token || "not configured"}</span>
              </div>
              <div className="kv-card">
                <span className="kv-label">Payout status</span>
                <span className="kv-value">
                  {data.payout ? (
                    <StatusPill
                      status={
                        data.payout.status === "confirmed"
                          ? "confirmed"
                          : data.payout.status === "pending"
                            ? "running"
                            : "rehearsal"
                      }
                      label={
                        data.payout.status === "confirmed"
                          ? "Confirmed"
                          : data.payout.status === "pending"
                            ? "Pending"
                            : "Rehearsal"
                      }
                    />
                  ) : (
                    <StatusPill status="idle" label={data.digest ? "Prepared" : "Not prepared"} />
                  )}
                </span>
              </div>
              <div className="kv-card">
                <span className="kv-label">Event digest match</span>
                <span className="kv-value">
                  <StatusPill
                    status={data.verified === true ? "pass" : data.verified === false ? "fail" : "idle"}
                    label={
                      data.verified === true
                        ? simulated
                          ? "Rehearsal match"
                          : "Verified"
                        : data.verified === false
                          ? "Mismatch"
                          : "Unverified"
                    }
                  />
                </span>
              </div>
            </div>
            <div className="attestation-actions">
              <button
                type="button"
                className="button button-secondary button-sm"
                onClick={api.verifyAttestation}
                disabled={!data.digest || !data.payout || Boolean(api.busy)}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                Verify attestation
              </button>
              <span className="fine-print">
                {simulated
                  ? "Rehearsal verification only checks the local simulated event."
                  : "Live verification re-reads the tx receipt through mixFetch and compares PayoutExecuted.routeDigest."}
              </span>
            </div>
            {data.transcript ? (
              <details className="details-block">
                <summary className="details-summary">
                  Routing transcript JSON
                  <span className="details-count">{data.transcript.flows.length} flows</span>
                </summary>
                <pre className="code-block">{JSON.stringify(data.transcript, null, 2)}</pre>
              </details>
            ) : null}
            <p className="fine-print">
              Honest limit: the on-chain digest binds the payout to the published transcript and blocks reuse;
              it is not a trustless proof that packets traversed the mixnet.
            </p>
          </div>
        ) : null}

        {tab === "markdown" ? (
          <div className="panel-stack">
            <div className="panel-summary-row">
              <span className="muted">Generated routing-report.md preview</span>
              <button type="button" className="button button-secondary button-sm" onClick={downloadReportMd}>
                <Download size={14} aria-hidden="true" />
                Download
              </button>
            </div>
            <pre className="code-block code-block-tall">{markdown}</pre>
          </div>
        ) : null}
      </div>
    </section>
  );
}
