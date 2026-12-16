# Quiet Treasury — Demo Video Package

**Watch online:** https://youtu.be/_Wlyak_-1fc (YouTube, title: *Quiet treasury demo*)  
**Hosted demo:** https://quiet-treasury.vercel.app

**Finished video:** [`quiet-treasury-demo.mp4`](./quiet-treasury-demo.mp4) — **2:58.3**, 1920×1080 (16:9), 30 fps, H.264 **Main@L4.0** yuv420p (BT.709, `avc1`, `mp42` brand) + AAC-LC 48 kHz stereo, `+faststart` — encoded for broad iPad/Safari/QuickTime compatibility.

**720p compatibility copy:** [`quiet-treasury-demo-720p.mp4`](./quiet-treasury-demo-720p.mp4) — 1280×720, H.264 Main@L3.1 + AAC-LC 44.1 kHz stereo, `+faststart` (smaller download, guaranteed on older iPads). Both MP4s are local backups of the YouTube upload.

[![Watch the demo on YouTube](./quiet-treasury-thumbnail.jpg)](https://youtu.be/_Wlyak_-1fc)

The security mechanism is the centrepiece: a live **CSP canary** proves direct RPC is blocked before signing, and a **fail-closed signing gate** refuses to sign on routing failure. The real BSC testnet payout is the proof.

## Files

| File | Purpose |
|---|---|
| `quiet-treasury-demo.mp4` | Finished 1080p video with natural English VO, original subtle ambient music, burned-in synchronized captions |
| `quiet-treasury-demo-720p.mp4` | 720p compatibility copy (Main@L3.1, 44.1 kHz AAC) for older iPads or slow connections |
| `quiet-treasury-demo.srt` | Synchronized caption sidecar (63 cues, word-boundary timed) |
| `quiet-treasury-thumbnail.png` / `.jpg` | 1920×1080 thumbnail |
| `voiceover-script.md` | Full narration script with scene timings |
| `storyboard.md` | Timestamped storyboard and evidence-status map |
| `on-screen-text-and-transitions.md` | Visual system, on-screen text, labels, transitions |
| `production-notes.md` | Source evidence table, accuracy checklist, build notes, gaps |

## Evidence & labelling

- **Live evidence** (green badge): `evidence/live-preflight.png`, `evidence/live-payout-confirmed.png`, and exact `evidence/verify-attestation.txt` verifier CLI output from BSC testnet payout #2 (`0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289`). The live preflight/payout capture was made in the local production build (`localhost:3100`), not on the hosted URL.
- **Rehearsal screenshots** (Scenes 3c and 7) carry both an amber **SIMULATED · NOT VALID ROUTING EVIDENCE** badge and an in-frame striped watermark. They are not presented as live routing evidence.
- No on-chain anonymity is claimed; the route digest is a client-signed transcript commitment, not proof of mixnet traversal; the contract validates the digest and prevents reuse but does not verify Nym routing. See `production-notes.md`.
- BscScan source verification was **not** performed (no explorer API key; Cloudflare challenge not bypassed).
