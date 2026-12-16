# Routing Report — Quiet Treasury

Generated: 2026-12-16T15:23:28.391Z
App version: 0.1.0
Chain: BNB Smart Chain testnet (97)
RPC host: data-seed-prebsc-1-s1.bnbchain.org:8545
Echo host: api.ipify.org
Token: 0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71
Vault: 0x7aeD68B9E53b5106eF864De7471947BA6F915De5
Tunnel ready after: 3227 ms

## 1. Outbound flows

| Flow | Destination host | Route | Phase | Status | Latency ms |
|---|---|---|---|---|---|
| CSP canary direct RPC attempt | data-seed-prebsc-1-s1.bnbchain.org:8545 | blocked | canary | blocked | 264 |
| Nym tunnel setup (topology + gateway) | validator.nymtech.net / entry gateway | clearnet | setup | ok | 3227 |
| Echo source IP (baseline) | api.ipify.org | clearnet | baseline | ok | 135 |
| Echo source IP (mixnet) | api.ipify.org | mixnet | app | ok | 9717 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 9618 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 11088 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 11342 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 13670 |
| eth_getBalance | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 15242 |
| eth_chainId | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 559 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 6410 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 6571 |
| eth_getTransactionCount | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 712 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 637 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 782 |
| eth_estimateGas | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 374 |
| eth_fillTransaction | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 825 |
| eth_getBlockByNumber | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 1623 |
| eth_maxPriorityFeePerGas | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 2434 |
| eth_sendRawTransaction | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 878 |
| eth_getTransactionReceipt | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 528 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 2169 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 4145 |
| eth_getBalance | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 4335 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 4407 |
| eth_call | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 6306 |
| eth_getTransactionReceipt | data-seed-prebsc-1-s1.bnbchain.org:8545 | mixnet | app | ok | 978 |

Clearnet exceptions:
- `https://validator.nymtech.net` — nym-api topology bootstrap required before tunnel exists.
- Entry gateway WebSocket (`wss:`) — carries mixnet packets; sees client IP, not destinations.
- Echo service direct baseline (documented `baseline` phase only; allowed by CSP for the echo origin).
- All BNB RPC / explorer app requests use `mixFetch`; routed hosts are absent from `connect-src`.

## 2. Source IP check

Echo service: https://api.ipify.org

| Path | IP (redacted) |
|---|---|
| Mixnet | 109.199.120.x |
| Direct baseline | 172.166.156.x |

Result: PASS — Mixnet IP 109.199.120.x differs from direct 172.166.156.x

## 3. Bypass check

Mechanism: fail-closed `fetch`/XHR leak guard + Content Security Policy (`connect-src` excludes routed RPC/explorer hosts) + live CSP canary every session.

- Guard installed at startup: YES (fetch/XHR guard installed at startup)
- Leak events: 0
- CSP canary: PASS — connect-src blocked direct request (https://data-seed-prebsc-1-s1.bnbchain.org:8545/)
- Tunnel: PASS — Tunnel ready in 3227 ms

Limits:
- `wss:` is broad because gateway hostnames come from runtime topology.
- JS guard does not see `sendBeacon`, `EventSource`, `<img>`, or `<script>`; CSP directives restrict them.
- Cross-origin iframes are outside page CSP; none are loaded by this app.
- Browser-extension/hardware-wallet network paths are avoided by using the demo local signer.
- Leak guard and CSP protect browser paths; the route digest is a client-signed commitment, not a cryptographic proof of mixnet traversal.

## 4. Latency

| Flow | Mixnet median ms | Samples | Direct baseline ms |
|---|---:|---:|---|
| echo-mixnet | 9717 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_call | 6358 | 12 | not measured in-app (CSP blocks direct RPC) |
| eth_getBalance | 9789 | 2 | not measured in-app (CSP blocks direct RPC) |
| eth_chainId | 559 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_getTransactionCount | 712 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_estimateGas | 374 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_fillTransaction | 825 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_getBlockByNumber | 1623 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_maxPriorityFeePerGas | 2434 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_sendRawTransaction | 878 | 1 | not measured in-app (CSP blocks direct RPC) |
| eth_getTransactionReceipt | 753 | 2 | not measured in-app (CSP blocks direct RPC) |

Tunnel setup: 3227 ms

## 5. Route attestation

- Transcript: routing-transcript.json
- routeDigest: 0x59fb1b023978824b17c5ab25867f798b142aaac63ccedcf9a627f66f550bda1f
- Vault: 0x7aeD68B9E53b5106eF864De7471947BA6F915De5
- Token: 0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71
- Payout reference: 0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289
- Status: confirmed
- On-chain event digest: 0x59fb1b023978824b17c5ab25867f798b142aaac63ccedcf9a627f66f550bda1f
- Digest match: PASS
- Block: 148834113
- Verify command: `node scripts/verify-attestation.mjs --tx 0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289 --transcript routing-transcript.json`

## 6. Privacy notes

- Destinations still see request timing, content, and on-chain transaction data.
- BSC transaction data (vault, recipient, token, amount, digest) is public on-chain.
- Mixnet routing protects network metadata only; it does not provide on-chain address privacy.
- This report contains no raw client IP, private key, or personal data.

---

### Checklist

- [x] Outbound flows listed including library calls
- [x] CSP canary blocked direct request
- [x] Source IP comparison passed (redacted)
- [x] Zero leak events during app phase
- [x] Latency medians for ≥3 flows
- [x] Route digest committed
- [x] Digest matched on-chain event
