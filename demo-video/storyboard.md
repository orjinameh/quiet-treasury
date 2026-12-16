# Quiet Treasury — Timestamped Storyboard

Total runtime **2:58.3** (178.3 s). Scene 3 is the centrepiece (42.2 s): the CSP canary and fail-closed signing gate are the story; the live payout is the proof.

| Time | Scene / plate | Visual | Evidence status | On-screen headline |
|---|---|---|---|---|
| 00:00.0 – 00:15.6 | 01 · The problem (`p1`) | Slow push-in on dark navy title; diagram: DAO signer → direct RPC → RPC provider sees source IP; callout that Quiet Treasury routes RPC through Nym mixnet | Conceptual diagram; no evidence claim | **The transaction isn't the only thing that matters.** |
| 00:15.6 – 00:33.6 | 02 · The approach (`p2`) | Five-node routed path (Browser → Entry gateway → Nym mixnet → Exit gateway → BSC RPC) plus three guard-rail cards (CSP, fetch/XHR guard, live canary) | Architecture diagram; testnet note visible | **Nym mixFetch routes blockchain RPC traffic — guards block direct paths.** |
| 00:33.6 – 00:38.6 | 03a · Security gate title (`p3a`) | Centre of gravity: "Prove the policy. Then enable signing." Four gate chips + signing-gate emblem | Title card | **Prove the policy. Then enable signing.** |
| 00:38.6 – 00:52.6 | 03b · CSP canary (`p3b`) | Left: production `connect-src` header and explanation of deliberate direct `fetch()` requiring `securitypolicyviolation`. Right: real `evidence/live-preflight.png` crop showing CSP canary PASS, tunnel 3,227 ms, IPs differ, leak guard PASS | **REAL LIVE TESTNET EVIDENCE** badge + `live-preflight.png` label | **A deliberate direct request. Blocked by CSP.** |
| 00:52.6 – 01:15.8 | 03c · Fail-closed gate (`p3c`) | Left: "If a routing check fails, there is no signature." Client-side enforcement checklist and explicit boundary note (entry gateway sees client IP, not routed destinations). Right: real rehearsal refusal screenshot (`?demo=tunnel-off`) showing policy BLOCKED and signing disabled | **SIMULATED · NOT VALID ROUTING EVIDENCE** badge and watermark visible on screenshot; separate "real refusal fixtures" note | **If a routing check fails, there is no signature.** |
| 01:15.8 – 01:42.2 | 04 · Prepare (`p4`) | Four-step prepare list (signer → mixnet reads/simulation/gas → canonical transcript → keccak256 digest). Right: real live payout #2 screen showing vault/token, owner signer, recipient, 125 qUSD, route digest. Honest-limit note on digest as commitment | **REAL LIVE TESTNET EVIDENCE** badge + live screenshot | **Freeze the transcript. Commit its digest.** |
| 01:42.2 – 01:59.5 | 05 · Live payout (`p5`) | Sign → Send → Confirm → Match pipeline; confirmed on-chain tx `0x0d28…b289`, block 148834113, payoutId 2, digest `0x59fb…da1f`; real `live-payout-confirmed.png` crop with "attestation verified · PASS"; public on-chain note | **REAL LIVE TESTNET EVIDENCE** badge + live screenshot | **One payout. One routing commitment.** |
| 01:59.5 – 02:31.9 | 06 · Verify attestation (`p6`) | Exact verifier CLI output (PASS) and contract do/don't panel: validates digest & prevents reuse; does not verify Nym routing; does not hide on-chain data | **REAL VERIFIER OUTPUT** badge + `evidence/verify-attestation.txt` | **The report is linked to the payout event.** |
| 02:31.9 – 02:49.1 | 07 · Refusals (`p7`) | Six refusal rows (canary fail, direct fetch/XHR, tunnel off, IP match, reused digest, zero digest) + real rehearsal blocked-state screenshot with simulated watermark; notes distinguish real `eth_call` revert simulations | **SIMULATED · NOT VALID ROUTING EVIDENCE** badge/watermark; on-chain simulations noted | **No signature. No broadcast. No exceptions.** |
| 02:49.1 – 02:58.3 | 08 · Close (`p8`) | Brand emblem, tagline, repo + chain pills, disclaimer line | End card | **Privacy-aware treasury execution, with routing evidence tied to the transaction.** |

## Scene 3 sync detail

- **00:38.6** — cut from title card to CSP canary evidence as VO says "A deliberate direct RPC request…".
- **00:52.6** — cut to fail-closed gate + rehearsal refusal fixture as VO moves into "If the tunnel fails…".
- **01:02–01:09** — boundary note stays on screen while VO states the entry-gateway/client-IP limitation and client-side enforcement.
