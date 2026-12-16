# Quiet Treasury — Research and Problem Framing

## Problem statement

A DAO treasury signer preparing a BEP-20 payout in a browser leaks a metadata bundle — the signer's IP address, the treasury address, token, amount, recipient, and timing — to the BNB Chain RPC provider, explorer/API endpoints, and any third-party script or wallet-extension network path. Quiet Treasury routes all application RPC and API calls through the Nym mixnet, blocks direct clearnet paths to routed hosts with CSP and a fail-closed leak guard before requests are sent, and only signs/broadcasts after the routing proof passes.

## User and task

- **User:** DAO treasurer / treasury signer on BNB Chain.
- **Task:** prepare, simulate, sign, and broadcast a BEP-20 payout from a treasury account.
- **Output:** confirmed BSC testnet transaction hash + downloadable routing report.
- **When produced:** during treasury operations before a payout is broadcast.

## Evidence and source ledger

Quotes are 12 words or fewer. Platform documentation and a published study are used; no named individual treasury leak postmortem was found, so failure evidence is platform-rule/study evidence.

- **F1 — Nym Docs, Routing a Browser or WebView App** (https://nym.com/docs/developers/browser-routing), updated Dec 14, 2026:
  - "blocks the direct path with Content Security Policy"
  - "Leave the routed host out of connect-src: every direct path to it is blocked"
  - "The mixnet path keeps working to it"
  - "You need worker-src 'self' blob:"
  - "The nym-api bootstrap is policed"
  - "A cross-origin iframe stays outside your policy"
- **F2 — Nym Docs, Routing Report** (https://nym.com/docs/developers/routing-report), updated Dec 14, 2026:
  - "Include the requests that libraries make for you"
  - "any other host is a request that went around the mixnet"
  - "detects, but does not stop" (Node diagnostics limit; browser CSP differs)
  - four report parts: outbound flows, source IP, bypass check, latency.
- **F3 — Nym Docs, Planning an Integration** (https://nym.com/docs/developers/integrating), updated Dec 14, 2026:
  - "Routing code that fails to route raises no error."
  - "traffic falls back to the clearnet with no error"
  - "Three checks exist, and all three are platform-specific"
- **F4 — Nym Docs, mix-fetch** (https://nym.com/docs/developers/mix-fetch), updated Dec 14, 2026:
  - "reaches the destination with the IPR's IP, not yours"
  - HTTPS-only in practice; no cookies/credentials; abort signal rejects promise but does not cancel request.
- **F5 — Nym Forum, AnonRPC community call post** (https://forum.nym.com/t/anonrpc-ethereum-foundation-x-nym-community-call-2632/2878), posted Dec 10, 2026 by @salazar:
  - "leaks metadata: your IP, which addresses you're watching"
- **F6 — Wang et al., arXiv:2607.06141v1** (https://arxiv.org/html/2607.06141v1), July 2026:
  - "routine RPC operations leak structural links"
  - "they have full visibility into the plaintext request body"
  - measured Ethereum browser-extension wallets; applying RPC metadata risk to BNB treasury app is an inference.
- **F7 — GitHub lumuti118/bnb-nym-stealth-rpc** (https://github.com/lumuti118/bnb-nym-stealth-rpc), status dated Dec 16, 2026:
  - "Read-only BNB Chain RPC agent routed through the Nym mixnet"
  - "no keys, no signing, no transactions, ever"
  - nearest competitor: read-only fixed-query CLI, no state-changing payout, no browser CSP workflow.
- **F8 — Nym Forum, AgentMix proposal** (https://forum.nym.com/t/agentmix-a-private-traffic-router-leak-audit-for-ai-agents-build-with-nym/2842), posted Nov 29, 2026:
  - "routes an AI agent's HTTP API traffic through the Nym mixnet"
  - proposal-stage generic agent traffic router; not BNB-specific, no payout workflow.
- **F9 — Nym Docs, anon-rpc** (https://nym.com/docs/developers/anon-rpc), updated Dec 14, 2026:
  - Ethereum Foundation standard; Nym worker routes fetch/Ethereum RPC over mixnet; not a BNB treasury payout app.
- **F10 — Brief (pasted hackathon description):**
  - Nym track judging: flow coverage 30%, routing report 25%, end-to-end BNB functionality 25%, BNB stack 20%.
  - Required routing report: outbound flows, source IP comparison, bypass check/prevention, latency for ≥3 flows.
  - Scope exclusions: grid trading, MEV-sensitive swaps, bulk uploads, B402 merchant-to-facilitator traffic, onchain address privacy.
- **F11 — Workspace check:** `/workspaces/New` initially contained only README.md and initial git commit; `study_100.md` not present.

## Novelty assessment and added mechanism

**Honest assessment of the first draft:** the browser CSP recipe, source-IP comparison, bypass check, and routing report come from Nym's published browser-routing/routing-report docs; the existing repo `lumuti118/bnb-nym-stealth-rpc` already applies Nym to read-only BNB RPC queries with a leak check. As first drafted, Quiet Treasury was a strong integration and UX but only a moderate mechanism-level novelty.

**What was added to make it genuinely distinct:**

1. **Route-attested payout contract (`QuietTreasuryVault`)** — payout requires a non-zero, unused `bytes32 routeDigest`; vault emits `PayoutExecuted(..., routeDigest)`. The digest is `keccak256` of a canonical routing transcript (checks, flows, redacted IP hashes, CSP canary result, payout params). Judges recompute it from the published transcript and match the on-chain event.
2. **Live pre-send CSP canary** — every session attempts a plain direct fetch to the routed RPC host and requires a CSP violation before signing is enabled; the boolean is committed in the digest, so a broken CSP cannot produce an attesting payout.
3. **Fail-closed refusal before signing** — tunnel readiness, source-IP inequality, zero leaks, and canary pass gate signing; refused runs leave no signature/raw tx. Vault independently rejects zero/reused digests.
4. **State-changing treasury workflow** — confirmed BSC testnet payout transaction + routing report + attestation event, versus read-only query CLI or generic traffic router.

**Honest limit:** the on-chain digest is a client-signed commitment to a transcript, not cryptographic proof that packets traversed the mixnet. Network-path evidence remains CSP + guard + source-IP check + report; the digest is tamper-evident linkage, not a trustless network proof. This is stated in README, UI, and report.

## Verified BSC testnet contract addresses (RPC check, 2026-12-16)

Checked via public testnet RPC `https://data-seed-prebsc-1-s1.bnbchain.org:8545` using `eth_getCode` and `eth_call`:

- Chain ID `97` (`eth_chainId` → `0x61`).
- WBNB `0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd` — code present; `symbol()` WBNB; `decimals()` 18.
- BUSD `0xed24fc36d5ee211ea25a80239fb8c4cfd80f12ee` — code present; `symbol()` BUSD; `decimals()` 18.
- PancakeSwap V2 Router `0xD99D1c33F9fC3444f8101754aBC46c52416550D1` — code present.
- PancakeSwap V2 Factory `0x6725F303b657a9451d8BA641348b6761A6CC7a17` — code present.
- Multicall3 `0xca11bde05977b3631167028862be2a173976ca11` — code present.

Project contracts (`MockBEP20` qUSD and `QuietTreasuryVault`) are implemented in `contracts/` with passing Hardhat tests, but are not yet deployed to BSC testnet; no addresses are invented. README §5.2 and `contracts/deployments/bsc-testnet.json` must be filled after a real deployment. The Next.js app and verifier scripts are implemented; see README status for what was locally verified vs. still pending (BSC testnet payout, hosted demo, video, live evidence).

## Why earlier ideas were discarded

1. **Nym due-diligence memo agent:** detection fired after a direct request already leaked; task value thin; overlapped existing read-only RPC tools and generic agent router.
2. **Zama means-tested aid eligibility:** fully built, estimated 78/100; core was a textbook encrypted comparison + public boolean, agent was mostly relay, privacy leaks in public eligibility/address/timing, testnet-only, no named operator evidence.

## Nearest existing products and differentiation

| Product | What it does | Quiet Treasury difference |
|---|---|---|
| Stealth RPC Agent (lumuti118) | Read-only BNB Chain RPC queries via nym-socks5 CLI with leak-check and evidence JSON | State-changing route-attested payout in browser; local signing + broadcast; CSP pre-send blocking; live canary; on-chain `PayoutExecuted` digest; routing report with 3+ latency flows |
| AgentMix (forum proposal) | Generic headless agent HTTP/LLM traffic router + namespace leak audit | BNB Chain treasury-specific dApp; CSP + leak guard; vault event; real onchain transaction output |
| anon-rpc (EF/Nym standard) | Standard/harness for wallet RPC privacy with Nym worker | End-user treasury payout console using browser enforcement, route attestation verifier, and complete routing-report evidence on BSC testnet |
| Standard wallet/treasury UI | Uses clearnet RPC/explorer; IP + address queries visible | Blocks direct paths to routed hosts and proves mixnet routing; refuses to sign on routing failure |

## Inference labels

- Applying wallet-RPC leakage findings from Ethereum browser-extension study (F6) to a BNB Chain treasury browser app is an inference.
- The claim that a judge/treasurer values hiding payout preparation metadata is a product hypothesis; no named user interview was conducted.
- Expected latency ranges from Nym docs are not our measurements; live measurements must be captured during build.
