# On-Screen Text, Motion & Transition Notes

## Visual system
- **Palette:** deep navy/black (`#050914` base, `#0b1224` panels) with restrained blue (`#6ea8ff`) and violet (`#8b5cf6`) accents; green for PASS/live evidence, amber for simulated/boundary notes, rose for refusals.
- **Typography:** Inter (headlines, body) + JetBrains Mono (labels, addresses, hashes, CLI output). All values are real addresses, tx hashes, digests, and verifier output copied from `evidence/`.
- **Background:** subtle 64 px grid with blue/violet radial glows; no stock footage, no invented UI.
- **Motion:** each still plate receives a slow centred push-in (1.2%–3.5% over its scene) rendered at 1920×1080 / 30 fps. No whip pans or rapid flashes.
- **Captions:** burned-in Inter 42 px white on translucent navy box, bottom-centre, 100 ms fade in/out, synced to word boundaries; matching `quiet-treasury-demo.srt` supplied for players that prefer soft subtitles.
- **Audio:** natural English VO mixed over a quiet, original ambient electronic underscore (slow chord pads + soft pulse). 48 kHz stereo AAC-LC 192 kbps; 1.2 s fade-in, 2.6 s fade-out.

## Transitions
- Hard cuts between scenes/plates with 100 ms caption fades; no flashy wipes so dense evidence remains readable.
- Within Scene 3: title card → live CSP canary plate at **00:38.6** → fail-closed plate at **00:52.6** (timed to VO sentence boundaries).
- Scene 5 → Scene 6: live payout evidence cuts to verifier CLI plate at **01:59.5**.
- End card holds from 02:49.1 to 02:58.3, fading audio and video to black over the final ~1 s.

## Persistent labels
- Top-right scene pill + `BSC TESTNET · 97` pill on every scene.
- Footer left: context or evidence source; footer right: `Quiet Treasury · 0X / 08`.
- **REAL LIVE TESTNET EVIDENCE** (green) appears on `live-preflight.png`, live payout #2, and verifier output plates.
- **SIMULATED · NOT VALID ROUTING EVIDENCE** (amber) appears both above the frame and as a striped watermark inside the frame whenever a rehearsal screenshot is shown (Scene 3c and Scene 7).
- The end card repeats: testnet only, no on-chain anonymity claimed, digest is a client-signed transcript commitment, not proof of mixnet traversal.

## Accuracy notes shown on screen
- "The Nym entry gateway can see the client IP, though not the routed destinations. Policy is enforced client-side by CSP, the JS guard, tunnel checks, and source-IP comparison." (Scene 3c)
- "This digest is a commitment to the transcript — not a cryptographic proof that packets traversed the mixnet." (Scene 4)
- "The contract validates the digest and prevents reuse; it does not independently verify Nym routing." and "The transaction is public on-chain; this protects network metadata, not on-chain anonymity." (Scenes 5–6)
- On-chain digest checks in Scene 7 are labelled real `eth_call` simulations; UI refusal screens are labelled rehearsal fixtures.
