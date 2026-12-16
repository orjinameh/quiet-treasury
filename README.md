# Quiet Treasury

**Nym track — Network Privacy for Wallets, Apps and Agents ($10,000)**  
**BNB Smart Chain testnet (chain ID 97)**

A treasury payout console where a DAO signer prepares, simulates, signs, and broadcasts a BEP-20 payout while **direct RPC/API paths to routed hosts are blocked before transmission** by CSP + a fail-closed guard, and the signed transaction carries a **route digest** that commits to the payout's routing transcript and appears in an on-chain event.

> **Status (2026-12-16):** contracts are deployed to BSC testnet, and a live route-attested qUSD payout was prepared, signed locally, broadcast through Nym `mixFetch`, confirmed on-chain, and verified against the downloaded routing transcript. Real evidence is in [`evidence/`](./evidence/README.md). The finished 2:58 demo video package is in [`demo-video/`](./demo-video/README.md); the hosted demo URL and public video upload are not yet published. Source verification on BscScan was not performed because no explorer API key was available in this environment. Never invent addresses, tx hashes, or measurements.

### What is built and verified

- Next.js 16 / React 19 / TypeScript console (`app/`) with strict CSP headers, Nym `mixFetch` + `setupMixTunnel` integration, live CSP canary, fail-closed fetch/XHR guard, source-IP comparison, local viem signer (ephemeral generated or memory-only owner-key import), payout prepare/simulate/estimate/sign/broadcast flow, refusal fixtures, report/transcript downloads, and attestation verification.
- Hardhat contracts (`contracts/`): `MockBEP20` (qUSD) and `QuietTreasuryVault` with zero/reused-digest refusal and `PayoutExecuted(..., routeDigest)`, deployed to BSC testnet (addresses in §5.2).
- Judge CLIs: `scripts/verify-attestation.mjs` (recompute transcript digest against on-chain event) and `scripts/measure-direct-baseline.mjs` (separate clearnet latency baseline).
- **Verification run on 2026-12-16:**
  - `app`: `npm run lint`, `npm test` (8 unit tests), `npm run test:e2e` (6 Playwright tests), `npm run build` — pass.
  - `contracts`: `npx hardhat test` — 9 passing.
  - Live BSC testnet payout #2 (captured evidence): tx `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289`, block `148834113`, payoutId `2`, 125 qUSD to `0x000000000000000000000000000000000000dEaD`; on-chain `PayoutExecuted.routeDigest` matches `evidence/routing-transcript.json`; `node scripts/verify-attestation.mjs ...` prints **PASS**. An earlier live payout (#1, tx `0x2f4770eed6dce7ebfaa2df4cfb2f6fbe3a63776977180880e184efe7372c2c65`) also confirmed on-chain; the captured report/transcript correspond to payout #2.
  - Live run details: CSP canary blocked the direct RPC fetch, Nym tunnel reached ready in 3,227 ms, mixnet/direct echo IPs differed, zero leak events, all RPC reads/simulation/estimate/broadcast/receipt calls went through `mixFetch`. The route-attested payout and refusal evidence are saved under `evidence/`.
- **Not yet verified:** BscScan source verification and hosted deployment URL. The finished demo video package (MP4, SRT, script, storyboard, thumbnail) is included under [`demo-video/`](./demo-video/README.md); public upload is pending. The browser e2e payout flow uses clearly watermarked **rehearsal mode**; live payout requires the vault owner testnet key (or deploying your own contracts).

---

## 1. What judges can do in 3 minutes

**Hosted demo:** _not yet published — run locally with §6_  
**Demo video (2:58):** [`demo-video/quiet-treasury-demo.mp4`](./demo-video/quiet-treasury-demo.mp4) · [script](./demo-video/voiceover-script.md) · [storyboard](./demo-video/storyboard.md) · [captions](./demo-video/quiet-treasury-demo.srt)  
**BSC testnet explorer:** https://testnet.bscscan.com/  
**Live payout evidence:** [`evidence/routing-report.md`](./evidence/routing-report.md) · [`evidence/routing-transcript.json`](./evidence/routing-transcript.json) · tx `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289`

1. Open the hosted app (or run locally — see §6). The startup guard check shows **Pass**; signing is **Idle** and disabled.
2. Click **Run live preflight**. The app:
   - attempts one plain direct `fetch()` to the BSC RPC host (bypassing the JS guard) and requires **both** a rejected request and a `securitypolicyviolation` on `connect-src`;
   - calls `setupMixTunnel()` and waits for the Nym tunnel;
   - fetches the echo source IP through `mixFetch` and compares it with one documented direct baseline request (echo host only, `baseline` phase).
   All checks must pass with zero leak events before policy becomes **Ready** and signing is enabled. This takes roughly 5–60 seconds depending on tunnel setup.
3. Load a signer:
   - **Rehearsal mode:** click **Generate signer** (ephemeral local testnet key, memory only; no funds needed).
   - **Live payout against the deployed vault:** click **Use owner key** and paste the vault owner testnet key (memory only, never persisted or logged). The deployed vault is `Ownable`; its owner is `0x85DfF0bA9f235a9672fB25efe61FBC3323E8815b`. Alternatively, transfer vault ownership to a signer you control. Get testnet tBNB from https://testnet.bnbchain.org/faucet-smart if you need gas; **Faucet +1,000** calls `MockBEP20.faucet()` via mixnet (once per 24h per address).
4. Enter a recipient address and amount, then click **Prepare payout**. The app reads chain ID, token decimals, vault qUSD balance and nonce, checks `usedRouteDigests[digest]`, simulates `QuietTreasuryVault.executePayout(...)`, and estimates gas — all through `mixFetch` over the Nym mixnet. It freezes the canonical transcript and shows the **route digest** (`keccak256` of canonical transcript JSON).
5. Click **Sign & broadcast**. The app signs locally with viem and sends one transaction via mixnet. It records the tx hash immediately as **pending** and polls for the receipt; it never automatically re-signs on timeout. On confirmation it parses `PayoutExecuted` and checks the event's `routeDigest` against the prepared transcript.
6. Click **Verify attestation** to re-read the receipt through `mixFetch` and compare again, then download **Report .md**, **.json**, and **Transcript** from the Routing report panel. Judges can independently run:
   ```bash
   node scripts/verify-attestation.mjs --tx <txHash> --transcript routing-transcript.json
   ```
7. Open the transaction on https://testnet.bscscan.com/tx/<txHash>. In **Logs** you will see `PayoutExecuted(payoutId, token, recipient, amount, routeDigest)`.
8. Trigger the refusal fixtures from the **Refusal fixtures** panel (see §2): each must leave **no signature, no raw transaction, no tx hash**.
9. No owner key or testnet tBNB? Click **Rehearsal mode** (or use `?demo=tunnel-off` / `?demo=ip-match`) to exercise the full UI with a local simulated vault. Every rehearsal check, flow, report and transcript is labeled **simulated / not valid routing evidence**.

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

## 3. Why this is novel (beyond the Nym browser-routing recipe)

Nym's docs already describe browser CSP blocking and a routing report; the existing hackathon repo `lumuti118/bnb-nym-stealth-rpc` already does read-only mixnet RPC queries with leak checks. Quiet Treasury adds mechanisms that none of those provide:

1. **Route-attested payout.** The preflight produces a canonical routing transcript (checks, flow list, redacted source-IP hashes, CSP-canary proof, payout parameters). The app computes `routeDigest = keccak256(utf8(canonicalJson(transcript)))` and passes it to `QuietTreasuryVault.executePayout(token, recipient, amount, routeDigest)`. The vault rejects zero or reused digests and emits `PayoutExecuted(..., routeDigest, ...)`. This binds an on-chain state-changing payout to a tamper-evident routing report a judge can recompute and verify.
2. **Live pre-send canary instead of assumed blocking.** Every session proves the CSP path is active by running a deliberate direct-fetch attempt and requiring a CSP violation before enabling signing. The canary result is inside the signed route digest, so a run with a misconfigured CSP cannot produce an attesting payout.
3. **Fail-closed refusal before signing, not detection after a leak.** Signing and raw-tx construction are gated behind tunnel readiness + source-IP inequality + zero leak events + CSP canary pass. Any failed check leaves no signature material and no broadcast. The on-chain vault adds a second, deterministic refusal layer for replay/invalid digest.
4. **State-changing BNB Chain workflow in a browser, not a read-only CLI or generic router.** The output is a confirmed treasury payout transaction plus verifiable routing evidence, using real BSC testnet contracts.

**Honest limit:** the route digest is a client-signed commitment to the transcript, not a cryptographic proof that packets traversed the mixnet. The network-path evidence is CSP + guard + source-IP check + report, and the digest makes that report tamper-evident and linkable to the payout transaction. The README, UI, and routing report state this plainly.

### Nearest products

| Product | What it does | Quiet Treasury difference |
|---|---|---|
| `lumuti118/bnb-nym-stealth-rpc` | Read-only BNB Chain RPC queries via Nym with leak check and evidence JSON | State-changing payout, browser CSP pre-send blocking, local signing, route-attested vault event, refusal before signature |
| AgentMix (Nym forum proposal) | Generic agent HTTP/LLM traffic router + leak audit, pre-MVP | BNB treasury-specific dApp, on-chain vault, verifiable payout attestation |
| anon-rpc (EF × Nym) | Standard/harness for wallet RPC privacy over Nym | End-user treasury console with complete routing report and attested payout flow |
| Clearnet treasury/multisig UIs | Broadcast via public RPC with IP + address queries visible | Direct routed-host paths blocked before send; refuses to sign on routing failure |

## 4. Architecture

```text
┌──────────────────────── Browser (strict CSP) ────────────────────────┐
│ Next.js 16 App Router client console                                 │
│  ├─ CSP canary: raw direct fetch(rpc) ──► BLOCKED by CSP (violation) │
│  ├─ leak guard: wraps fetch/XHR, throws + records direct attempts    │
│  ├─ Nym tunnel (worker + WASM) ──► wss gateway ──► Nym mixnet        │
│  │     └─ mixFetch: BSC RPC calls + echo calls                       │
│  ├─ policy: preflight → READY / BLOCKED (signing gated on READY)     │
│  ├─ local signer (viem, ephemeral memory-only testnet key)           │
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

Production build:

```text
default-src 'self';
script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
font-src 'self';
connect-src 'self' wss: https://validator.nymtech.net https://api.ipify.org;
worker-src 'self' blob:;
frame-src 'none';
object-src 'none';
base-uri 'none';
form-action 'self';
```

- `connect-src` **excludes the BSC RPC host and explorer host** so direct calls are blocked before transmission.
- The configured echo origin (`https://api.ipify.org` by default, derived from `NEXT_PUBLIC_ECHO_URL`) is allowed in `connect-src` solely so the app can perform the one documented direct echo baseline. The fail-closed JS guard still blocks direct requests to that origin outside the explicit `baseline` phase; all other cross-origin `fetch`/XHR requests are blocked unconditionally.
- `https://validator.nymtech.net` and `wss:` are required by the Nym tunnel worker (topology bootstrap + entry gateway). `wss:` stays broad because gateway hostnames come from runtime topology; documented as a limit.
- `worker-src 'self' blob:` is required because the mix-tunnel starts its worker from an object URL.
- `script-src` allows `'unsafe-inline'` for Next.js hydration/bootstrap scripts and `'wasm-unsafe-eval'` for the Nym WASM module. No external scripts, fonts, images, analytics, or iframes are loaded. Dev mode additionally adds `'unsafe-eval'` and `ws:` for Next.js HMR only.
- Verify deployed response headers contain this CSP (production mode, without dev-only `ws:` / `'unsafe-eval'`). Do not "fix" canary failures by adding the RPC host to `connect-src`.

## 5. Contracts and addresses (BNB Smart Chain testnet, chain ID 97)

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

| Contract | Address | Deploy tx | Env var | Status |
|---|---|---|---|---|
| `MockBEP20` (`qUSD`, "Quiet Test USD", 18 decimals) | `0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71` | `0x58af711946d5cbf3e397adc4c6c342feb416fd4fe096a283c79df2db44e67182` (block `148832374`) | `NEXT_PUBLIC_TOKEN_ADDRESS` | bytecode present via RPC; BscScan source verification not performed (no explorer API key) |
| `QuietTreasuryVault` | `0x7aeD68B9E53b5106eF864De7471947BA6F915De5` | `0xce6edefb0233f3f9a407b30518988d9a12e288356f70492fb73002a0d9c8a240` | `NEXT_PUBLIC_VAULT_ADDRESS` | bytecode present via RPC; owner `0x85DfF0bA9f235a9672fB25efe61FBC3323E8815b`; funded with 100,000 qUSD in tx `0xdbf1c9b1f64a406265af5c84b6780bdf0cc6458e89371362cd8eea030ab6f2a3`; BscScan source verification not performed |

- Token: https://testnet.bscscan.com/address/0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71
- Vault: https://testnet.bscscan.com/address/0x7aeD68B9E53b5106eF864De7471947BA6F915De5
- Live route-attested payout #2: tx `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289` (block `148834113`), 125 qUSD to `0x000000000000000000000000000000000000dEaD`, `routeDigest` matching [`evidence/routing-transcript.json`](./evidence/routing-transcript.json). Vault balance after payout: 99,750 qUSD; `payoutCount()` = 2.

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
  "amount": "1000000000000000000",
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
  "nonce": 0,
  "recipient": "0x...",
  "runNonce": "<random hex>",
  "simulated": false,
  "timestampUtc": "<ISO-8601>",
  "token": "<qUSD address>",
  "vault": "<vault address>",
  "version": 1
}
```

`routeDigest = keccak256(utf8(canonicalJson(transcript)))` (viem `keccak256(stringToBytes(...))`). No raw IP addresses are stored in the transcript or report; only salted hashes and redacted display values. `runNonce` is per-run; transcript is downloadable with the report for judge verification.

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
npx hardhat verify --network bscTestnet <MockBEP20-address> <owner-address>
npx hardhat verify --network bscTestnet <Vault-address> <owner-address>
# optional top-up after deployment:
TOKEN_ADDRESS=<qUSD> VAULT_ADDRESS=<Vault> FUND_AMOUNT=100000 npm run fund:vault
```

Non-97 networks (e.g. local Hardhat) write `<network>.json` instead of `bsc-testnet.json` and skip explorer-verify hints. `npm run deploy:testnet` requires a funded deployer key with tBNB.

## 6. Run locally

Prerequisites: Node 20+ (tested on Node 24), npm, a modern Chromium/Firefox browser. No wallet extension is needed; the demo uses an ephemeral local testnet-only signer so no extension background RPC can bypass the page's CSP.

```bash
cd app
cp .env.example .env.local   # fill NEXT_PUBLIC_TOKEN_ADDRESS and NEXT_PUBLIC_VAULT_ADDRESS after deploy
npm install
npm run dev                  # Next.js dev server with CSP headers; open printed localhost URL
npm run lint                 # TypeScript check (tsc --noEmit)
npm test                     # Vitest unit tests
npx playwright install chromium   # once, if browser not installed
npm run test:e2e             # Playwright: rehearsal payout, CSP/guard/fixtures, mobile
npm run build && npm start   # production build (strict production CSP) on port 3000
```

The app is a Next.js app with response-header CSP (`next.config.ts`), not a static `_headers` file. If hosting behind another proxy, verify the response `Content-Security-Policy` matches production (no dev `'unsafe-eval'`/`ws:`) and no conflicting narrower policy is added.

### Environment variables (`app/.env.example`)

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_CHAIN_ID` | `97` |
| `NEXT_PUBLIC_RPC_URL` | `https://data-seed-prebsc-1-s1.bnbchain.org:8545` |
| `NEXT_PUBLIC_TOKEN_ADDRESS` | deployed `MockBEP20` address |
| `NEXT_PUBLIC_VAULT_ADDRESS` | deployed `QuietTreasuryVault` address |
| `NEXT_PUBLIC_EXPLORER_URL` | `https://testnet.bscscan.com` |
| `NEXT_PUBLIC_ECHO_URL` | HTTPS echo service (default `https://api.ipify.org`; its origin is added to `connect-src` for the baseline) |

`NEXT_PUBLIC_*` values are inlined into the client bundle at build time; restart/rebuild after changing them. Never put a private key in any `NEXT_PUBLIC_*` variable.

### Direct latency baseline (separate from the browser app)

The browser app intentionally blocks direct RPC, so it cannot measure a direct RPC baseline in-app. To capture one alongside the mixnet report, run from a clearnet host:

```bash
npm install   # at quiet-treasury root, installs viem for scripts
npm run baseline:direct -- --rpc https://data-seed-prebsc-1-s1.bnbchain.org:8545 --samples 5 --out evidence/direct-baseline.json
```

This writes a clearly labeled clearnet baseline (`kind: "direct-clearnet-baseline"`). It is **not** a routing report or routing evidence and must not be substituted for the app's mixnet measurements.

## 7. What is private vs visible

**Mixnet hides from routed destinations (RPC, explorer, echo):** the signer's source IP. They still see request content (method, addresses, calldata, timing) and the tx once broadcast.

**Visible on-chain anyway:** treasury/vault address, recipient, token, amount, routeDigest, payout event, block time. Mixnet does not provide on-chain address privacy and this project does not claim it.

**Clearnet by design:** `https://validator.nymtech.net` topology bootstrap before a tunnel exists; entry-gateway WebSocket (`wss:`) carries mixnet packets and sees the client IP but not destinations; direct echo baseline is one documented `baseline`-phase request to the echo origin (the only non-same-origin host the JS guard allows, and only during that phase). All are listed in the routing report.

**Local signer:** demo-only, either generated in-browser with viem (`generatePrivateKey` / `privateKeyToAccount`) or imported as the vault owner testnet key via **Use owner key**, held **unencrypted in JS memory only**, cleared on refresh or Reset, never written to `localStorage`/`sessionStorage`, never logged. It is not a production custody solution; use testnet keys only.

## 8. Routing report

Generated by the app and downloadable as Markdown + JSON + transcript. The report contains:

1. **Outbound flows** — every recorded flow with host, route (`mixnet` / `clearnet` / `blocked`), phase, status and latency; clearnet exceptions and blocked canary attempt listed.
2. **Source IP check** — echo host, mixnet vs direct baseline IPs redacted (last octet masked), PASS/FAIL and detail. Transcript stores only salted SHA-256 hashes.
3. **Bypass check** — CSP canary result + blocked URI, guard status, leak events list, tunnel status, and stated limits.
4. **Latency** — per-method mixnet medians and sample counts, tunnel setup time, and an explicit note that direct RPC baseline is not measured in-app (use `scripts/measure-direct-baseline.mjs` separately).
5. **Route attestation** — vault, token, route digest, transcript JSON, tx hash/explorer link, `PayoutExecuted.routeDigest` match status, verify command, and honest limit.
6. **Privacy notes** and checklist.

Rehearsal reports carry a prominent `REHEARSAL / SIMULATED RUN — NOT VALID ROUTING EVIDENCE` watermark and are rejected by the verifier CLI.

## 9. Repository layout (actual)

```text
quiet-treasury/
  README.md
  package.json                    # root scripts: verify:attestation, baseline:direct
  scripts/
    verify-attestation.mjs        # judge CLI: recompute digest, match on-chain event
    measure-direct-baseline.mjs   # optional clearnet RPC latency baseline
  evidence/
    README.md                     # evidence index and review notes
    bsc-testnet-deployment.json   # real deploy addresses/tx hashes
    routing-report.md/.json       # live app report (payout #2)
    routing-transcript.json       # live transcript (simulated: false)
    verify-attestation.txt        # verifier CLI PASS output
    direct-baseline.json          # clearnet latency baseline (not routing evidence)
    refusal-notes.txt             # on-chain revert simulations + UI refusal coverage
    live-preflight.png, live-payout-confirmed.png
  app/                            # Next.js 16 + React 19 + TypeScript
    next.config.ts                # CSP + security headers
    src/app/{layout.tsx,page.tsx,globals.css}
    src/hooks/useQuietTreasury.ts # preflight, signer, payout, fixtures, report state
    src/components/               # console, report tabs, contracts, toasts, theme
    src/lib/
      config.ts types.ts canonical.ts guard.ts nym.ts chain.ts transcript.ts
      __tests__/canonical.test.ts
    e2e/treasury.spec.ts          # Playwright tests
  contracts/
    contracts/{MockBEP20.sol,QuietTreasuryVault.sol}
    scripts/{deploy.ts,fundVault.ts}
    test/{MockBEP20.t.ts,QuietTreasuryVault.t.ts}
    deployments/                  # bsc-testnet.json written after real deploy
    hardhat.config.ts
```

## 10. Troubleshooting for judges

- **Tunnel setup slow or failed:** wait up to 60s; tunnel-off refusal is expected when mixnet is unreachable. Retry preflight; demo video is the backup.
- **CSP canary shows Fail:** app refuses signing; check deployed CSP response headers include the exact production policy and `worker-src 'self' blob:`. Do not "fix" by adding the RPC host to `connect-src`.
- **No testnet BNB:** use https://testnet.bnbchain.org/faucet-smart. **No qUSD:** use the in-app **Faucet +1,000** button (once per 24h per address) after contracts are deployed.
- **Contracts show "Awaiting deploy":** `NEXT_PUBLIC_TOKEN_ADDRESS` / `NEXT_PUBLIC_VAULT_ADDRESS` are unset or invalid. Set both to the deployed addresses in §5.2 in `app/.env.local`, then rebuild/restart (or deploy your own via `contracts/`).
- **Live payout rejected as non-owner:** the deployed vault is `Ownable`; load the owner key via **Use owner key** (testnet-only) or deploy your own contracts with a key you control. Judges without the owner key can use **Rehearsal mode**.
- **Public testnet RPC rate limit:** configure another HTTPS BSC testnet RPC in `NEXT_PUBLIC_RPC_URL`; keep it absent from `connect-src`.
- **Attestation verify fails:** ensure you downloaded the matching `routing-transcript.json` from the same run; canonical JSON must match the digest recomputation. A `simulated: true` transcript is intentionally rejected.
- **Do not use mainnet keys or real funds.** This is a testnet demo.

## 11. Files

- [`evidence/README.md`](./evidence/README.md) — evidence index and verification notes.
- [`contracts/deployments/bsc-testnet.json`](./contracts/deployments/bsc-testnet.json) — deployed addresses and deployment/funding transaction hashes.
- [`scripts/verify-attestation.mjs`](./scripts/verify-attestation.mjs) — judge CLI for verifying the on-chain route digest against a transcript.
