# Quiet Treasury

**Nym track — Network Privacy for Wallets, Apps and Agents ($10,000)**  
**BNB Smart Chain testnet (chain ID 97)**

A treasury payout console where a DAO signer prepares, simulates, signs, and broadcasts a BEP-20 payout while **direct RPC/API paths to routed hosts are blocked before transmission** by CSP + a fail-closed guard, and the signed transaction carries a **route digest** that commits to the payout's routing transcript and appears in an on-chain event.

> **Status (2026-12-16):** contracts are deployed to BSC testnet; two live route-attested qUSD payouts were prepared, signed locally, broadcast through Nym `mixFetch`, confirmed on-chain, and verified against the saved routing transcript. The **hosted demo** is live at **https://quiet-treasury.vercel.app**, the **demo video** is published at **https://youtu.be/_Wlyak_-1fc**, and the complete 2:58.3 video package is in [`demo-video/`](./demo-video/README.md). Real evidence is in [`evidence/`](./evidence/README.md). Source verification on BscScan was **not performed** because no explorer API key was available in this environment. All addresses, tx hashes, measurements, and screenshots in this repository are from recorded runs or are explicitly labelled simulated/rehearsal; no values are fabricated.

### Quick links

| Resource | Link |
|---|---|
| Hosted demo (Vercel) | https://quiet-treasury.vercel.app |
| Demo video (YouTube) | https://youtu.be/_Wlyak_-1fc |
| Source repository | https://github.com/orjinameh/quiet-treasury |
| Live payout #2 transaction | https://testnet.bscscan.com/tx/0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289 |
| Vault contract | https://testnet.bscscan.com/address/0x7aeD68B9E53b5106eF864De7471947BA6F915De5 |
| qUSD token contract | https://testnet.bscscan.com/address/0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71 |
| Live evidence | [`evidence/routing-report.md`](./evidence/routing-report.md) · [`evidence/routing-transcript.json`](./evidence/routing-transcript.json) · [`evidence/verify-attestation.txt`](./evidence/verify-attestation.txt) |
| Demo video package | [`demo-video/README.md`](./demo-video/README.md) |

[![Watch the Quiet Treasury demo on YouTube](./demo-video/quiet-treasury-thumbnail.jpg)](https://youtu.be/_Wlyak_-1fc)

*Click the thumbnail to watch the 2:58 demo on YouTube. Local backup copies: [`quiet-treasury-demo.mp4`](./demo-video/quiet-treasury-demo.mp4) (1080p) and [`quiet-treasury-demo-720p.mp4`](./demo-video/quiet-treasury-demo-720p.mp4) (720p).*

---

## Demo at a glance

**Hosted console (idle state).** Captured from https://quiet-treasury.vercel.app on 2026-12-16 after Vercel deployed commit `cd6c7c8`. This is the initial, pre-preflight UI — no live checks have been run in this screenshot. The vault and token addresses shown are the public BSC testnet contracts from §5.2.

<img src="./docs/assets/hosted-console.png" alt="Quiet Treasury hosted console in its initial idle state, showing routing preflight steps, enforcement pipeline, and configured vault and token addresses" width="820">

**Live preflight evidence (real live run, local production build).** Captured during the live payout #2 run in the local production build (`localhost:3100`), not on the hosted URL. It shows the CSP canary PASS, Nym tunnel ready in 3,227 ms, mixnet/direct source IPs differing (redacted), leak guard PASS, and zero leak events. Underlying report: [`evidence/routing-report.md`](./evidence/routing-report.md).

<img src="./evidence/live-preflight.png" alt="Live preflight screenshot: CSP canary blocked direct RPC, Nym tunnel ready, source IPs differ, leak guard pass, zero leaks" width="760">

**Live payout confirmed and verified (real live run).** The confirmed payout #2 and on-chain attestation check (`attestation verified · PASS`) from the same live run.

<img src="./evidence/live-payout-confirmed.png" alt="Live payout confirmed screenshot: 125 qUSD payout, transaction hash, block 148834113, route digest verified PASS" width="760">

**CSP canary clip (from the real live evidence scene in the demo video).** 6-second excerpt from the demo video at 00:40–00:46, showing the live preflight evidence and the production `connect-src` policy. The `REAL LIVE TESTNET EVIDENCE` label is part of the video scene. The underlying static evidence is [`evidence/live-preflight.png`](./evidence/live-preflight.png) and [`evidence/routing-report.md`](./evidence/routing-report.md).

<img src="./docs/assets/csp-canary.gif" alt="Demo video excerpt showing live preflight evidence: CSP canary blocked direct RPC before signing" width="720">

**Fail-closed refusal clip (SIMULATED rehearsal fixture, not live routing evidence).** 6-second excerpt from the demo video at 00:54–01:00. It shows the `?demo=tunnel-off` rehearsal fixture with policy BLOCKED and signing disabled. The amber `SIMULATED · NOT VALID ROUTING EVIDENCE` badge and in-frame watermark are burned into the clip. It demonstrates UI refusal behaviour; it is not evidence of a live Nym routing run.

<img src="./docs/assets/fail-closed.gif" alt="Demo video excerpt of watermarked simulated rehearsal fixture: tunnel unavailable, policy blocked, signing disabled" width="720">

---

## What is built and verified

- **Next.js 16.5.2 / React 19.2.0 / TypeScript console** (`app/`) with strict CSP response headers, Nym `mixFetch` + `setupMixTunnel` integration, live CSP canary, fail-closed `fetch`/XHR guard, source-IP comparison, local viem signer (ephemeral generated or memory-only owner-key import), payout prepare/simulate/estimate/sign/broadcast flow, refusal fixtures, report/transcript downloads, and attestation verification.
- **Hardhat contracts** (`contracts/`): `MockBEP20` (qUSD, faucetable testnet token) and `QuietTreasuryVault` with zero/reused-digest refusal and `PayoutExecuted(..., routeDigest)`, deployed to BSC testnet (addresses and deployment details in §5).
- **Judge CLIs**: `scripts/verify-attestation.mjs` (recomputes the transcript digest and matches it against the on-chain `PayoutExecuted` event) and `scripts/measure-direct-baseline.mjs` (separate clearnet latency baseline; not routing evidence).
- **Demo video**: 2:58.3 narrated video with burned-in captions, SRT sidecar, script, storyboard, on-screen notes, thumbnail, 1080p and 720p MP4s, and an accuracy checklist. Published on YouTube and included under [`demo-video/`](./demo-video/README.md).
- **Hosted demo**: https://quiet-treasury.vercel.app (Vercel production deployment of `main`). Response header `Content-Security-Policy` verified on 2026-12-16 to match the production policy in §4, and the console shows the configured public qUSD and vault addresses.

### Verification results (run on 2026-12-16)

| Check | Command | Result |
|---|---|---|
| App typecheck/lint | `cd app && npm run lint` | PASS (`tsc --noEmit`) |
| App unit tests | `cd app && npm test` | **8/8 pass** (`src/lib/__tests__/canonical.test.ts`, Vitest) |
| App production build | `cd app && npm run build` | PASS (Next.js 16.5.2; static `/` route) |
| App browser e2e | `cd app && npm run test:e2e` | **7/7 pass** (Playwright; run against the local production build on port 3100) |
| Contract tests | `cd contracts && npx hardhat test` | **9 passing** (3 `MockBEP20`, 6 `QuietTreasuryVault`) |
| Attestation verifier | `node scripts/verify-attestation.mjs --tx 0x0d28…b289 --transcript evidence/routing-transcript.json` | **PASS** — computed digest equals event digest and payout parameters match |
| Hosted demo | `curl` / Playwright against https://quiet-treasury.vercel.app | HTTP 200; production CSP matches §4; vault/token addresses rendered; title and heading load |
| Live BSC testnet audit | RPC reads of contracts, receipts, events, balances, `usedRouteDigests`, public testnet references | All recorded txs `success`; balances/state match §5 |

**Live BSC testnet payout #2 (captured evidence):** tx `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289`, block `148834113`, payoutId `2`, 125 qUSD to `0x000000000000000000000000000000000000dEaD`; on-chain `PayoutExecuted.routeDigest` equals the digest of [`evidence/routing-transcript.json`](./evidence/routing-transcript.json); the verifier prints **PASS**. An earlier live payout (#1, tx `0x2f4770eed6dce7ebfaa2df4cfb2f6fbe3a63776977180880e184efe7372c2c65`, block `148833616`, payoutId `1`) also confirmed on-chain; the saved report/transcript correspond to payout #2 only.

**Live run details (from the saved report):** CSP canary blocked the direct RPC fetch, Nym tunnel reached ready in 3,227 ms, mixnet/direct echo IPs differed, zero leak events, and all RPC reads/simulation/estimate/broadcast/receipt calls went through `mixFetch`. The full report has 27 recorded flows (24 `mixnet`, 2 documented `clearnet` setup/baseline flows, 1 `blocked` CSP canary attempt). These are single-run measurements, not benchmarks.

**Not verified / known gaps:** BscScan source verification was **not performed** (no explorer API key in this environment). BscScan pages could not be screenshotted because of a Cloudflare challenge, which was not bypassed. The deployed addresses have bytecode present via RPC. The hosted demo does **not** include the vault owner's private key; live payouts against the deployed vault require the owner key (not distributed) or deploying your own contracts. Browser e2e payout tests use clearly watermarked **rehearsal mode**.

---

## Contents

1. [What judges can do in 3 minutes](#1-what-judges-can-do-in-3-minutes)
2. [Refusal cases a judge can trigger](#2-refusal-cases-a-judge-can-trigger)
3. [Why this is novel (and honest limits)](#3-why-this-is-novel-and-honest-limits)
4. [Architecture and CSP](#4-architecture-and-csp)
5. [Contracts, addresses, and route digest](#5-contracts-addresses-and-route-digest)
6. [Run locally and deploy](#6-run-locally-and-deploy)
7. [What is private vs visible](#7-what-is-private-vs-visible)
8. [Routing report](#8-routing-report)
9. [Real vs simulated evidence and non-claims](#9-real-vs-simulated-evidence-and-non-claims)
10. [Repository layout](#10-repository-layout)
11. [Troubleshooting for judges](#11-troubleshooting-for-judges)
12. [Files index](#12-files-index)

---

## 1. What judges can do in 3 minutes

**Hosted demo:** https://quiet-treasury.vercel.app  
**Demo video (2:58.3):** https://youtu.be/_Wlyak_-1fc · local [`demo-video/quiet-treasury-demo.mp4`](./demo-video/quiet-treasury-demo.mp4) · [script](./demo-video/voiceover-script.md) · [storyboard](./demo-video/storyboard.md) · [captions](./demo-video/quiet-treasury-demo.srt)  
**BSC testnet explorer:** https://testnet.bscscan.com/  
**Live payout evidence:** [`evidence/routing-report.md`](./evidence/routing-report.md) · [`evidence/routing-transcript.json`](./evidence/routing-transcript.json) · tx `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289`

1. Open the hosted app at https://quiet-treasury.vercel.app (or run locally — see §6). The startup guard check shows **Pass**; signing is **Idle** and disabled.
2. Click **Run live preflight**. The app:
   - attempts one plain direct `fetch()` to the BSC RPC host (bypassing the JS guard) and requires **both** a rejected request and a `securitypolicyviolation` on `connect-src`;
   - calls `setupMixTunnel()` and waits for the Nym tunnel;
   - fetches the echo source IP through `mixFetch` and compares it with one documented direct baseline request (echo host only, `baseline` phase).

   All checks must pass with zero leak events before policy becomes **Ready** and signing is enabled. This takes roughly 5–60 seconds depending on tunnel setup. Live preflight requires a browser with WebAssembly/Worker support and working network access to the Nym network and the public BSC testnet RPC. If the tunnel or checks fail, policy enters **Blocked** and signing stays disabled; that refusal is the intended fail-closed behaviour.
3. Load a signer:
   - **Rehearsal mode:** click **Generate signer** (ephemeral local testnet key, memory only; no funds needed).
   - **Live payout against the deployed vault:** click **Use owner key** and paste the vault owner testnet key (memory only, never persisted or logged). The deployed vault is `Ownable`; its owner is `0x85DfF0bA9f235a9672fB25efe61FBC3323E8815b`. **The owner private key is not included in this repository or the hosted demo.** If you do not control the owner key, transfer vault ownership to a signer you control or deploy your own contracts with §5.5. Get testnet tBNB from https://testnet.bnbchain.org/faucet-smart if you need gas; **Faucet +1,000** calls `MockBEP20.faucet()` via mixnet (once per 24h per address).
4. Enter a recipient address and amount, then click **Prepare payout**. The app reads chain ID, token decimals, vault qUSD balance and nonce, checks `usedRouteDigests[digest]`, simulates `QuietTreasuryVault.executePayout(...)`, and estimates gas — all through `mixFetch` over the Nym mixnet. It freezes the canonical transcript and shows the **route digest** (`keccak256` of canonical transcript JSON).
5. Click **Sign & broadcast**. The app signs locally with viem and sends one transaction via mixnet. It records the tx hash immediately as **pending** and polls for the receipt; it never automatically re-signs on timeout. On confirmation it parses `PayoutExecuted` and checks the event's `routeDigest` against the prepared transcript.
6. Click **Verify attestation** to re-read the receipt through `mixFetch` and compare again, then download **Report .md**, **.json**, and **Transcript** from the Routing report panel. Judges can independently run (from a fresh clone, run `npm install` once at the repository root first so `viem` is available):
   ```bash
   npm install   # at quiet-treasury root, once
   node scripts/verify-attestation.mjs --tx <txHash> --transcript routing-transcript.json
   ```
7. Open the transaction on https://testnet.bscscan.com/tx/<txHash>. In **Logs** you will see `PayoutExecuted(payoutId, token, recipient, amount, routeDigest)`.
8. Trigger the refusal fixtures from the **Refusal fixtures** panel (see §2): each must leave **no signature, no raw transaction, no tx hash**.
9. No owner key or testnet tBNB? Click **Rehearsal mode** (or use `?demo=tunnel-off` / `?demo=ip-match`) to exercise the full UI with a local simulated vault. Every rehearsal check, flow, report and transcript is labeled **simulated / not valid routing evidence**. Reset clears the in-memory signer and disconnects the tunnel.

> **Hosting note:** the captured live payout #2 run in `evidence/` was performed in the local production build (`localhost:3100`), not on the Vercel URL. The hosted demo runs the same console code with the public testnet contract addresses configured via `app/.env.production` and the same production CSP; its screenshot in this README is an idle-state capture, not a live preflight run.

## 2. Refusal cases a judge can trigger

| Fixture / condition | What happens | What must NOT happen |
|---|---|---|
| **Attempt direct RPC** (`Test`) | Deliberate plain fetch to the routed RPC host is blocked by CSP `connect-src` before transmission; the app records a leak event and policy enters **Blocked**; the panel names the host | No signature, no broadcast, no `PayoutExecuted` |
| **Direct `fetch`/XHR guard** (devtools/e2e) | Wrapped `window.fetch` / `XMLHttpRequest.open` rejects any cross-origin direct request (except the echo host during the explicit baseline phase), records a leak event, and blocks signing | Request never sent; no signature, no broadcast |
| **Tunnel off** (`Trigger` in the panel, or `?demo=tunnel-off`) | Live tunnel failure blocks policy; deep link opens a blocked rehearsal scene | No signature, no broadcast |
| **IP match** (`Trigger` in the panel, or `?demo=ip-match`) | Live source-IP comparison fails; deep link opens a blocked rehearsal scene | No signature, no broadcast |
| **Route digest reuse** (repeat a submitted digest via script) | `QuietTreasuryVault.executePayout` reverts with `RouteDigestAlreadyUsed` | No second payout event |
| **Zero/invalid digest, zero recipient, zero amount, insufficient balance** | App refuses before signing; contract reverts if called directly | No tokens leave, no signature |
| **Broadcast timeout after signing** | App shows tx hash as pending and polls receipt; it does not re-sign with a new nonce | No duplicate payout |

Evidence for the on-chain refusals: [`evidence/refusal-notes.txt`](./evidence/refusal-notes.txt) records real `eth_call` simulations from the vault owner (no transaction sent): a reused digest reverted with `RouteDigestAlreadyUsed(bytes32)` and a zero digest reverted with `ZeroRouteDigest()`. Contract unit tests cover non-owner calls, zero recipient, zero amount, insufficient balance, and `ownerWithdraw` validation. Playwright e2e covers the CSP canary fixture, direct-fetch guard, tunnel-off and IP-match deep links, plus the watermarked rehearsal flow.

## 3. Why this is novel (and honest limits)

Nym's docs already describe browser CSP blocking and a routing report; the existing hackathon repo `lumuti118/bnb-nym-stealth-rpc` already does read-only mixnet RPC queries with leak checks. Quiet Treasury adds mechanisms that none of those provide:

1. **Route-attested payout.** The preflight produces a canonical routing transcript (checks, flow list, redacted source-IP hashes, CSP-canary proof, payout parameters). The app computes `routeDigest = keccak256(utf8(canonicalJson(transcript)))` and passes it to `QuietTreasuryVault.executePayout(token, recipient, amount, routeDigest)`. The vault rejects zero or reused digests and emits `PayoutExecuted(..., routeDigest, ...)`. This binds an on-chain state-changing payout to a tamper-evident routing report a judge can recompute and verify.
2. **Live pre-send canary instead of assumed blocking.** Every session proves the CSP path is active by running a deliberate direct-fetch attempt and requiring a CSP violation before enabling signing. The canary result is inside the signed route digest, so a run with a misconfigured CSP cannot produce an attesting payout.
3. **Fail-closed refusal before signing, not detection after a leak.** Signing and raw-tx construction are gated behind tunnel readiness + source-IP inequality + zero leak events + CSP canary pass. Any failed check leaves no signature material and no broadcast. The on-chain vault adds a second, deterministic refusal layer for replay/invalid digest.
4. **State-changing BNB Chain workflow in a browser, not a read-only CLI or generic router.** The output is a confirmed treasury payout transaction plus verifiable routing evidence, using real BSC testnet contracts.

**Honest limits (not claims of cryptographic proof):**

- The `routeDigest` is a **client-signed commitment to the transcript**, not a cryptographic proof that packets traversed the mixnet. The network-path evidence is CSP + guard + source-IP check + report, and the digest makes that report tamper-evident and linkable to the payout transaction.
- The contract validates the digest (non-zero, unused) and prevents reuse, but it **does not verify Nym routing**.
- Enforcement is **client-side** (CSP response header, JS fetch/XHR guard, live canary, tunnel readiness, source-IP comparison). A modified client could bypass it; there is no remote attestation of the browser.
- Nym protects network metadata (source IP from routed destinations), **not** transaction contents or on-chain privacy. The Nym entry gateway can see the client IP (though not the routed destinations). See §7.
- Testnet demonstration only. qUSD has no value. The local signer is not a production custody solution.

### Nearest products

| Product | What it does | Quiet Treasury difference |
|---|---|---|
| `lumuti118/bnb-nym-stealth-rpc` | Read-only BNB Chain RPC queries via Nym with leak check and evidence JSON | State-changing payout, browser CSP pre-send blocking, local signing, route-attested vault event, refusal before signature |
| AgentMix (Nym forum proposal) | Generic agent HTTP/LLM traffic router + leak audit, pre-MVP | BNB treasury-specific dApp, on-chain vault, verifiable payout attestation |
| anon-rpc (EF × Nym) | Standard/harness for wallet RPC privacy over Nym | End-user treasury console with complete routing report and attested payout flow |
| Clearnet treasury/multisig UIs | Broadcast via public RPC with IP + address queries visible | Direct routed-host paths blocked before send; refuses to sign on routing failure |

## 4. Architecture and CSP

```text
┌──────────────────────── Browser (strict CSP) ────────────────────────┐
│ Next.js 16 App Router client console                                 │
│  ├─ CSP canary: raw direct fetch(rpc) ──► BLOCKED by CSP (violation) │
│  ├─ leak guard: wraps fetch/XHR, throws + records direct attempts    │
│  ├─ Nym tunnel (worker + WASM) ──► wss gateway ──► Nym mixnet        │
│  │     └─ mixFetch: BSC RPC calls + echo calls                       │
│  ├─ policy: preflight → READY / BLOCKED (signing gated on READY)     │
│  ├─ local signer (viem, ephemeral or imported owner testnet key)     │
│  ├─ flow recorder + canonical transcript + keccak256 routeDigest     │
│  └─ viem http transport with recorded mixFetch (never direct fetch)  │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ executePayout(..., routeDigest) via mixFetch
                                   ▼
┌──────────────────── BNB Smart Chain testnet (97) ───────────────────┐
│ QuietTreasuryVault.executePayout(token, recipient, amount, digest)  │
│   ├─ onlyOwner, non-zero/unused routeDigest, balance checks         │
│   ├─ token.safeTransfer(recipient, amount)                          │
│   └─ emits PayoutExecuted(payoutId, token, recipient, amount, digest)│
│ MockBEP20 (qUSD test token) with faucet() + ownerMint()             │
└──────────────────────────────────────────────────────────────────────┘
```

### Actual CSP (generated by `app/next.config.ts` response headers)

Production build (single-line header value as served by the hosted demo):

```text
default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' wss: https://validator.nymtech.net https://api.ipify.org; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'
```

- `connect-src` **excludes the BSC RPC host and explorer host** so direct calls are blocked before transmission. The hosted response header was verified on 2026-12-16 to match this production policy (no dev-only `'unsafe-eval'` or `ws:`).
- The configured echo origin (`https://api.ipify.org` by default, derived from `NEXT_PUBLIC_ECHO_URL`) is allowed in `connect-src` solely so the app can perform the one documented direct echo baseline. The fail-closed JS guard still blocks direct requests to that origin outside the explicit `baseline` phase; all other cross-origin `fetch`/XHR requests are blocked unconditionally.
- `https://validator.nymtech.net` and `wss:` are required by the Nym tunnel worker (topology bootstrap + entry gateway). `wss:` stays broad because gateway hostnames come from runtime topology; documented as a limit.
- `worker-src 'self' blob:` is required because the mix-tunnel starts its worker from an object URL.
- `script-src` allows `'unsafe-inline'` for Next.js hydration/bootstrap scripts and `'wasm-unsafe-eval'` for the Nym WASM module. No external scripts, fonts, images, analytics, or iframes are loaded. Dev mode additionally adds `'unsafe-eval'` and `ws:` for Next.js HMR only.
- Guard limitation: the JS fetch/XHR wrapper does not see `sendBeacon`, `EventSource`, `<img>`, or `<script>`; CSP directives restrict those instead. Cross-origin iframes are outside page CSP and none are loaded by this app.
- Verify deployed response headers contain this CSP (production mode, without dev-only `ws:` / `'unsafe-eval'`). Do not "fix" canary failures by adding the RPC host to `connect-src`.

## 5. Contracts, addresses, and route digest

**Network facts** (verified against public RPC on 2026-12-16): chain ID `97` (`0x61`), RPC `https://data-seed-prebsc-1-s1.bnbchain.org:8545`, explorer `https://testnet.bscscan.com`, faucet `https://testnet.bnbchain.org/faucet-smart`, gas token tBNB.

### 5.1 Public testnet contracts (verified via `eth_getCode` / `eth_call` on 2026-12-16)

| Contract | Address | Verified detail |
|---|---|---|
| WBNB (testnet) | `0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd` | bytecode present; `symbol()` = `WBNB`; `decimals()` = `18` |
| BUSD (testnet) | `0xed24fc36d5ee211ea25a80239fb8c4cfd80f12ee` | bytecode present; `symbol()` = `BUSD`; `decimals()` = `18` |
| PancakeSwap V2 Router (testnet) | `0xD99D1c33F9fC3444f8101754aBC46c52416550D1` | bytecode present |
| PancakeSwap V2 Factory (testnet) | `0x6725F303b657a9451d8BA641348b6761A6CC7a17` | bytecode present |
| Multicall3 (canonical) | `0xca11bde05977b3631167028862be2a173976ca11` | bytecode present |

These are infrastructure references only. The payout demo uses our own qUSD token and vault so the flow is fully controlled and judge-mintable. They are also listed in the app's **Contracts** panel (collapsed under "Verified testnet infrastructure").

### 5.2 Project contracts (deployed on BSC testnet)

Deployed 2026-12-16 by `0x85DfF0bA9f235a9672fB25efe61FBC3323E8815b`. Machine-readable record: [`contracts/deployments/bsc-testnet.json`](./contracts/deployments/bsc-testnet.json) (copy in [`evidence/bsc-testnet-deployment.json`](./evidence/bsc-testnet-deployment.json)).

| Contract | Address | Deployment / funding | Env var | On-chain state verified via RPC |
|---|---|---|---|---|
| `MockBEP20` (`qUSD`, "Quiet Test USD", 18 decimals) | `0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71` | Deploy tx `0x58af711946d5cbf3e397adc4c6c342feb416fd4fe096a283c79df2db44e67182`, block `148832374` | `NEXT_PUBLIC_TOKEN_ADDRESS` | Bytecode present; `name()` = `Quiet Test USD`; `symbol()` = `qUSD`; `decimals()` = `18`; owner = deployer. BscScan source verification **not performed** |
| `QuietTreasuryVault` | `0x7aeD68B9E53b5106eF864De7471947BA6F915De5` | Deploy tx `0xce6edefb0233f3f9a407b30518988d9a12e288356f70492fb73002a0d9c8a240`, block `148832640`; funded with 100,000 qUSD in tx `0xdbf1c9b1f64a406265af5c84b6780bdf0cc6458e89371362cd8eea030ab6f2a3`, block `148832646` | `NEXT_PUBLIC_VAULT_ADDRESS` | Bytecode present; owner = deployer; `payoutCount()` = `2`; qUSD balance = `99,750` qUSD. BscScan source verification **not performed** |

- Token: https://testnet.bscscan.com/address/0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71
- Vault: https://testnet.bscscan.com/address/0x7aeD68B9E53b5106eF864De7471947BA6F915De5
- Funding tx: https://testnet.bscscan.com/tx/0xdbf1c9b1f64a406265af5c84b6780bdf0cc6458e89371362cd8eea030ab6f2a3 (minted 100,000 qUSD to the vault via `ownerMint`; receipt shows `Transfer` from `0x000…000` to the vault)

**Live route-attested payouts (both confirmed on-chain):**

| Payout | Tx | Block | Amount | Recipient | `routeDigest` in `PayoutExecuted` | Saved transcript/report? |
|---|---|---:|---|---|---|---|
| #1 (`payoutId` 1) | `0x2f4770eed6dce7ebfaa2df4cfb2f6fbe3a63776977180880e184efe7372c2c65` | `148833616` | 125 qUSD | `0x000000000000000000000000000000000000dEaD` | `0x910e0c5617e36bafea874a46354069a7c91d87a22f907302a7e2d447cf35b93e` | No — on-chain tx/event verified; transcript not saved in this repo |
| #2 (`payoutId` 2) | `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289` | `148834113` | 125 qUSD | `0x000000000000000000000000000000000000dEaD` | `0x59fb1b023978824b17c5ab25867f798b142aaac63ccedcf9a627f66f550bda1f` | **Yes** — [`evidence/routing-transcript.json`](./evidence/routing-transcript.json) recomputes to this digest; `usedRouteDigests[digest]` = `true` |

- Live payout #2: https://testnet.bscscan.com/tx/0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289
- Live payout #1: https://testnet.bscscan.com/tx/0x2f4770eed6dce7ebfaa2df4cfb2f6fbe3a63776977180880e184efe7372c2c65
- After both payouts the vault balance is **99,750 qUSD** (100,000 funded − 250 paid) and `payoutCount()` is **2**, matching the two `PayoutExecuted` events.

Deployment outputs are written to `contracts/deployments/bsc-testnet.json` and printed as README-ready markdown. The deploy script also mints 100,000 qUSD to the vault for demo payouts.

### 5.3 Contract interfaces (as implemented)

```solidity
// MockBEP20.sol — testnet-only BEP-20 (OpenZeppelin ERC20 + Ownable)
contract MockBEP20 is ERC20, Ownable {
    uint256 public constant FAUCET_AMOUNT = 1_000e18;
    uint256 public constant FAUCET_COOLDOWN = 1 days;
    mapping(address => uint256) public lastFaucetAt;

    error FaucetCooldown(uint256 nextAllowedAt);

    function faucet() external;                                // mints 1,000 qUSD once per 24h per address
    function ownerMint(address to, uint256 amount) external;   // owner only, funds the vault for demo
}

// QuietTreasuryVault.sol — owner is the treasurer signer (demo key)
contract QuietTreasuryVault is Ownable {
    mapping(bytes32 => bool) public usedRouteDigests;
    uint256 public payoutCount;

    event PayoutExecuted(
        uint256 indexed payoutId,
        address indexed token,
        address indexed recipient,
        uint256 amount,
        bytes32 routeDigest
    );

    error ZeroRouteDigest();
    error RouteDigestAlreadyUsed(bytes32 routeDigest);
    error ZeroRecipient();
    error ZeroAmount();
    error InsufficientTokenBalance(address token, uint256 balance, uint256 required);

    function executePayout(
        address token,
        address recipient,
        uint256 amount,
        bytes32 routeDigest
    ) external returns (uint256 payoutId);

    function ownerWithdraw(address token, address to, uint256 amount) external;
}
```

Non-owner calls revert with OpenZeppelin's `OwnableUnauthorizedAccount(address)`. **What the contract enforces (code-checkable):** caller is owner; `routeDigest != bytes32(0)`; digest unused; recipient and amount non-zero; token balance sufficient; token transfer succeeds; `usedRouteDigests[digest] = true` before transfer; event emitted. **What it cannot enforce:** that packets actually went through Nym. The client/UI enforces the routing gate before signing; the vault binds the result to the on-chain payout and refuses replay.

### 5.4 Route digest and transcript

`routing-transcript.json` (canonical JSON: keys sorted lexicographically at every level, arrays preserve order, no insignificant whitespace, UTF-8):

```json
{
  "amount": "<amount in wei>",
  "chainId": 97,
  "checks": {
    "cspCanaryBlocked": true,
    "directIpHash": "<sha256(directIp + ':' + runNonce)>",
    "ipsDiffer": true,
    "leakEvents": 0,
    "mixnetIpHash": "<sha256(mixnetIp + ':' + runNonce)>",
    "tunnelReady": true
  },
  "flows": [
    {"host": "<rpc-host>", "method": "eth_blockNumber", "phase": "app", "route": "mixnet", "status": "ok"}
  ],
  "nonce": "<pending transaction nonce>",
  "recipient": "<recipient address>",
  "runNonce": "<random hex>",
  "simulated": false,
  "timestampUtc": "<ISO-8601>",
  "token": "<qUSD address>",
  "vault": "<vault address>",
  "version": 1
}
```

The schema above is illustrative; the exact saved live transcript is in [`evidence/routing-transcript.json`](./evidence/routing-transcript.json) (12 flows: tunnel setup, echo baseline, echo mixnet, and 9 RPC calls captured before freeze; `nonce: 4`; `amount: "125000000000000000000"`; `recipient: 0x000000000000000000000000000000000000dEaD`).

`routeDigest = keccak256(utf8(canonicalJson(transcript)))` (viem `keccak256(stringToBytes(...))`). No raw IP addresses are stored in the transcript or report; only salted hashes and redacted display values. `runNonce` is per-run; the transcript is downloadable with the report for judge verification.

Notes:
- Blocked flows/phases (the CSP canary attempt) are excluded from `transcript.flows`; the canary outcome is committed via `checks.cspCanaryBlocked`. The full flow list, including blocked attempts, is in the report.
- The transcript is frozen before signing. Simulation/estimate/broadcast flows that happen after digest computation appear in the report flow table but are not retroactively added to the signed transcript (the digest is already in calldata).
- `simulated: true` transcripts (rehearsal mode) are rejected by `scripts/verify-attestation.mjs`.

### 5.5 Build, deploy, verify commands

```bash
cd contracts
cp .env.example .env   # DEPLOYER_PRIVATE_KEY (testnet-only), BSC_TESTNET_RPC_URL
npm install
npm test
npm run deploy:testnet # deploys MockBEP20(owner) then QuietTreasuryVault(owner=deployer), funds vault 100,000 qUSD
# writes contracts/deployments/bsc-testnet.json; update README §5.2 and app/.env.local
# optional top-up after deployment:
TOKEN_ADDRESS=<qUSD> VAULT_ADDRESS=<Vault> FUND_AMOUNT=100000 npm run fund:vault

# Intended BscScan verification commands (NOT run in this environment — no explorer API key):
npx hardhat verify --network bscTestnet <MockBEP20-address> <owner-address>
npx hardhat verify --network bscTestnet <Vault-address> <owner-address>
```

Non-97 networks (e.g. local Hardhat) write `<network>.json` instead of `bsc-testnet.json` and skip explorer-verify hints. `npm run deploy:testnet` requires a funded deployer key with tBNB. Never use mainnet keys or real funds.

## 6. Run locally and deploy

Prerequisites: Node 20+ (tested on Node 24.22.2), npm, a modern Chromium/Firefox browser. No wallet extension is needed; the demo uses an ephemeral local testnet-only signer so no extension background RPC can bypass the page's CSP.

From a fresh clone, install the root dependency once for the judge CLI scripts (`viem`):

```bash
npm install   # at the quiet-treasury repository root
```

Then run the app:

```bash
cd app
cp .env.example .env.local   # fill NEXT_PUBLIC_TOKEN_ADDRESS and NEXT_PUBLIC_VAULT_ADDRESS after deploy
npm install
npm run dev                  # Next.js dev server with CSP headers; open printed localhost URL
npm run lint                 # TypeScript check (tsc --noEmit)
npm test                     # Vitest unit tests (8 tests)
npx playwright install chromium   # once, if browser not installed
npm run test:e2e             # Playwright: 7 tests (rehearsal payout, CSP/guard/fixtures, mobile, reset)
npm run build && npm start   # production build (strict production CSP) on port 3000
```

The app is a Next.js app with response-header CSP (`next.config.ts`), not a static `_headers` file. If hosting behind another proxy, verify the response `Content-Security-Policy` matches production (no dev `'unsafe-eval'`/`ws:`) and no conflicting narrower policy is added.

**Production build env:** `app/.env.production` is committed and contains only the **public** BSC testnet deployment addresses (`NEXT_PUBLIC_TOKEN_ADDRESS`, `NEXT_PUBLIC_VAULT_ADDRESS`, chain/RPC/explorer/echo URLs) so production builds such as the hosted demo are configured out of the box. It contains no private keys. `app/.env.local` (gitignored) can override those values for local testing. `NEXT_PUBLIC_*` values are inlined into the client bundle at build time; restart/rebuild after changing them. Never put a private key in any `NEXT_PUBLIC_*` variable.

### Environment variables (`app/.env.example` / `app/.env.production`)

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_CHAIN_ID` | `97` |
| `NEXT_PUBLIC_RPC_URL` | `https://data-seed-prebsc-1-s1.bnbchain.org:8545` |
| `NEXT_PUBLIC_TOKEN_ADDRESS` | deployed `MockBEP20` address: `0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71` |
| `NEXT_PUBLIC_VAULT_ADDRESS` | deployed `QuietTreasuryVault` address: `0x7aeD68B9E53b5106eF864De7471947BA6F915De5` |
| `NEXT_PUBLIC_EXPLORER_URL` | `https://testnet.bscscan.com` |
| `NEXT_PUBLIC_ECHO_URL` | HTTPS echo service (default `https://api.ipify.org`; its origin is added to `connect-src` for the baseline) |

### Direct latency baseline (separate from the browser app)

The browser app intentionally blocks direct RPC, so it cannot measure a direct RPC baseline in-app. To capture one alongside the mixnet report, run from a clearnet host:

```bash
npm install   # at quiet-treasury root, installs viem for scripts
npm run baseline:direct -- --rpc https://data-seed-prebsc-1-s1.bnbchain.org:8545 --samples 5 --out evidence/direct-baseline.json
```

This writes a clearly labeled clearnet baseline (`kind: "direct-clearnet-baseline"`). It is **not** a routing report or routing evidence and must not be substituted for the app's mixnet measurements. The saved [`evidence/direct-baseline.json`](./evidence/direct-baseline.json) was measured 2026-12-16 with 5 samples per method: medians 82 ms (`eth_chainId`), 81 ms (`eth_blockNumber`), 82 ms (`eth_getBalance`). These are clearnet latency figures only, from one run.

### Hosting notes

- Hosted URL: https://quiet-treasury.vercel.app. The production deployment for commit `cd6c7c8` completed successfully (GitHub commit status `Vercel: success`) and serves the production CSP above.
- If you redeploy elsewhere, ensure `.env.production` or your host's env vars supply the public token/vault addresses, and verify the response `Content-Security-Policy` header. Do not add the BSC RPC host to `connect-src`.
- The hosted app has no vault owner private key. Live payout against the deployed vault requires the owner key (not distributed) or your own deployment; rehearsal mode is available for UI review.

## 7. What is private vs visible

**Mixnet hides from routed destinations (RPC, explorer, echo):** the signer's source IP. They still see request content (method, addresses, calldata, timing) and the tx once broadcast.

**Visible on-chain anyway:** treasury/vault address, recipient, token, amount, routeDigest, payout event, block time. Mixnet does not provide on-chain address privacy and this project does not claim it.

**Clearnet by design:**
- `https://validator.nymtech.net` topology bootstrap before a tunnel exists;
- entry-gateway WebSocket (`wss:`) carries mixnet packets and can see the client IP but not the routed destinations;
- the direct echo baseline is one documented `baseline`-phase request to the echo origin (the only non-same-origin host the JS guard allows, and only during that phase).

All are listed in the routing report and, where recorded before transcript freeze, in the transcript flows.

**Local signer:** demo-only, either generated in-browser with viem (`generatePrivateKey` / `privateKeyToAccount`) or imported as the vault owner testnet key via **Use owner key**, held **unencrypted in JS memory only**, cleared on refresh, Reset, or entering rehearsal mode, never written to `localStorage`/`sessionStorage`, never logged. The only `localStorage` use in the app is the light/dark theme preference. It is not a production custody solution; use testnet keys only. No private key or `.env` contents are committed to this repository.

## 8. Routing report

Generated by the app and downloadable as Markdown + JSON + transcript. The report contains:

1. **Outbound flows** — every recorded flow with host, route (`mixnet` / `clearnet` / `blocked`), phase, status and latency; clearnet exceptions and blocked canary attempt listed.
2. **Source IP check** — echo host, mixnet vs direct baseline IPs redacted (last octet masked), PASS/FAIL and detail. Transcript stores only salted SHA-256 hashes.
3. **Bypass check** — CSP canary result + blocked URI, guard status, leak events list, tunnel status, and stated limits.
4. **Latency** — per-method mixnet medians and sample counts, tunnel setup time, and an explicit note that direct RPC baseline is not measured in-app (use `scripts/measure-direct-baseline.mjs` separately).
5. **Route attestation** — vault, token, route digest, transcript JSON, tx hash/explorer link, `PayoutExecuted.routeDigest` match status, verify command, and honest limit.
6. **Privacy notes** and checklist.

The saved live report ([`evidence/routing-report.md`](./evidence/routing-report.md), [`evidence/routing-report.json`](./evidence/routing-report.json)) was generated `2026-12-16T15:23:28.391Z` with `mode: "live"`, `simulated: false`, `verified: true`, and 27 recorded flows (24 mixnet, 2 clearnet, 1 blocked canary). Key single-run values: tunnel setup **3,227 ms**; blocked CSP canary attempt **264 ms**; mixnet echo **9,717 ms**; `eth_call` mixnet median **6,358 ms** over 12 samples; direct baseline echo **135 ms**; zero leak events; mixnet IP `109.199.120.x` vs direct `172.166.156.x`. These numbers are from that run only and are not a performance benchmark.

Rehearsal reports carry a prominent `REHEARSAL / SIMULATED RUN — NOT VALID ROUTING EVIDENCE` watermark and are rejected by the verifier CLI.

## 9. Real vs simulated evidence and non-claims

This table maps every public claim to its evidence so judges can distinguish real testnet results from simulated/rehearsal demonstrations.

| Claim / artifact | Evidence | Status |
|---|---|---|
| qUSD token and vault deployed on BSC testnet 97 | [`evidence/bsc-testnet-deployment.json`](./evidence/bsc-testnet-deployment.json); RPC audit 2026-12-16 (bytecode, owner, name/symbol/decimals, balances) | **Real** |
| Vault funded with 100,000 qUSD | Funding tx `0xdbf1…f2a3`, block `148832646`, receipt `success`; vault balance 99,750 after two 125 qUSD payouts | **Real** |
| Live payout #1 and #2 confirmed on-chain | Receipts `success`; `PayoutExecuted` events with payoutId 1/2 and route digests in §5.2 | **Real** |
| Saved transcript digest matches payout #2 event digest | [`evidence/verify-attestation.txt`](./evidence/verify-attestation.txt) exact verifier output **PASS**; recomputed on 2026-12-16 | **Real** |
| Live preflight: CSP canary blocked, tunnel 3,227 ms, IPs differ, zero leaks, mixnet flows | [`evidence/routing-report.md`](./evidence/routing-report.md), [`evidence/routing-report.json`](./evidence/routing-report.json), [`evidence/routing-transcript.json`](./evidence/routing-transcript.json), [`evidence/live-preflight.png`](./evidence/live-preflight.png), [`evidence/live-payout-confirmed.png`](./evidence/live-payout-confirmed.png) | **Real live run**, captured in the local production build (`localhost:3100`) on 2026-12-16. The network-path checks are client-side measurements reported by the app; the digest commits to them but is not cryptographic proof of mixnet traversal |
| On-chain reused/zero digest refusal | [`evidence/refusal-notes.txt`](./evidence/refusal-notes.txt) — `eth_call` simulations from vault owner, no tx sent | **Real simulation** (`eth_call`), not a mined transaction |
| UI refusal fixtures and rehearsal payout flow | Playwright e2e (7 tests) and contract tests (9 passing); rehearsal screenshots in demo video | **Simulated/rehearsal** for UI flows; contract logic tested on local Hardhat |
| Demo video on YouTube and local MP4 | https://youtu.be/_Wlyak_-1fc; [`demo-video/quiet-treasury-demo.mp4`](./demo-video/quiet-treasury-demo.mp4), 720p copy, SRT, script, storyboard, thumbnail | Video contains **real live evidence scenes** (Scenes 3b, 4, 5, 6) and **watermarked simulated rehearsal scenes** (Scenes 3c, 7). See [`demo-video/production-notes.md`](./demo-video/production-notes.md) |
| Hosted demo loads with production CSP and configured contracts | `docs/assets/hosted-console.png` captured 2026-12-16 from https://quiet-treasury.vercel.app; HTTP 200; response CSP matches §4; public token/vault addresses rendered | **Real idle-state screenshot** of hosted app after commit `cd6c7c8`. Not a live preflight/payout run |
| `docs/assets/csp-canary.gif` | 6 s clip from demo video 00:40–00:46, real live preflight evidence plate | **Real evidence shown in video clip**; source stills/report in `evidence/` |
| `docs/assets/fail-closed.gif` | 6 s clip from demo video 00:54–01:00, `?demo=tunnel-off` rehearsal fixture | **Simulated rehearsal**, watermarked `SIMULATED · NOT VALID ROUTING EVIDENCE`; not live routing evidence |
| Direct latency baseline (81–82 ms medians) | [`evidence/direct-baseline.json`](./evidence/direct-baseline.json) | **Real clearnet measurement**, explicitly **not** routing evidence |
| BscScan contract source verification | Not available | **Not performed** — no explorer API key; BscScan Cloudflare challenge not bypassed. Do not claim verified source |
| Hosted live payout / hosted preflight run | Not recorded | **Not claimed** — hosted screenshot is idle state; live evidence is from local production build |

### Explicit non-claims

- **No on-chain anonymity.** Vault, token, recipient, amount, digest, and payout events are public on-chain.
- **Nym does not hide transaction contents or the recipient.** Routed destinations see RPC request content and timing; on-chain data is public.
- **The Nym entry gateway can see the client IP.** It does not directly see the routed destinations. `wss:` is broad because gateway hostnames come from runtime topology; `validator.nymtech.net` is a clearnet topology bootstrap.
- **`routeDigest` is a commitment, not proof of traversal.** It is `keccak256` of the canonical client-produced transcript; it makes the report tamper-evident and binds it to the payout, but it is not a cryptographic proof that packets traversed the Nym mixnet.
- **The contract does not verify Nym routing.** It checks owner, non-zero/unused digest, recipient/amount, and balance, then transfers and emits the event.
- **Enforcement is client-side.** CSP + JS guard + live canary + tunnel checks + source-IP comparison gate signing in the browser. A modified client or browser could bypass these checks; there is no remote attestation.
- **Testnet only.** qUSD is a valueless test token. Never use mainnet keys or real funds. The local signer is memory-only and not production custody.
- **No BscScan source verification.** Both contracts have bytecode on-chain via RPC, but their source was not verified on BscScan.

## 10. Repository layout

```text
quiet-treasury/
  README.md                         # this document
  package.json / package-lock.json  # root scripts: verify:attestation, baseline:direct (viem)
  .gitignore
  docs/
    assets/
      hosted-console.png            # real hosted app idle-state screenshot (2026-12-16)
      csp-canary.gif                # demo-video clip: real live preflight evidence (00:40–00:46)
      fail-closed.gif               # demo-video clip: watermarked simulated rehearsal fixture (00:54–01:00)
  scripts/
    verify-attestation.mjs          # judge CLI: recompute digest, match on-chain PayoutExecuted
    measure-direct-baseline.mjs     # optional clearnet RPC latency baseline (not routing evidence)
  evidence/
    README.md                       # evidence index and verification notes
    bsc-testnet-deployment.json     # real deploy addresses/tx hashes (copy of contracts record)
    routing-report.md / .json       # live app report (payout #2, simulated: false)
    routing-transcript.json         # live transcript (simulated: false, digest 0x59fb…da1f)
    verify-attestation.txt          # exact verifier CLI PASS output
    direct-baseline.json            # clearnet latency baseline (not routing evidence)
    refusal-notes.txt               # on-chain eth_call revert simulations + UI/e2e coverage
    live-preflight.png              # real live preflight screenshot (local production build)
    live-payout-confirmed.png       # real live payout + attestation PASS screenshot
  app/                              # Next.js 16.5.2 + React 19.2.0 + TypeScript
    next.config.ts                  # CSP + security headers
    .env.example                    # env template (empty contract addresses)
    .env.production                 # committed public BSC testnet addresses (no secrets)
    playwright.config.ts            # Playwright config (port 3100, reuseExistingServer)
    vitest.config.ts
    src/app/{layout.tsx,page.tsx,globals.css}
    src/hooks/useQuietTreasury.ts   # preflight, signer, payout, fixtures, report state
    src/components/                 # TreasuryConsole, ReportTabs, ContractsPanel, Toasts, ThemeToggle, ...
    src/lib/
      config.ts types.ts canonical.ts guard.ts nym.ts chain.ts transcript.ts
      __tests__/canonical.test.ts   # 8 Vitest unit tests
    e2e/treasury.spec.ts            # 7 Playwright tests
  contracts/
    contracts/{MockBEP20.sol,QuietTreasuryVault.sol}
    scripts/{deploy.ts,fundVault.ts}
    test/{MockBEP20.t.ts,QuietTreasuryVault.t.ts}
    deployments/bsc-testnet.json    # written by the real deploy
    hardhat.config.ts
    .env.example                    # deployer key template (real .env is gitignored)
  demo-video/
    README.md
    quiet-treasury-demo.mp4         # 2:58.3, 1080p, H.264 Main@L4.0, AAC-LC 48 kHz
    quiet-treasury-demo-720p.mp4    # 720p compatibility copy, H.264 Main@L3.1
    quiet-treasury-demo.srt         # 63 synchronized caption cues
    quiet-treasury-thumbnail.png/.jpg
    voiceover-script.md
    storyboard.md
    on-screen-text-and-transitions.md
    production-notes.md             # source evidence table, accuracy checklist, gaps
```

Not committed: `node_modules/`, `app/.next/`, `app/.env.local`, `contracts/.env`, `contracts/artifacts/`, `contracts/cache/`, `contracts/typechain-types/`, Playwright reports/test results, `*.tsbuildinfo`.

## 11. Troubleshooting for judges

- **Tunnel setup slow or failed:** wait up to 60s; tunnel-off refusal is expected when mixnet is unreachable. Retry preflight; the demo video is the backup. The hosted app still needs outbound network access to the Nym network and BSC testnet RPC.
- **CSP canary shows Fail:** app refuses signing; check deployed CSP response headers include the exact production policy and `worker-src 'self' blob:`. Do not "fix" by adding the RPC host to `connect-src`.
- **No testnet BNB:** use https://testnet.bnbchain.org/faucet-smart. **No qUSD:** use the in-app **Faucet +1,000** button (once per 24h per address) after contracts are configured.
- **Contracts show "Awaiting deploy" / "not configured":** `NEXT_PUBLIC_TOKEN_ADDRESS` / `NEXT_PUBLIC_VAULT_ADDRESS` are unset or invalid at build time. They are set in `app/.env.production` (public testnet addresses) and can be overridden in `app/.env.local`; rebuild/restart or redeploy after changing env vars (or deploy your own via `contracts/`).
- **Live payout rejected as non-owner:** the deployed vault is `Ownable`; load the owner key via **Use owner key** (testnet-only, not distributed) or deploy your own contracts with a key you control. Judges without the owner key can use **Rehearsal mode**.
- **Public testnet RPC rate limit:** configure another HTTPS BSC testnet RPC in `NEXT_PUBLIC_RPC_URL`; keep it absent from `connect-src`.
- **Attestation verify fails:** ensure you downloaded the matching `routing-transcript.json` from the same run; canonical JSON must match the digest recomputation. A `simulated: true` transcript is intentionally rejected.
- **Reset:** clears the in-memory signer, disconnects the Nym tunnel, and returns the console to idle. Entering rehearsal mode also clears any loaded signer.
- **Do not use mainnet keys or real funds.** This is a testnet demo.

## 12. Files index

| Path | Purpose |
|---|---|
| [`README.md`](./README.md) | Project overview, verification results, evidence/claim audit, architecture, deployment details, run instructions |
| [`evidence/README.md`](./evidence/README.md) | Evidence directory index, live payout details, verification notes |
| [`evidence/bsc-testnet-deployment.json`](./evidence/bsc-testnet-deployment.json) | Real deployer/token/vault addresses, deploy/funding tx hashes, funding amount |
| [`evidence/routing-report.md`](./evidence/routing-report.md) / [`.json`](./evidence/routing-report.json) | Live app report for payout #2 (flows, IP check, bypass check, latency, attestation) |
| [`evidence/routing-transcript.json`](./evidence/routing-transcript.json) | Canonical live transcript (`simulated: false`) committed by route digest |
| [`evidence/verify-attestation.txt`](./evidence/verify-attestation.txt) | Exact output of the judge verifier CLI showing PASS |
| [`evidence/direct-baseline.json`](./evidence/direct-baseline.json) | Clearnet RPC latency baseline (explicitly not routing evidence) |
| [`evidence/refusal-notes.txt`](./evidence/refusal-notes.txt) | On-chain `eth_call` revert simulations and UI/e2e refusal coverage |
| [`evidence/live-preflight.png`](./evidence/live-preflight.png) | Real live preflight screenshot |
| [`evidence/live-payout-confirmed.png`](./evidence/live-payout-confirmed.png) | Real live payout #2 + attestation PASS screenshot |
| [`docs/assets/hosted-console.png`](./docs/assets/hosted-console.png) | Real screenshot of hosted demo idle state (2026-12-16) |
| [`docs/assets/csp-canary.gif`](./docs/assets/csp-canary.gif) | Demo-video clip of real live preflight evidence (00:40–00:46) |
| [`docs/assets/fail-closed.gif`](./docs/assets/fail-closed.gif) | Demo-video clip of watermarked simulated rehearsal refusal (00:54–01:00) |
| [`contracts/deployments/bsc-testnet.json`](./contracts/deployments/bsc-testnet.json) | Machine-readable deployment record |
| [`contracts/contracts/MockBEP20.sol`](./contracts/contracts/MockBEP20.sol) | Testnet qUSD token with faucet and ownerMint |
| [`contracts/contracts/QuietTreasuryVault.sol`](./contracts/contracts/QuietTreasuryVault.sol) | Route-attested payout vault with digest replay refusal |
| [`contracts/scripts/deploy.ts`](./contracts/scripts/deploy.ts) | Hardhat deploy script (deploys both, funds vault, writes deployment JSON) |
| [`contracts/scripts/fundVault.ts`](./contracts/scripts/fundVault.ts) | Optional vault top-up script |
| [`contracts/test/MockBEP20.t.ts`](./contracts/test/MockBEP20.t.ts) / [`QuietTreasuryVault.t.ts`](./contracts/test/QuietTreasuryVault.t.ts) | 9 Hardhat tests |
| [`scripts/verify-attestation.mjs`](./scripts/verify-attestation.mjs) | Judge CLI: recompute transcript digest and verify on-chain event/params |
| [`scripts/measure-direct-baseline.mjs`](./scripts/measure-direct-baseline.mjs) | Optional clearnet latency baseline script |
| [`app/src/lib/guard.ts`](./app/src/lib/guard.ts) | Fail-closed fetch/XHR leak guard |
| [`app/src/lib/nym.ts`](./app/src/lib/nym.ts) | Nym tunnel, mixFetch helpers, CSP canary, echo IP checks |
| [`app/src/lib/canonical.ts`](./app/src/lib/canonical.ts) | Canonical JSON, digest, IP redaction/hashing helpers |
| [`app/src/lib/chain.ts`](./app/src/lib/chain.ts) | mixFetch-backed viem clients and event parsing |
| [`app/src/lib/transcript.ts`](./app/src/lib/transcript.ts) | Transcript and report builders |
| [`app/src/hooks/useQuietTreasury.ts`](./app/src/hooks/useQuietTreasury.ts) | Preflight, signer, payout, fixtures, report state |
| [`app/src/components/TreasuryConsole.tsx`](./app/src/components/TreasuryConsole.tsx) | Main console UI |
| [`app/e2e/treasury.spec.ts`](./app/e2e/treasury.spec.ts) | 7 Playwright browser tests |
| [`app/src/lib/__tests__/canonical.test.ts`](./app/src/lib/__tests__/canonical.test.ts) | 8 Vitest unit tests |
| [`app/next.config.ts`](./app/next.config.ts) | CSP and security response headers |
| [`demo-video/README.md`](./demo-video/README.md) | Demo video package index and public links |
| [`demo-video/quiet-treasury-demo.mp4`](./demo-video/quiet-treasury-demo.mp4) | 1080p demo video (2:58.3) |
| [`demo-video/quiet-treasury-demo-720p.mp4`](./demo-video/quiet-treasury-demo-720p.mp4) | 720p compatibility copy |
| [`demo-video/quiet-treasury-demo.srt`](./demo-video/quiet-treasury-demo.srt) | Caption sidecar (63 cues) |
| [`demo-video/quiet-treasury-thumbnail.jpg`](./demo-video/quiet-treasury-thumbnail.jpg) / [`.png`](./demo-video/quiet-treasury-thumbnail.png) | Video thumbnail |
| [`demo-video/voiceover-script.md`](./demo-video/voiceover-script.md) | Narration script with scene timings |
| [`demo-video/storyboard.md`](./demo-video/storyboard.md) | Timestamped storyboard and evidence-status map |
| [`demo-video/on-screen-text-and-transitions.md`](./demo-video/on-screen-text-and-transitions.md) | Visual system, on-screen text, transitions, accuracy notes |
| [`demo-video/production-notes.md`](./demo-video/production-notes.md) | Source evidence table, accuracy checklist, build notes, known gaps |
