# ArcPay release checklist

Status as of this audit. "Done" means it was actually executed in this environment.

## 1. Dependency audit (`bun audit`)

Before: 8 findings at the start of the previous audit (1 low `elliptic` finding disappeared when the unused polyfill plugin was removed), 7 advisories in 4 packages after that. After this pass: **5 advisories in 2 packages** (1 high, 4 moderate).

| Advisory | Package | Severity | Vulnerable range | Fixed in | Dependency path | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GHSA-mrhx-c7xc-m3w5 (CVE-2023-54404) | zod | high | < 4.6.6 | 4.6.6 | `viem > ox > abitype > zod` (optional peer); `wagmi > @wagmi/connectors > @base-org/account > @coinbase/cdp-sdk > zod` | **Fixed** via override `zod 4.6.6` |
| GHSA-w5hq-g745-h8pq (CVE-2026-41907) | uuid | moderate | < 11.1.1 | 11.1.1 | `wagmi > @wagmi/connectors > @metamask/sdk > uuid`; `@circle-fin/developer-controlled-wallets > @solana/web3.js > jayson > uuid` | **Fixed** via override `uuid 11.1.1` |
| GHSA-qr28-fpjm-wq7f (CVE-2026-118664) | decode-uri-component | high | <= 0.5.0 | 0.5.1 | `wagmi > @wagmi/connectors > @walletconnect/ethereum-provider > @walletconnect/utils > query-string > decode-uri-component` (installed 0.2.2) | **Open** |
| GHSA-vcc3-ghjq-m6fr (CVE-2026-45822) | decode-uri-component | moderate | <= 0.4.2 | 0.5.0 | same path | **Open** |
| GHSA-hqr4-qq8f-hg3x (CVE-2026-104182) | stream-json | moderate | <= 3.5.0 | 3.6.0 | `@circle-fin/developer-controlled-wallets > @solana/web3.js > jayson > stream-json` (installed 1.9.1) | **Open** |
| GHSA-mjw6-4jj6-33hc (CVE-2026-104183) | stream-json | moderate | < 3.6.0 | 3.6.0 | same path | **Open** |
| GHSA-528h-pc64-c93x (CVE-2026-71429) | stream-json | moderate | <= 3.4.0 | 3.5.0 | same path | **Open** |

### zod

- Earlier statement corrected: zod is **not** in the deployed bundle. The built JavaScript contains no Zod code. `abitype` only uses zod through its `abitype/zod` subpath, which nothing imports. The `viem > ox > abitype > zod` path is an optional peer dependency.
- The only fixed line is 4.6.6 or newer (no patched 3.x exists). `abitype` accepts `^4`, so `zod 4.6.6` is a compatible fix there.
- `@coinbase/cdp-sdk` and `@reown/appkit-wallet` (installed by wagmi for connectors ArcPay does not use) were written for zod 3. They still import cleanly with zod 4.6.6, but their runtime behaviour with zod 4 was not exercised.

### Fixes tested and rejected

- `decode-uri-component 0.5.1` is ESM-only. With it, `query-string@7` fails at runtime on Node 20 and 24 and in Bun (`decodeComponent is not a function`).
- `stream-json 3.6.0` removed the paths `jayson` imports, so `jayson` fails to load (`Cannot find module 'stream-json/streamers/StreamValues'`).
- Both overrides were reverted. Neither package is in the browser bundle (verified by searching the build). Re-check when wagmi or the Circle SDK publish updates. `wagmi 3` and `@wagmi/connectors 8` are major upgrades and were not attempted.

## 2. Explorer URL

Verified against the official Arc docs (docs.arc.io, "Connect to Arc"): the Arc Testnet explorer is `https://explorer.testnet.arc.io`. This matches the configured value, so it was **not changed**. `https://explorer.testnet.arc.io/tx/<hash>` and `/address/<address>` return HTTP 200, and `https://testnet.arcscan.app` redirects to the same explorer. Chain ID 5042002, RPC `https://rpc.testnet.arc.io` and USDC `0x3600000000000000000000000000000000000000` also match the docs.

## 3. Vercel

`vercel.json`: Vite framework, build command `npm run build`, output `dist`, SPA fallback rewrite, security headers, immutable caching for `/assets/`. No Vercel account is connected in this environment, so nothing was deployed and production routes were **not** checked on Vercel.

Steps:

1. Push to GitHub.
2. Vercel > Add New > Project > import the repo, keep the Vite preset, no environment variables.
3. Deploy.
4. Open `/`, `/create`, create a request on the production domain and open its `/pay?...` link directly, then refresh it.

## 4. Completed automated checks

- Lint: 0 warnings, 0 errors
- TypeScript (`tsc --noEmit`): pass
- Unit and render tests: 83 of 83 pass
- Production build: pass via `bun run build` and `npm run build` (the command Vercel will run); chunks 130, 115, 143 and 359 kB, no size warning
- `bun install --frozen-lockfile`: lockfile in sync
- Production preview (`vite preview`): `/`, `/create`, valid `/pay?...`, bare `/pay` and wrong-chain `/pay?...` all return the app shell
- Real-browser run on the production preview (Chromium, 360/390/768/1440px): 53 of 53 checks pass (overflow, console errors, no third-party requests, create flow, QR decodes to the exact link, clipboard, in-app navigation, refresh, new-tab open, mock wallet connect, network switch, insufficient-USDC state, keyboard focus, accessible names, reduced motion). No transaction was requested.
- Import probes of the Circle SDKs, wagmi, viem and the connector packages with the patched `zod` and `uuid`: all load
- Live read-only Arc Testnet checks: chain ID 5042002, USDC decimals 6, standard `Transfer` events

## 5. Manual checks still required

- One real payment from a funded MetaMask account on Arc Testnet: success screen, explorer link, recipient balance
- Rejecting the payment in the real MetaMask prompt, and the real "switch network" prompt
- Native share sheet on a real phone (Safari and Chrome), and scanning the QR with a real phone camera
- Real iOS and Android browsers (only a desktop browser at phone widths was tested)
- Production Vercel domain: `/`, `/create`, direct `/pay?...`, refresh on `/pay`, response headers
- Screen reader pass (NVDA, VoiceOver or TalkBack)
- Revisit the open advisories when wagmi or the Circle SDK ship patched dependencies
