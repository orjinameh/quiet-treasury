# Routing Report Template — Quiet Treasury

Generate from the app after each run; redact real client IPs before publishing.

```markdown
# Routing Report: Quiet Treasury

Generated: <timestamp>
Build commit: <sha>
Node/browser: <user agent>
Chain: BNB Smart Chain testnet (97) / <RPC host redacted if needed>
Token: <deployed qUSD address>
Vault: <deployed QuietTreasuryVault address>
Tunnel ready after: <ms>

## 1. Outbound flows

| Flow | Destination host | Route | Phase | Reason for clearnet |
|---|---|---|---|---|
| Nym topology/exit discovery | validator.nymtech.net | clearnet | setup | Required before mixnet packet exists |
| Entry gateway WebSocket | <gateway host>:<port> | clearnet | setup | Carries mixnet packets; sees IP not destinations |
| eth_chainId (warmup) | <bsc rpc host> | mixnet | warmup | |
| eth_blockNumber | <bsc rpc host> | mixnet | app | |
| qUSD balanceOf(vault) eth_call | <bsc rpc host> | mixnet | app | |
| qUSD faucet eth_call/estimate | <bsc rpc host> | mixnet | app | |
| executePayout eth_call simulation | <bsc rpc host> | mixnet | app | |
| eth_estimateGas | <bsc rpc host> | mixnet | app | |
| eth_getTransactionCount | <bsc rpc host> | mixnet | app | |
| eth_sendRawTransaction | <bsc rpc host> | mixnet | app | |
| eth_getTransactionReceipt | <bsc rpc host> | mixnet | app | |
| Echo service (mixnet) | <echo host> | mixnet | app | |
| Echo service (direct baseline) | <echo host> | clearnet | baseline | Documented latency/source-IP baseline |
| Explorer API (optional) | <explorer host> | mixnet | app | |
| CSP canary direct RPC attempt | <bsc rpc host> | blocked by CSP | canary | Proof of pre-send blocking; no request leaves |

No third-party scripts, fonts, images, analytics, iframes, or wallet-extension RPC paths loaded.

## 2. Source IP check

Echo service: <url>
| Path | IP (redacted) |
|---|---|
| Mixnet | 198.51.100.x |
| Direct | 203.0.113.x |

Result: PASS — the IPs differ.

## 3. Bypass check

Mechanism: fail-closed `fetch`/XHR leak guard + Content Security Policy (`connect-src` excludes routed RPC/explorer hosts; allows `'self'`, `wss:`, `https://validator.nymtech.net`, and the echo origin only for the documented direct baseline; `worker-src 'self' blob:`) + live CSP canary every session.

- Guard installed at startup: YES
- Leak events during app phase: <0 / list>
- CSP canary result: PASS / FAIL (blocked boolean: <true/false>)
- Proof: <console CSP violation snippet or screenshot reference>

Limits:
- `wss:` is broad because gateway hostnames come from runtime topology.
- Leak guard does not see `sendBeacon`, `EventSource`, `WebSocket`, `<img>`, `<script>` directly; CSP directives restrict them.
- Cross-origin iframes are outside page CSP; none are loaded.
- Hardware wallet/extension network paths avoided in demo by local testnet signer.
- Routing report withholds only network metadata; transaction contents remain public onchain.

## 4. Latency

| Flow | Mixnet median ms | Direct median ms | Samples |
|---|---:|---:|---:|
| eth_blockNumber | <ms> | <ms> | 3+ |
| BEP-20 balanceOf eth_call | <ms> | <ms> | 3+ |
| eth_estimateGas / eth_getCode | <ms> | <ms> | 3+ |
| eth_sendRawTransaction (single shot) | <ms> | n/a | 1 |

Tunnel setup: <ms>

## 5. Route attestation

- Vault: <vault address>
- Token: <qUSD address>
- Recipient: <recipient>
- Amount: <amount>
- Nonce: <nonce>
- Transcript: `routing-transcript.json`
- routeDigest: <0x keccak256 of canonical transcript>
- On-chain event: `PayoutExecuted(payoutId, token, recipient, amount, routeDigest)`
- Digest match: PASS / FAIL
- Verify command: `node scripts/verify-attestation.mjs --tx <hash> --transcript <path>`
- Honest limit: client-signed commitment to transcript; not cryptographic proof of mixnet traversal.

## 6. Transaction

- Tx hash: <hash>
- Status: confirmed / failed / not broadcast (blocked)
- Block: <number>
```

## Checklist before publishing

- [ ] Report is from a **live** run (not `REHEARSAL / SIMULATED RUN`), and transcript has `"simulated": false`.
- [ ] Every flow listed, including library/API calls.
- [ ] Only nym-api and gateway (+ documented baseline to echo origin only) are clearnet.
- [ ] Source IP comparison names echo service and passes.
- [ ] Bypass check ran to end; mechanism/result/limits stated; CSP canary blocked proof shown.
- [ ] Setup time given; medians for ≥3 flows. Direct baseline, if shown, comes from `scripts/measure-direct-baseline.mjs` and is labeled clearnet-only.
- [ ] Route digest recomputed from published transcript matches on-chain `PayoutExecuted` event (`node scripts/verify-attestation.mjs ...` prints PASS).
- [ ] Attestation limit stated (client commitment, not network proof).
- [ ] No real client IP, private key, or identifying personal data; testnet addresses only.
