# CryptoAlpha

Working **25× portfolio tracker** with live CoinGecko prices, Fear &amp; Greed, gas, multi-chain wallets (EVM · Solana · Sui), and an **Alpha assistant** powered by **OpenAI** on Vercel (`/api/chat`).

## Run locally

Install **both** the app and the serverless dependencies (repo root holds `openai` for `api/chat.ts`):

```bash
npm install
npm install --prefix cryptoalpha12
npm run dev
```

Open Vite’s URL (usually `http://localhost:5173`).

### Alpha chat with OpenAI locally

Production uses **`/api/chat`** on the same domain. Vite proxies **`/api/chat` → `http://127.0.0.1:3000`**.

1. Copy `.env.example` to **`.env`** in the repo root and set **`OPENAI_API_KEY`** (see [OpenAI API keys](https://platform.openai.com/api-keys)).
2. In one terminal: **`npx vercel dev --listen 3000`** from the repo root (serves `api/chat`).
3. In another: **`npm run dev`** (Vite on 5173; chat calls hit the proxy).

Alternatively, set **`VITE_ALPHA_CHAT_API_URL`** in `cryptoalpha12/.env` to any reachable chat URL (including a preview deployment).

## Environment variables

Create `cryptoalpha12/.env` (or set the same names on Vercel):

| Variable | Purpose |
| --- | --- |
| `VITE_WALLETCONNECT_PROJECT_ID` | WalletConnect + Ledger + Uniswap Wallet in the EVM modal ([WalletConnect Cloud](https://cloud.walletconnect.com)) |
| `VITE_COINGECKO_API_KEY` | CoinGecko Demo/Pro API key |
| `VITE_COINGECKO_API_BASE` | Optional API base (e.g. Pro URL) |
| `VITE_ETHERSCAN_API_KEY` | Etherscan gas oracle (more accurate tiers) |
| `VITE_SOLANA_RPC_URL` | Custom Solana RPC instead of public mainnet |
| `VITE_ALPHA_CHAT_API_URL` | Optional. Override chat endpoint. Default in **production** is **`/api/chat`** (Vercel function). |

**Vercel (server — not `VITE_*`)** — add in **Project → Settings → Environment Variables**:

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Required for Alpha chat. [Create a secret key](https://platform.openai.com/api-keys). Never commit it. |
| `OPENAI_MODEL` | Optional. Default **`gpt-4o-mini`**. |

Restart `npm run dev` after changing `cryptoalpha12/.env`. Redeploy Vercel after changing server env vars.

## Deploy on Vercel

This repo is configured so **Vercel can build from the repository root** (app lives in `cryptoalpha12/`).

1. Push to GitHub.
2. [Import the project](https://vercel.com/new) on Vercel. It should pick up `vercel.json` (`buildCommand` / `outputDirectory` / `installCommand`).
3. Add **`OPENAI_API_KEY`** (and optional **`OPENAI_MODEL`**) plus your **`VITE_*`** frontend variables.
4. Deploy.

If you prefer configuring manually: **Root directory** can stay `.` with the provided `vercel.json`, or set root to `cryptoalpha12` and use framework **Vite**, build `npm run build`, output `dist` — but then you must host **`/api/chat`** elsewhere or merge the API into that project.

## Alpha assistant (OpenAI + Vercel)

- **Route:** `api/chat.ts` → **`POST /api/chat`**. Request body: `{ messages: { role: "user" \| "assistant", content: string }[], context }` where `context` includes portfolio aggregates, up to 20 **holdings** lines (value, cost, P/L, multi, price source), Fear & Greed, gas, market overview rows, trending symbols, and feed health notes. Response: **`{ reply: string }`** or **`{ error: string }`** on failure.
- **Client:** In production, calls **`/api/chat`** unless **`VITE_ALPHA_CHAT_API_URL`** is set. If neither works (e.g. local Vite without `vercel dev`), the app falls back to **stub** replies.
- **Security:** The API key stays on the server. Consider rate limiting and auth before exposing widely.

Next product steps: streaming responses, user auth, and usage limits.

## Stack

React, TypeScript, Vite, Tailwind CSS, wagmi + RainbowKit, Solana wallet adapter, Mysten dapp-kit, CoinGecko and other public APIs.

## Disclaimer

Market and sentiment data are for information only. Not financial advice.
