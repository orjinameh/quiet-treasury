# Quiet Treasury — Build Plan

**Track:** Nym — Network Privacy for Wallets, Apps and Agents ($10,000)  
**Platform:** BNB Smart Chain testnet (chain ID 97)  
**Product:** Browser console for a DAO treasury signer to prepare, simulate, sign, and broadcast a BEP-20 payout with all application traffic routed through the Nym mixnet, direct paths blocked before transmission, and the signed payout bound to a verifiable route digest.

### Implementation status (2026-12-16)

- **Built:** Next.js 16 / React 19 / TypeScript console in `app/` (CSP headers, live canary, fetch/XHR guard, Nym tunnel + mixFetch via viem transport, source-IP echo comparison, ephemeral local signer plus memory-only owner-key import, prepare/simulate/estimate/sign/broadcast flow, pending-hash handling, refusal fixtures, report/transcript downloads, attestation verify, rehearsal mode clearly watermarked); Hardhat contracts `MockBEP20` + `QuietTreasuryVault`; `scripts/verify-attestation.mjs`; `scripts/measure-direct-baseline.mjs`.
- **Verified:** app `tsc`, Vitest (8), Playwright (6), Next build; Hardhat tests (9 passing); verifier PASS on a local Hardhat payout and FAIL on tampered/simulated transcripts; contracts deployed to BSC testnet (token `0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71`, vault `0x7aeD68B9E53b5106eF864De7471947BA6F915De5`, owner `0x85DfF0bA9f235a9672fB25efe61FBC3323E8815b`, vault funded 100,000 qUSD); **real live payout #2** confirmed on BSC testnet (`0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289`, block `148834113`, payoutId `2`) signed locally and broadcast through `mixFetch`, with CSP canary blocked, tunnel ready in 3,227 ms, mixnet/direct IPs differing, zero leaks, and verifier CLI PASS (`evidence/`). On-chain `eth_call` simulations confirm reused and zero digests revert.
- **Not yet done:** BscScan source verification (no explorer API key), hosted demo URL, demo video, public repo push/X post. Browser e2e payout tests use rehearsal mode; live payout requires the vault owner testnet key (imported memory-only) or deploying your own contracts.
- Where implementation intentionally differs from earlier planning notes below, the notes have been updated (Next.js instead of Vite; memory-only signer instead of WebCrypto-encrypted; echo origin allowed in CSP for the documented baseline; Ownable error name).

---

## 1. Goal and success definition

### 1.1 User and task

**User:** DAO treasurer or treasury signer.  
**Task:** Send a BEP-20 payout on BNB Smart Chain testnet from a treasury account to a recipient.  
**Output:** A confirmed transaction hash plus a downloadable routing report proving how traffic left the browser.

### 1.2 Why privacy matters

A normal treasury payout console leaks `(signer IP, treasury address, token, amount, recipient, timing)` to the BNB RPC provider, explorer/API provider, and any analytics or wallet-extension RPC path. Routing app traffic through the Nym mixnet changes the source IP seen by those endpoints to an IPR exit IP, while leaving the signer's own IP off the destination's logs.

### 1.3 Definition of done

The build is done when:

1. A user can connect to BSC testnet in a browser, enter a recipient and amount, go through preflight checks, sign locally, and broadcast a BEP-20 transfer through the mixnet.
2. A confirmed transaction hash is shown and can be independently checked on BSC testnet.
3. The app refuses to sign or broadcast if:
   - the mixnet tunnel is unavailable, or
   - the mixnet-vs-direct source IP check fails/matches, or
   - a direct request to a routed host is attempted (blocked by CSP and the fail-closed leak guard).
4. A routing report is generated containing all four Nym required sections:
   - outbound flows table (mixnet/clearnet with reasons),
   - source-IP comparison,
   - bypass check result with mechanism and limits, including proof that CSP blocked a direct request,
   - latency medians for at least three real BNB Chain flows plus tunnel setup time, and
   - no real client IP addresses in the published version.
5. Repository has README, reproducible local run instructions, BSC testnet contract addresses, deployed app URL, demo video (≤3 min), and a short write-up.
6. Test suite covers the pass path and every refusal path.
7. The successful payout emits `PayoutExecuted(..., routeDigest)` on `QuietTreasuryVault`, and `scripts/verify-attestation.mjs` recomputes the digest from the published `routing-transcript.json` and matches it to the on-chain event.

### 1.4 Novelty (what is new vs Nym docs and existing projects)

Nym's docs already prescribe the browser CSP recipe and routing report, and `lumuti118/bnb-nym-stealth-rpc` already does read-only mixnet BNB RPC queries with a leak check. To avoid being a reskin, Quiet Treasury makes four additions the plan must implement and the README/report must show:

1. **Route-attested payout contract:** `QuietTreasuryVault.executePayout(token, recipient, amount, routeDigest)` rejects zero or reused digests, transfers the BEP-20, and emits `PayoutExecuted(..., routeDigest)`. The digest is `keccak256` of a canonical routing transcript containing check results, flow list, redacted IP hashes, CSP-canary proof, and payout parameters. Judges can recompute it from the downloaded transcript and compare against the on-chain event.
2. **Live pre-send privacy canary:** every session attempts one direct `fetch()` to the routed RPC host and requires a CSP violation before signing is enabled. The canary boolean is inside the digest, so a run with a broken CSP cannot produce an attesting payout.
3. **Refuse-before-signature enforcement:** tunnel readiness + source-IP inequality + zero leak events + canary pass gate signing; a failure yields no signature and no raw tx. The vault independently rejects replay/zero digests.
4. **State-changing treasury workflow on BNB Chain:** confirmed payout tx hash + routing report + on-chain attestation event, not a read-only query CLI or generic LLM router.

Honest limitation to state everywhere: the route digest is a client-signed commitment to the transcript, not a cryptographic proof of mixnet traversal. Network-path evidence remains CSP + guard + source-IP check + report; the digest makes it tamper-evident and links it to the payout transaction.

---

## 2. Scope

### In scope

- Single-page browser app (static build served with strict CSP headers/meta).
- Local key signing in the browser using an encrypted in-memory/session wallet for the demo (no wallet extension, because extension RPC traffic is outside the app's routing control).
- BNB Smart Chain testnet chain ID 97 (design keeps chain 56 configurable for mainnet readiness).
- A minimal deployed `MockBEP20` (`qUSD`) token on BSC testnet used as the payout asset and a deployed `QuietTreasuryVault` that holds demo treasury tokens and emits the route-attested payout event.
- Route transcript canonicalization, digest computation, attestation verification script, and live CSP canary fixture.
- JSON-RPC calls over `mixFetch`:
  - `eth_chainId`
  - `eth_blockNumber`
  - `eth_getBalance` / BEP-20 `eth_call` balanceOf
  - `eth_call` transfer simulation
  - `eth_estimateGas` / fee data
  - `eth_getTransactionCount` (nonce)
  - `eth_sendRawTransaction`
  - `eth_getTransactionReceipt`
- Echo service calls over mixnet and direct baseline for source-IP proof.
- Routing report UI + downloadable JSON/Markdown.
- Optional: explorer API check routed through mixnet and listed in outbound flows.

### Out of scope

- Mainnet funds, production custody, multisig hardware wallets.
- MEV-sensitive swaps, grid trading, bulk uploads, onchain address privacy (excluded or out of Nym track scope).
- Cross-chain bridging, fiat on-ramp, analytics, third-party iframes, wallet-connect modals, external fonts/scripts.
- Backend relayer or server-side transaction submission.
- Claiming that mixnet hides transaction content or onchain linkability; report states what destinations still see.

---

## 3. Architecture

### 3.1 Stack

| Layer | Choice | Reason |
|---|---|---|
| UI | Next.js 16 App Router + React 19 + TypeScript | Response-header CSP from `next.config.ts`, reusable components, fast iteration |
| BNB client | viem (`bscTestnet` chain, `bsc` configurable) | Typed BNB chain primitives, BEP-20 ABI encoding, local signing, EIP-1559 tx |
| Mixnet transport | `@nymproject/mix-fetch` 3.1.2 (uses `@nymproject/mix-tunnel`) | Official Nym browser path, shared tunnel worker, dynamic import |
| Contracts | Solidity 0.8.24: `MockBEP20` + `QuietTreasuryVault` via Hardhat + OpenZeppelin 5 | Faucetable test token; vault enforces owner, digest uniqueness, and emits `PayoutExecuted` |
| Tests | Vitest + Playwright (browser e2e) | Unit tests for canonical/digest/report; browser tests for rehearsal flow, CSP canary, guard, fixtures, mobile |
| Hosting | Node/Next host or any host that preserves `next.config.ts` CSP headers | CSP must be a real response header; verify production policy after deploy |
| Explorer (optional) | BscScan testnet API via mixFetch | Extra routed API flow if stable/available; not core dependency |

### 3.2 Browser security boundary

The browser is the enforcement point for **pre-send blocking**:

- Install the CSP as an HTTP `Content-Security-Policy` response header (`app/next.config.ts`) before any app script runs. (Next.js hydration uses inline bootstrap scripts; no `<meta>` fallback is used.)
- CSP as implemented (production):

```text
default-src 'self';
script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
font-src 'self';
connect-src 'self' wss: https://validator.nymtech.net <echo origin>;
worker-src 'self' blob:;
frame-src 'none';
object-src 'none';
base-uri 'none';
form-action 'self';
```

Dev mode additionally adds `'unsafe-eval'` and `ws:` for Next.js HMR only.

Rules and rationale:

- BNB RPC host and explorer/API host are **deliberately absent** from `connect-src` so the browser blocks direct calls to them.
- The configured echo origin (`NEXT_PUBLIC_ECHO_URL`, default `https://api.ipify.org`) is allowed in `connect-src` only so the documented direct echo baseline can run. The fail-closed JS guard allows that origin only while `baselineAllowed` is true (single baseline request) and blocks every other cross-origin direct `fetch`/XHR request.
- `wss:` must stay broad because entry gateway hostnames come from runtime topology (document this as a stated limitation in the routing report).
- `https://validator.nymtech.net` is required for the initial nym-api topology bootstrap; without it tunnel setup fails silently with a gateway selection error.
- `worker-src 'self' blob:` is required because `mix-tunnel` starts its worker from an object URL; `'wasm-unsafe-eval'` is required for the Nym WASM module.
- No external scripts, fonts, images, analytics, iframes, or third-party embeds.
- Server-side headers cannot be shadowed by a narrower header; verify production response headers after deployment (no dev `'unsafe-eval'` / `ws:`).
- **Live canary:** before enabling signing, app performs a plain direct `fetch()` to `NEXT_PUBLIC_RPC_URL` using the saved raw fetch (bypassing the JS guard so CSP is what blocks it), listens for `securitypolicyviolation` on `connect-src`, and only passes if **both** the request was rejected and a violation was observed. If the canary fetch succeeds or no violation is observed, policy enters `BLOCKED`. Canary result boolean goes into the route transcript/digest.

### 3.3 Leak guard and policy

`src/nym/guard.ts`:

- Wrap `window.fetch` and `XMLHttpRequest.prototype.open` at startup, before any app module makes a request.
- Maintain `ROUTED_HOSTS` set from config (BNB RPC host, explorer API host, echo host if considered app-routed).
- In fail-closed mode, a direct request to any routed host throws and records a leak event `{ host, url, api, timestamp }`.
- Log guard installation and active policy at startup unconditionally (not gated behind a "privacy mode" flag, so "off" and "not installed" cannot look identical in logs).
- Known gaps to state in the report:
  - `navigator.sendBeacon`, `EventSource`, `WebSocket`, `<img>`, `<script>` are not caught by the JS wrapper; CSP directives cover them where configured.
  - Cross-origin iframes are outside the page's control; the app loads none.
- `src/nym/policy.ts`:
  - State machine: `UNINITIALIZED → CANARY → TUNNEL_SETUP → IP_CHECK → READY → BLOCKED`.
  - Signing/broadcast enabled only in `READY` with `canaryBlocked === true` and `leakEvents === 0`.
  - Any canary failure, leak event, tunnel failure, timeout during preflight, malformed echo response, or `mixnetIp === directIp` transitions to `BLOCKED` and disables all signing actions.

### 3.4 Mixnet transport

`src/nym/tunnel.ts`:

- Memoize a single `setupMixTunnel()` promise so concurrent callers share one tunnel bring-up; one-shot per page.
- Clear the memoized promise only after a failed setup chunk load so the UI can show a retry action.
- Expose `getTunnelState()` for diagnostics.
- Keep WASM out of the initial bundle via dynamic import.
- Log setup duration and tunnel state transitions.

`src/nym/transport.ts`:

- `rpcCall(method, params)`:
  - POST JSON-RPC to configured HTTPS BSC testnet RPC URL via `mixFetch` only.
  - Set explicit timeout above mixnet cold-start latency (e.g., 60s for first request, lower after warm-up).
  - Record every call in the flow recorder: method, host, route (`mixnet`/`clearnet`), start/end ms, status.
  - Never fall back to `fetch`; errors are returned to policy and block signing when relevant.
- viem custom transport adapter that calls `rpcCall` instead of viem's default HTTP transport, so no hidden fetch occurs.
- Warm-up request (`eth_chainId` or `eth_blockNumber`) after tunnel ready and before the user starts the flow, per Nym cold-start guidance.
- Bounded concurrency (e.g., 2–3 parallel calls max) and avoid serial long chains inside one button action; cache static values (`chainId`, token decimals, gas price refresh) where safe.
- Note: mixFetch timeout aborts our wait, not the underlying tunnel request; avoid blind retries on `eth_sendRawTransaction`. Sign once, compute the tx hash locally, and poll receipt if needed.

### 3.5 Source-IP and latency proof

`src/routing/sourceIp.ts`:

- `sourceIp(mixFetch)` against one echo service; validate response matches IPv4/IPv6 regex.
- `sourceIp(window.fetch)` direct baseline in a documented `baseline` phase, after app flows where practical to avoid keep-alive reuse issues.
- Keep fallback list of echo services (e.g., ipify, icanhazip, checkip) and use the same service for both paths.
- `differ = mixnetIp !== directIp`; redact direct and mixnet IPs in published report to documentation ranges (e.g., `203.0.113.x`, `198.51.100.x`) or mask last octets.

`src/routing/flowRecorder.ts`:

- Track `{ id, label, method, host, route, phase, durationMs, timestamp }` for every outbound request.
- Phase tagging: `setup`, `warmup`, `app`, `baseline`.
- Latency measurement: `performance.now()` around each flow; run median of at least 3 samples for:
  1. `eth_blockNumber` (mixnet vs direct),
  2. BEP-20 `balanceOf` `eth_call` (mixnet vs direct),
  3. `eth_estimateGas` or `eth_getCode` (mixnet vs direct),
  4. optional `eth_sendRawTransaction` broadcast timing (one-shot, report separately not averaged over repeated sends).
- Report tunnel setup time separately.
- Never publish raw client IP, private key, or unnecessary personal data; report includes a warning that wallet addresses can link to on-chain activity, so demo addresses are testnet-only.

### 3.6 Local wallet and payout flow

`src/wallet/localSigner.ts`:

- Demo-only local signer as implemented: UI generates an ephemeral testnet key with viem (`generatePrivateKey` / `privateKeyToAccount`); key is held unencrypted in JS memory only, cleared on refresh/Reset, never persisted to `localStorage`/`sessionStorage`, never logged. A passphrase-encrypted WebCrypto signer was considered but not implemented; do not describe the demo signer as encrypted or production-safe.
- viem `privateKeyToAccount` signs locally; no network calls from the signer.
- UI clearly labels this as demo-only and explains why no wallet extension is used for the routing demo (extension background RPC is outside app control).

`src/tx/payoutFlow.ts`:

1. **Preflight gate:** canary passed (CSP blocked plain fetch); tunnel state READY; IP check passed in this session; zero leak events; required config present (`chainId 97`, RPC URL, vault address, token address, decimals).
2. **Read state via mixnet:** chain ID check equals 97, token `balanceOf(vault)`, token decimals, vault `usedRouteDigests` for candidate digest later, nonce, fee data.
3. **Simulate via mixnet:** encode `QuietTreasuryVault.executePayout(token, recipient, amount, routeDigest)`; `eth_call` from treasurer; surface revert reason before signing. Route digest is built from the transcript *before* signing (with `nonce` and current transcript fields; see §3.9).
4. **Estimate gas via mixnet:** `eth_estimateGas`; apply safety buffer.
5. **Policy validation before signing:** amount > 0, vault token balance sufficient, recipient valid and not zero, routeDigest non-zero and not already used, simulation succeeded, no leak event, tunnel still READY, canary still passed; if any fail, refuse and show exact reason.
6. **Sign locally:** build EIP-1559 transaction for chain 97 calling the vault; sign with local account; compute hash. Digest is already fixed in the transaction calldata, so the transcript must not be mutated after this point (write transcript JSON atomically with its digest before broadcast).
7. **Broadcast:** single `eth_sendRawTransaction` via mixnet; record flow; if transport fails, show pending/unknown state and let user check transaction by hash rather than auto-resigning with a new nonce.
8. **Confirm:** poll `eth_getTransactionReceipt` via mixnet with bounded interval/backoff; parse `PayoutExecuted` event and assert its `routeDigest` equals the transcript digest; display tx hash, block, status, recipient, amount, routing report download; record latency samples.
9. **Refusal path:** if gate is blocked at any point before signing, no signature exists and no raw tx is produced; UI displays `BLOCKED_DUE_TO_ROUTING` plus failing check/host; optionally writes local `refusal.json` (never broadcast).

### 3.7 Route transcript, digest, and verification

- Implemented in `app/src/lib/transcript.ts` + `canonical.ts`: canonical JSON (sorted keys, UTF-8, no extra whitespace) with version, runNonce, timestampUtc, chainId, vault, token, recipient, amount as decimal string, nonce, `simulated`, checks (`cspCanaryBlocked`, `tunnelReady`, `ipsDiffer`, `mixnetIpHash`, `directIpHash`, `leakEvents`), and flows (`host`, `method`, `phase`, `route`, `status`). Blocked flows/phases are excluded from `transcript.flows` (the canary outcome is committed in `checks`). Raw IPs never enter the transcript; hashes are `sha256(ip + ':' + runNonce)`.
- `routeDigest = keccak256(toBytes(canonicalJson(transcript)))` via viem.
- App freezes the transcript before signing; `routing-transcript.json`, `routing-report.json` and `.md` are downloadable from the report panel (after prepare and/or broadcast). Flows recorded after digest computation (simulate/estimate/broadcast) appear in the report flow table but are not added to the signed transcript. Rehearsal transcripts carry `simulated: true` and are rejected by the verifier.
- `scripts/verify-attestation.mjs` takes `--tx`, `--transcript`, `--rpc`; rejects `simulated: true`; recomputes digest; fetches tx receipt over configured RPC; decodes `PayoutExecuted` from the transcript's vault; asserts tx status success, event digest matches, and compares token/recipient/amount to transcript. Works as a judge CLI independent of the app (tested against a local Hardhat node and against the real BSC testnet payout #2 in `evidence/verify-attestation.txt`).

### 3.8 Smart contracts, addresses, and deployment

#### Verified public BSC testnet contracts (checked by RPC `eth_getCode`/`eth_call` on 2026-12-16)

| Contract | Address | Verified detail |
|---|---|---|
| WBNB (testnet) | `0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd` | code present; `symbol()` = `WBNB`; `decimals()` = `18` |
| BUSD (testnet) | `0xed24fc36d5ee211ea25a80239fb8c4cfd80f12ee` | code present; `symbol()` = `BUSD`; `decimals()` = `18` |
| PancakeSwap V2 Router (testnet) | `0xD99D1c33F9fC3444f8101754aBC46c52416550D1` | code present |
| PancakeSwap V2 Factory (testnet) | `0x6725F303b657a9451d8BA641348b6761A6CC7a17` | code present |
| Multicall3 (canonical) | `0xca11bde05977b3631167028862be2a173976ca11` | code present |

Network config: chain ID `97` (`0x61`), RPC `https://data-seed-prebsc-1-s1.bnbchain.org:8545`, explorer `https://testnet.bscscan.com`, faucet `https://testnet.bnbchain.org/faucet-smart`.

#### Project contracts (deployed 2026-12-16)

| Contract | Testnet address | Env var | Deployment record |
|---|---|---|---|
| `MockBEP20` (`qUSD`, 18 decimals) | `0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71` | `NEXT_PUBLIC_TOKEN_ADDRESS` | deploy tx `0x58af711946d5cbf3e397adc4c6c342feb416fd4fe096a283c79df2db44e67182` (block `148832374`); bytecode present via RPC; source verification not performed |
| `QuietTreasuryVault` (owner = treasurer) | `0x7aeD68B9E53b5106eF864De7471947BA6F915De5` | `NEXT_PUBLIC_VAULT_ADDRESS` | deploy tx `0xce6edefb0233f3f9a407b30518988d9a12e288356f70492fb73002a0d9c8a240`; owner `0x85DfF0bA9f235a9672fB25efe61FBC3323E8815b`; funding tx `0xdbf1c9b1f64a406265af5c84b6780bdf0cc6458e89371362cd8eea030ab6f2a3` (100,000 qUSD); bytecode present via RPC; source verification not performed |

`contracts/scripts/deploy.ts` writes `contracts/deployments/bsc-testnet.json`; README §5.2 and `app/.env.local` are updated with these addresses.

#### `contracts/MockBEP20.sol`

- OpenZeppelin ERC20/BEP-20, name "Quiet Test USD", symbol `qUSD`, 18 decimals, testnet-only.
- `FAUCET_AMOUNT = 1_000e18`; `faucet()` mints once per address per 24h (`lastFaucetAt`); `ownerMint(address to, uint256 amount)` owner-only for funding the vault in the demo.
- Events from ERC20 (`Transfer`, `Approval`); no custom tax, no proxy, no upgradeability.

#### `contracts/QuietTreasuryVault.sol`

- Ownable; owner is the demo treasurer signer.
- State: `mapping(bytes32 => bool) public usedRouteDigests; uint256 public payoutCount;`.
- `executePayout(address token, address recipient, uint256 amount, bytes32 routeDigest) external returns (uint256 payoutId)`:
  - require caller is owner (OpenZeppelin `Ownable`, reverts `OwnableUnauthorizedAccount(address)`); revert custom errors (`ZeroRouteDigest`, `RouteDigestAlreadyUsed(bytes32)`, `ZeroRecipient`, `ZeroAmount`, `InsufficientTokenBalance(address,uint256,uint256)`).
  - mark `usedRouteDigests[routeDigest] = true` before transfer (checks-effects-interactions); safeTransfer token to recipient; increment `payoutCount`; emit `PayoutExecuted(payoutId, token, recipient, amount, routeDigest)`.
- Also `ownerWithdraw(address token, address to, uint256 amount)` for testnet cleanup (owner-only, not part of demo happy path).
- Tests must prove: zero digest reverts, reused digest reverts with no state change, non-owner reverts, zero recipient/amount revert, insufficient balance reverts, successful payout transfers tokens and emits event with exact digest, and `usedRouteDigests` flips to true.

#### Deployment and verification commands

```bash
cd contracts
cp .env.example .env   # DEPLOYER_PRIVATE_KEY (testnet-only), BSC_TESTNET_RPC_URL
npm install && npm test
npm run deploy:testnet # deploys MockBEP20(owner), QuietTreasuryVault(owner=deployer), mints 100,000 qUSD to vault
npx hardhat verify --network bscTestnet <MockBEP20> <owner>
npx hardhat verify --network bscTestnet <Vault> <owner>
TOKEN_ADDRESS=<MockBEP20> VAULT_ADDRESS=<Vault> FUND_AMOUNT=100000 npm run fund:vault
```

Acceptance: both addresses code-present on BSC testnet, source verified if explorer supports it, `deployments/bsc-testnet.json` committed with deploy tx hashes, README §5.2 and `app/.env.local` updated, and a judge can call `eth_call balanceOf(vault)` through the app.

### 3.9 UI screens

1. **Setup / status header:** canary status, tunnel state, chain, vault/token addresses (linked to BscScan), account, leak count, CSP/guard status, locked/blocked state.
2. **Unlock test signer:** generate/import testnet key, set passphrase, lock button; faucet buttons for qUSD (`MockBEP20.faucet()` via mixnet) and link to tBNB faucet.
3. **Payout form:** token address (prefilled qUSD), vault address, recipient, amount, vault balance display, simulate → estimate → sign & broadcast; shows digest preview and reused-digest precheck.
4. **Refusal panel:** clear reason, failing check, blocked host (for CSP/guard), retry only after recheck; refusal fixtures for direct leak, tunnel-off (`?demo=tunnel-off`), IP match (`?demo=ip-match`).
5. **Routing report view:** outbound flows, source-IP result (redacted), bypass check result + live canary proof + limits, latency table, setup time, route digest; download Markdown + JSON + `routing-transcript.json`; **Verify attestation** button and copyable CLI command.
6. **Self-test / demo fixtures:** visible buttons labeled as demo fixtures only.
7. **Footer:** explicit list of what stays visible at destination (request timing, request content, tx data onchain, gateway sees IP but not destinations; addresses/timing public onchain) and honest attestation limit.

---

## 4. Repository layout

```text
quiet-treasury/
  README.md
  BUILD_PLAN.md                # this file
  RESEARCH.md
  package.json                 # root scripts: verify:attestation, baseline:direct
  docs/
    ROUTING_REPORT_TEMPLATE.md
    SUBMISSION_CHECKLIST.md
  app/                         # Next.js 16 App Router + React 19 + TypeScript
    package.json
    next.config.ts             # CSP + security response headers
    playwright.config.ts
    vitest.config.ts
    .env.example / .env.local
    src/
      app/{layout.tsx,page.tsx,globals.css}
      hooks/useQuietTreasury.ts # preflight, signer, payout, fixtures, report state
      components/               # TreasuryConsole, ReportTabs, ContractsPanel, ThemeToggle, Toasts, etc.
      lib/
        config.ts               # chain id, RPC, token, explorer, echo URLs
        types.ts
        canonical.ts            # canonical JSON, keccak256 digest, salted IP hash, redaction
        guard.ts                # fetch/XHR leak guard, fail-closed + baseline phase
        nym.ts                  # dynamic Nym import, setupMixTunnel, canary, echo helpers
        chain.ts                # ABIs, viem mixnet transport, recorded flows, event parsing
        transcript.ts           # transcript + Markdown/JSON report builder
        __tests__/canonical.test.ts
    e2e/treasury.spec.ts        # Playwright: rehearsal payout, CSP canary fixture, guard, deep links, mobile
  contracts/
    contracts/{MockBEP20.sol,QuietTreasuryVault.sol}
    scripts/{deploy.ts,fundVault.ts}
    test/{MockBEP20.t.ts,QuietTreasuryVault.t.ts}
    deployments/                # bsc-testnet.json written after real deploy
    hardhat.config.ts
  scripts/
    verify-attestation.mjs     # judge CLI: recompute digest, match on-chain event
    measure-direct-baseline.mjs # clearnet RPC latency baseline (not routing evidence)
  evidence/
    README.md                  # capture checklist; real outputs only
```

---

## 5. Milestones and acceptance criteria

### Milestone 0 — Repo and config (0.5 day)

- Create app and contract workspaces.
- Configure env/config for BSC testnet chain ID 97, HTTPS RPC, token address, echo service list.
- Add strict CSP headers/meta to static host/local preview.
- **Acceptance:** app loads with CSP, missing `connect-src` host blocks direct RPC fetch in browser console; no external network requests on page load except nym-api/gateway after tunnel start.

### Milestone 1 — Contracts on BSC testnet (1 day) — done except explorer verification

### Milestone 1 — Contracts on BSC testnet (1 day) — done except explorer verification

- Write and test `MockBEP20` and `QuietTreasuryVault` (digest enforcement, events, replay refusal, owner checks, token transfer).
- Deploy both to BSC testnet, fund vault with qUSD via `ownerMint`, write `contracts/deployments/bsc-testnet.json`. Explorer verification was not performed (no BSCScan API key available).
- Update README §5.2 and `app/.env.local` with real addresses and tx links (all `TO DEPLOY` placeholders removed).
- **Acceptance met:** both addresses code-present via `eth_getCode`; contract tests pass; deployed address/tx hash in README/evidence; on-chain `eth_call` simulations confirm `executePayout` reverts on reused and zero digests.

### Milestone 2 — Mixnet transport, leak guard, tunnel, source-IP proof (1–2 days)

- Implement memoized tunnel setup, mixnet JSON-RPC transport, viem custom transport.
- Implement guard + policy state machine + startup logging + live CSP canary.
- Implement source-IP comparison and echo validation.
- Implement flow recorder with phases and latency.
- **Acceptance:** `eth_blockNumber` and `eth_call balanceOf` succeed through mixnet; canary shows CSP-blocked direct fetch; source-IP check passes; direct `fetch` to RPC throws in app; unit tests for guard/policy/canary pass.

### Milestone 3 — Routing report and attestation verifier (1 day)

- Build Markdown/JSON report generator with all four sections, redaction, CSP-canary evidence field, limitations list, route digest section.
- Implement `transcript.ts` (canonical JSON + keccak256 digest) and `scripts/verify-attestation.mjs` (recompute digest, decode `PayoutExecuted` from tx receipt, compare).
- **Acceptance:** report matches Nym checklist; no real IP or private key appears in output; test asserts redaction; verifier passes against a local mock receipt and fails on tampered transcript/digest.

### Milestone 4 — Local signer and route-attested payout flow (1–2 days)

- Implement memory-only ephemeral local signer and payout flow state machine calling `QuietTreasuryVault.executePayout`.
- Add live CSP canary, simulate/estimate/refuse gate, digest reuse precheck, transcript freeze before signing, pending hash recording before receipt polling.
- **Acceptance:** BSC testnet route-attested payout broadcasts and confirms via mixnet; on-chain event `routeDigest` matches downloaded transcript digest; verifier CLI returns PASS; second test with reused digest/insufficient balance/revert refuses before signing.
- **Status:** complete. Live BSC testnet payout #2 confirmed with matching on-chain routeDigest and verifier PASS; evidence in `evidence/`. Payout #1 also confirmed on-chain.

### Milestone 5 — UI and refusal demos (1 day)

- Polish payout form, status header with contract links, refusal panel, report view with verify button, faucet buttons, demo fixtures.
- Add deliberate leak attempt that CSP blocks and logs proof for report; add `?demo=tunnel-off`, `?demo=ip-match` fixtures.
- **Acceptance:** judge can run successful payout, attestation verification, and every refusal flow from the README without reading code.

### Milestone 6 — Tests and evidence (1 day)

- Unit tests, Playwright e2e (mock/local where live mixnet unreliable; live smoke tests opt-in), contract tests, verifier tests, evidence captures.
- Capture redacted routing report, transcript, tx hash, verified contract addresses, screenshots, console CSP violation proof, on-chain `PayoutExecuted` log.
- **Acceptance:** `npm test`, contract tests, e2e, verifier pass; live smoke documented in `evidence/`.

### Milestone 7 — Docs, video, submission (1 day)

- Finalize README judge playbook: real contract addresses/tx links, deployed app URL, local run, env vars, demo steps, refusal fixtures, attestation verification command, privacy limits, troubleshooting.
- Record 3-minute demo video showing: canary blocked, payout end-to-end, on-chain digest event + verifier PASS, refused payout, routing report.
- Write X thread/article if required by submission; submit links.
- **Acceptance:** no `TO DEPLOY` placeholders; submission meets all Nym brief requirements and checklist.

---

## 6. Test plan

### Unit tests

- Leak guard blocks direct `fetch` and `XHR` to routed hosts in fail-closed mode and records leak event.
- Policy state machine: signing disabled unless canary passed + tunnel READY + IP differ + zero leaks; transitions to BLOCKED on any failure; no path bypasses gate.
- Canary failure (fetch success or no CSP violation event) blocks signing.
- Echo response validation rejects non-IP/error bodies; equal IPs fail closed.
- Flow recorder computes medians correctly, tracks phases, redacts IPs.
- Transcript canonicalization deterministic (key order/whitespace independent of construction order); digest matches fixed test vector generated from known transcript fixture; raw IP never appears in transcript/report.
- BEP-20/vault calldata encoding, address/amount validation, digest reuse precheck.
- Report generator includes all required sections and excludes raw IP/private key.
- Local signer is ephemeral and memory-only; no persistence/logging of private key (no passphrase encryption implemented; not claimed).
- Verifier CLI: PASS on matching transcript+receipt; FAIL on tampered transcript, wrong digest, wrong event, non-vault tx. **Locally verified against a Hardhat node** for PASS/tampered/simulated cases.

### Contract tests

- `MockBEP20`: faucet mints fixed amount, cooldown blocks second call, ownerMint owner-only, decimals/balanceOf/zero address.
- `QuietTreasuryVault`: successful payout transfers tokens and emits `PayoutExecuted` with exact digest and payoutId; zero digest reverts `ZeroRouteDigest`; reused digest reverts `RouteDigestAlreadyUsed` with no transfer/state change; non-owner reverts `OwnableUnauthorizedAccount`; zero recipient/amount revert; insufficient balance reverts; `usedRouteDigests` flips true; `ownerWithdraw` owner-only. **Implemented in `contracts/test/` and passing (9 tests).**

### Browser e2e tests

- **Pass path:** mocked/live mixnet transport + echo: canary blocked → unlock test signer → read vault balance → simulate → estimate → sign → broadcast → receipt + `PayoutExecuted` digest match; tx hash shown; report/transcript generated with PASS checks; verifier PASS.
- **Tunnel-off refusal:** make tunnel setup reject; policy enters BLOCKED; sign/broadcast controls disabled; attempting flow produces no raw tx/signature and displays error.
- **CSP refusal:** in page context call `fetch(rpcUrl)` outside mixnet wrapper; verify browser blocks request (CSP violation event / rejected promise), leak event not transmitted, flow blocked; capture console proof for evidence.
- **Leak-guard refusal:** call wrapped `fetch` directly and assert throw + leak event.
- **IP-match refusal:** stub echo to return same IP for both paths; policy blocks before signing.
- **Canary failure:** simulate missing/weak CSP; canary does not observe block; policy blocks signing.
- **Reused digest refusal:** pre-set `usedRouteDigests[digest]`; app refuses before signing; direct contract call reverts.
- **Stale tunnel / unknown broadcast failure:** mock `eth_sendRawTransaction` timeout after signing; app shows unknown-status with tx hash and does not automatically re-sign.

### Live smoke tests (manual/opt-in)

- Real Nym mixnet connectivity to BSC testnet HTTPS RPC on 443.
- Real source-IP differ, real latency medians, real BEP-20 tx confirmation.
- Record outputs in `evidence/` with redaction review.

---

## 7. Routing report content (must-have)

The report generated/downloaded by the app must include:

1. **Outbound flows**
   - Every destination: BSC testnet RPC host, explorer API host (if used), echo host(s) = mixnet.
   - Clearnet exceptions only:
     - `https://validator.nymtech.net` — topology/exit discovery required before tunnel exists.
     - Entry gateway WebSocket `wss://…` — carries mixnet packets; gateway sees client IP, not destinations.
     - Direct baseline echo check (documented `baseline` phase only).
   - Every library request accounted for; no third-party scripts/fonts/analytics/iframes.
2. **Source IP**
   - Echo service name, mixnet IP vs direct baseline, PASS/FAIL, redacted values.
3. **Bypass check**
   - Mechanism: fail-closed JS leak guard + CSP `connect-src` enforcement + live canary.
   - Result: PASS/FAIL + blocked direct request proof (CSP violation log/screenshot) + canary boolean.
   - Limits stated: `wss:` broad for gateway topology, no cross-origin iframes loaded, JS guard gaps covered by CSP directives, hardware wallet extension network paths avoided by local demo signer.
4. **Latency**
   - Tunnel setup time separately.
   - Mixnet vs direct medians for at least three real flows (`eth_blockNumber`, BEP-20 `balanceOf`, `eth_estimateGas`/`eth_getCode`), plus optional broadcast timing.
5. **Route attestation**
   - Vault address, token, recipient, amount, nonce, canonical transcript digest.
   - Tx hash and on-chain `PayoutExecuted` event digest matching check.
   - Honest statement: client-signed commitment to transcript; not a cryptographic proof of mixnet traversal; report and tx must not be altered after signing.
6. **Privacy notes**
   - Destinations still see request timing/content and onchain tx details.
   - BSC transaction data is public onchain; addresses/timing are public; routing protects network metadata only.
   - Report contains no real client IP, private key, or personal data.

---

## 8. Demo script (≤3 minutes)

1. Open deployed app, show CSP/guard/canary/tunnel status and contract addresses; explain no extensions/analytics loaded.
2. Click Run privacy canary: direct fetch to RPC blocked by CSP with violation log.
3. Unlock funded BSC testnet demo signer; show qUSD faucet + tBNB faucet links.
4. Enter recipient and amount of qUSD; click Prepare.
5. Show routed reads: vault balance, simulate `executePayout` with routeDigest, estimate gas; show mixnet flow log.
6. Sign and broadcast; show tx hash, confirmed receipt, and `PayoutExecuted` event with digest.
7. Download transcript/report; click Verify attestation (recompute digest == on-chain digest).
8. Trigger refusal: click "attempt direct RPC (demo leak)"; show CSP blocks it, policy blocks payout, no signature; then show tunnel-off/IP-match refusal and reused-digest contract revert.
9. Open routing report: show outbound flows, redacted source-IP PASS, CSP canary proof, latency table with ≥3 flows, setup time, attestation section, limits.
10. Show BSC testnet explorer contract addresses and repo README judge playbook.

---

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Mixnet tunnel setup slow/flaky for judge | Show setup status/progress; provide preflight retry; record a live demo video as backup; keep setup time visible in report; warm up with simple call before payout. |
| BSC testnet public RPC not HTTPS/443 or exit policy blocks port | Choose verified HTTPS 443 RPC endpoint; document RPC URL config; test reachability from exit; avoid `:8545` plain HTTP. |
| CSP blocks mix-tunnel worker or topology fetch | Include `worker-src 'self' blob:` and `https://validator.nymtech.net` in `connect-src`; test headers on deployed host; avoid conflicting server CSP. |
| Hidden direct request from viem/wallet extension | Use viem custom transport and local signer only; fail-closed guard + CSP; test direct-fetch refusal e2e. |
| Timeout/retry duplicates transaction broadcast | Sign once, compute tx hash locally, single send; on unknown transport error show hash and poll receipt instead of re-signing. |
| Public RPC lacks archive/log support | Core flow uses only latest-state calls (`balanceOf`, `eth_call`, `estimateGas`, receipt), not `eth_getLogs`. |
| Broad `wss:` allowance | Document limitation; app uses no arbitrary WebSocket libraries; only Nym tunnel worker opens gateway WebSocket. |
| Real IP accidentally included in report | Central redaction in report builder + automated test + manual review before publishing evidence; testnet-only addresses. |
| Local key security concerns | Demo-only label, ephemeral memory-only key, cleared on refresh/Reset, no localStorage/sessionStorage, never log key; documented as not encrypted and not production custody. |
| Repo judged as reskin of Stealth RPC | Emphasize state-changing route-attested payout, vault `PayoutExecuted` digest event, live CSP canary, browser pre-send blocking; competitor table and honest attestation limit in README/report. |
| Contract deployment/verify issues | Minimal `MockBEP20` + `QuietTreasuryVault`; deploy with Hardhat; publish address/tx hash even if verification delayed; commit `deployments/bsc-testnet.json`. |
| Placeholder addresses left in README | Checklist gate blocks submission on `TO DEPLOY`; deploy script prints README rows; verification script checks code presence via `eth_getCode`. |
| CSP absent on host breaks canary | App fails closed and refuses signing; verify response headers after deploy; keep canary result in transcript so misconfiguration is visible rather than silent. |
| Transcript/report mutated after signing | Write canonical transcript atomically before broadcast; digest is in signed tx calldata; verifier recomputes from downloaded transcript and fails if report mismatched. |
| On-chain digest overclaimed as network proof | Label as client-signed commitment to routing transcript, not proof of mixnet traversal; keep CSP/guard/source-IP evidence as the routing proof and state limits in UI/report/README. |

---

## 10. Mainnet readiness notes

- Chain/token/vault/RPC config parameterized; default testnet 97, mainnet 56 switch documented.
- Local signer replaced by hardware wallet or multisig in production; note that wallet extensions/hardware vendor pages may add unrouteable network paths and must be audited or replaced.
- Route-attested vault pattern is production-portable: owner becomes multisig/treasury module; digest commitment still client-signed, so pair with server-side or gateway-side attestations if stronger network proof is needed later.
- Zama-unrelated; Nym production viability discussed: broad wss limitation, gateway trust assumption (gateway sees IP not destinations), latency trade-offs, CSP header deployment requirements.
- Clear README section: what is production-ready today (routing enforcement, canary, report, attestation verifier, tx flow against BSC) vs demo-only (qUSD faucet token, local test key, testnet deployment).
