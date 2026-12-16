# Evidence directory

This directory contains **real** outputs captured from the deployed app and contracts on BSC testnet (chain 97). No addresses, tx hashes, latency numbers, or screenshots are fabricated.

## Captured files (2026-12-16)

- `bsc-testnet-deployment.json` — copy of `contracts/deployments/bsc-testnet.json` with real addresses/tx hashes.
- `routing-report.md` / `routing-report.json` — downloaded from a **live** (not rehearsal) app run; `"simulated": false`, `"mode": "live"`.
- `routing-transcript.json` — live transcript with `"simulated": false` and the digest committed in the payout tx.
- `verify-attestation.txt` — output of `node scripts/verify-attestation.mjs --tx 0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289 --transcript routing-transcript.json` showing `PASS`.
- `direct-baseline.json` — output of `npm run baseline:direct` (clearnet RPC latency only; **not** routing evidence).
- `refusal-notes.txt` — on-chain `eth_call` simulations of `executePayout` with a reused digest and a zero digest (both revert) plus the Playwright/e2e refusal coverage list. No transaction was sent for these simulations.
- `live-preflight.png` — screenshot of the live production console after preflight passed (CSP canary blocked, tunnel ready, IPs differ).
- `live-payout-confirmed.png` — screenshot after the live payout confirmed and on-chain attestation verification passed.

## Live payout details

- Vault: `0x7aeD68B9E53b5106eF864De7471947BA6F915De5`
- Token: `0x3f2c376413F9C7fB66d0C24959a57C4B4EB38A71`
- Tx: `0x0d2808d2df24df99fe34ce29f9c064a9b54f09cbebcf839fb1dddbd88736b289` (block `148834113`, payoutId `2`)
- Recipient: `0x000000000000000000000000000000000000dEaD`, amount: 125 qUSD
- routeDigest: `0x59fb1b023978824b17c5ab25867f798b142aaac63ccedcf9a627f66f550bda1f`
- An earlier live payout (#1, tx `0x2f4770eed6dce7ebfaa2df4cfb2f6fbe3a63776977180880e184efe7372c2c65`) also confirmed on-chain; the saved report/transcript correspond to payout #2.

## Verification notes

- Confirmed no raw client IP, private key, or `.env` contents appear in these files. Report IPs are masked to `x` in the last octet; the transcript stores only salted hashes.
- The tx exists on BSC testnet and the `PayoutExecuted` event's `routeDigest` matches the transcript (`verify-attestation.txt`).
- Rehearsal/simulated outputs remain clearly labeled and are not presented as live routing evidence.
- BscScan source verification was not performed (no explorer API key available in this environment); both deployed addresses have bytecode present via RPC.
- The saved live run was captured in the local production build (`localhost:3100`), not on the hosted URL. The hosted demo is https://quiet-treasury.vercel.app; the idle-state screenshot at `../docs/assets/hosted-console.png` was captured from that URL on 2026-12-16 after commit `cd6c7c8` and is not a live preflight/payout run.
- `../docs/assets/csp-canary.gif` and `../docs/assets/fail-closed.gif` are clips from the demo video (published at https://youtu.be/_Wlyak_-1fc). The first shows the real live evidence scene; the second shows the watermarked simulated rehearsal refusal fixture and is not valid routing evidence.
