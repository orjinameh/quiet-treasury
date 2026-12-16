# Production Notes & Accuracy Checklist

## Deliverables
- `quiet-treasury-demo.mp4` — finished 2:58.3 video, 1920×1080, 16:9, 30 fps, H.264 Main@L4.0 yuv420p (BT.709, `avc1`, `mp42` brand) + AAC-LC 48 kHz stereo, `+faststart` for iPad/Safari playback.
- `quiet-treasury-demo-720p.mp4` — 720p compatibility copy, H.264 Main@L3.1 + AAC-LC 44.1 kHz stereo, `+faststart`.
- `quiet-treasury-demo.srt` — synchronized English captions (63 cues, word-boundary timed from the synthesized VO).
- `quiet-treasury-thumbnail.png` — 1920×1080 thumbnail (also available as JPG if needed).
- `voiceover-script.md` — full narration with scene timings.
- `storyboard.md` — timestamped visual/storyboard table.
- `on-screen-text-and-transitions.md` — visual system, on-screen text, labels, transitions.
- `production-notes.md` — this file.

## Public links
- YouTube: https://youtu.be/_Wlyak_-1fc (title: *Quiet treasury demo*)
- Hosted demo: https://quiet-treasury.vercel.app
- Repository: https://github.com/orjinameh/quiet-treasury

## Source evidence used (all real unless labelled simulated)
| Asset | Source | Used in |
|---|---|---|
| Live preflight PASS (CSP canary blocked, tunnel 3,227 ms, IPs differ, zero leaks) | `evidence/live-preflight.png` | Scene 3b |
| Live payout #2 confirmed (125 qUSD, tx `0x0d28…b289`, block 148834113, digest `0x59fb…da1f`) | `evidence/live-payout-confirmed.png` | Scenes 4–5 |
| Verifier CLI PASS output | `evidence/verify-attestation.txt` | Scene 6 |
| Rehearsal tunnel-off refusal (`?demo=tunnel-off`, policy BLOCKED, signing disabled) | Playwright capture of local production build | Scenes 3c, 7 (watermarked **SIMULATED · NOT VALID ROUTING EVIDENCE**) |
| Refusal fixture notes | `evidence/refusal-notes.txt` | Scene 7 (distinguishes real `eth_call` simulations from rehearsal UI) |
| Deployment / transcript details | `evidence/bsc-testnet-deployment.json`, `evidence/routing-transcript.json`, `evidence/routing-report.md` | Scenes 4–6 |

## Accuracy constraints honoured
- No claim of on-chain anonymity; Scenes 5–6 and the end card state the transaction is public on-chain and mixnet routing protects network metadata only.
- Nym does not hide transaction contents or recipient; no such claim is made.
- Routed destinations do not directly receive the signer source IP via the mixnet; entry gateway can see the client IP (stated in Scene 3c).
- `routeDigest` is described as a commitment to the transcript, **not** cryptographic proof of mixnet traversal (Scene 4, Scene 6, end card).
- Contract validates digest and prevents reuse but does not verify Nym routing (Scene 6).
- Client-side enforcement is explicit: CSP + JS guard + tunnel checks + source-IP comparison (Scene 3c).
- No private keys, raw client IPs, or `.env` contents appear on screen. IPs shown are the redacted values already present in `evidence/live-preflight.png`.
- Rehearsal screenshots carry both an amber badge and an in-frame watermark reading **SIMULATED · NOT VALID ROUTING EVIDENCE**.
- No invented addresses, tx hashes, latency numbers, or test results. All numbers match `evidence/`.
- No claim of BscScan source verification; BscScan was not screenshotted because of a Cloudflare challenge (not bypassed).
- Testnet only (BNB Smart Chain testnet, chain ID 97). No mainnet keys or funds.

## Technical build
- Plates rendered at 1920×1080 with Playwright/Chromium from local HTML/CSS using Inter and JetBrains Mono. The intermediate render plates and temporary build directory were not committed; the shipped deliverables and source evidence are in this repository.
- VO synthesized with `edge-tts` (`en-US-AndrewNeural`, rate `-2%`, pitch `-2Hz`, WordBoundary events), scene durations 15.6 / 18.0 / 42.2 / 26.4 / 17.3 / 32.4 / 17.2 / 9.2 s (total 178.3 s).
- Original ambient underscore generated with numpy and mixed under VO; loudness normalized.
- Video rendered with ffmpeg zoompan push-ins, concatenated, captions burned in from ASS, audio muxed, then encoded to a conservative iPad-compatible profile: H.264 Main@L4.0 (1080p) / Main@L3.1 (720p), yuv420p, explicit BT.709 color tags, 1:1 SAR, `avc1` tag, `mp42` brand, AAC-LC, `+faststart` (moov before mdat).
- The demo is published on YouTube at https://youtu.be/_Wlyak_-1fc; local 1080p and 720p MP4 copies are included as backups. The hosted demo is https://quiet-treasury.vercel.app.

## Known gaps
- BscScan source verification was not performed (no explorer API key in environment); BscScan pages could not be screenshotted because of a Cloudflare challenge, which was not bypassed.
- The live payout/preflight evidence was captured in the local production build (`localhost:3100`), not on the hosted URL. The hosted demo does not include the vault owner private key.
- Hosted app screenshot in the root README is an idle-state capture, not a live preflight/payout run.
