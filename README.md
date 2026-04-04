# CryptoAlpha

Working **25× portfolio tracker** with live CoinGecko prices, Fear &amp; Greed, gas, multi-chain wallets (EVM · Solana · Sui), and an **Alpha assistant** chat shell (stub or your API).

## Run locally

From the repository root:

```bash
npm install --prefix cryptoalpha12
npm run dev
```

This runs Vite in `cryptoalpha12/`. For a one-off install inside the app folder: `cd cryptoalpha12 && npm install && npm run dev`.

Open the URL Vite prints (usually `http://localhost:5173`).

## Environment variables

Create `cryptoalpha12/.env` (or set the same names on Vercel):

| Variable | Purpose |
| --- | --- |
| `VITE_WALLETCONNECT_PROJECT_ID` | WalletConnect + Ledger + Uniswap Wallet in the EVM modal ([WalletConnect Cloud](https://cloud.walletconnect.com)) |
| `VITE_COINGECKO_API_KEY` | CoinGecko Demo/Pro API key |
| `VITE_COINGECKO_API_BASE` | Optional API base (e.g. Pro URL) |
| `VITE_ETHERSCAN_API_KEY` | Etherscan gas oracle (more accurate tiers) |
| `VITE_SOLANA_RPC_URL` | Custom Solana RPC instead of public mainnet |
| `VITE_ALPHA_CHAT_API_URL` | Optional. POST JSON `{ messages: { role, content }[], context }` → JSON `{ reply }` or `{ message }`. Omit to use in-app stub replies. |

Restart `npm run dev` after changing env vars.

## Deploy on Vercel

This repo is configured so **Vercel can build from the repository root** (app lives in `cryptoalpha12/`).

1. Push to GitHub.
2. [Import the project](https://vercel.com/new) on Vercel. It should pick up `vercel.json` (`buildCommand` / `outputDirectory` / `installCommand`).
3. Add the same `VITE_*` variables under **Project → Settings → Environment Variables**.
4. Deploy.

If you prefer configuring manually: **Root directory** can stay `.` with the provided `vercel.json`, or set root to `cryptoalpha12` and use framework **Vite**, build `npm run build`, output `dist`.

## Alpha assistant (chatbot)

- UI: floating **chat** button opens a slide-over panel; portfolio **context** (holding count, value label, symbols) is passed to the hook.
- **Without** `VITE_ALPHA_CHAT_API_URL`, responses are **stubs** so you can ship UI and test flows.
- **With** a backend URL, the client POSTs the conversation plus `context` for your model to use.

Next steps on the product side: define the API contract (streaming optional), auth, and rate limits.

## Stack

React, TypeScript, Vite, Tailwind CSS, wagmi + RainbowKit, Solana wallet adapter, Mysten dapp-kit, CoinGecko and other public APIs.

## Disclaimer

Market and sentiment data are for information only. Not financial advice.
