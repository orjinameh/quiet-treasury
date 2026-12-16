# Quiet Treasury — Demo Video Voiceover Script

**Runtime:** 2:58.3 (178.3 s) · **Format:** 1920×1080, 30 fps, 16:9 · **Voice:** natural confident English (en-US, Andrew Neural, rate −2%, pitch −2 Hz)

Timing note: voiceover starts after each scene's lead-in (1.0 s for Scene 1, 0.8 s for Scenes 2–8). Word-level timings are baked into `quiet-treasury-demo.srt` / `.ass`.

---

## Scene 1 — The problem (00:00.0 – 00:15.6)
**VO starts 00:01.0**

> When a DAO executes a treasury payout, the transaction is not the only thing that matters. The network path matters too. Direct RPC connections can expose the signer's source IP to the services handling wallet requests.

## Scene 2 — The approach (00:15.6 – 00:33.6)
**VO starts 00:16.4**

> Quiet Treasury brings privacy-aware routing into the treasury workflow. It uses the Nym mixnet to route blockchain RPC traffic, while security controls prevent direct connections to routed destinations. This is a testnet demonstration on BNB Smart Chain.

## Scene 3 — Security gate: CSP canary + fail-closed signing (00:33.6 – 01:15.8)
**VO starts 00:34.4**

> Before signing is enabled, Quiet Treasury proves its routing policy is active. A deliberate direct RPC request is blocked by the browser's Content Security Policy. The application then establishes its Nym tunnel and checks the network path. Signing stays disabled until every security check passes. If the tunnel fails, the IP check fails, or a leak is detected, the application refuses to proceed. Note that the Nym entry gateway can see the client's IP, though not the routed destinations. The policy itself is enforced client-side by CSP, a JavaScript guard, tunnel checks, and source-IP comparison.

**Sub-plate sync:** 00:33.6 title card → 00:38.6 live CSP canary evidence → 00:52.6 fail-closed refusal fixture + enforcement boundary.

## Scene 4 — Prepare a route-attested payout (01:15.8 – 01:42.2)
**VO starts 01:16.6**

> Once the routing policy is ready, the treasurer can load a testnet signer and prepare a payout. Blockchain reads, simulation, and gas estimation are routed through the mixnet. Quiet Treasury freezes a canonical routing transcript and calculates its cryptographic digest. This digest is a commitment to the transcript. It is not a cryptographic proof that packets traversed the mixnet.

## Scene 5 — Sign locally, broadcast via mixnet (01:42.2 – 01:59.5)
**VO starts 01:43.0**

> The transaction is signed locally and broadcast through the mixnet. The application then checks the confirmed on-chain event against the routing digest generated during preparation. One payout. One routing commitment. Independently verifiable evidence.

## Scene 6 — Independent route attestation (01:59.5 – 02:31.9)
**VO starts 02:00.3**

> This is where Quiet Treasury goes beyond ordinary private RPC routing. The vault emits the route digest alongside the payout event. The downloaded transcript can be independently checked against the transaction, making the routing report tamper-evident and linked to the on-chain payout. The contract validates the digest and prevents reuse; it does not independently verify Nym routing. And the transaction itself is public on-chain; this protects network metadata, not on-chain anonymity.

## Scene 7 — Fail closed (02:31.9 – 02:49.1)
**VO starts 02:32.7**

> Privacy is not treated as an optional warning. If routing checks fail, Quiet Treasury refuses to sign or broadcast. It also protects against reused route digests and invalid payout parameters. Fail closed. Never sign on routing failure.

## Scene 8 — Close (02:49.1 – 02:58.3)
**VO starts 02:49.9**

> Quiet Treasury. Privacy-aware treasury execution, with routing evidence tied to the transaction.
