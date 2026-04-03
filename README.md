| `VITE_WALLETCONNECT_PROJECT_ID` | WalletConnect + Ledger + Uniswap Wallet in the EVM modal ([WalletConnect Cloud](https://cloud.walletconnect.com)) |
| `VITE_COINGECKO_API_KEY` | CoinGecko Demo/Pro API key |
| `VITE_COINGECKO_API_BASE` | Optional API base (e.g. Pro URL) |
| `VITE_ETHERSCAN_API_KEY` | Etherscan gas oracle (more accurate tiers) |
| `VITE_SOLANA_RPC_URL` | Custom Solana RPC instead of public mainnet |
Restart `npm run dev` after changing env vars.
## Deploy on Vercel
1. Push this repo to GitHub (repo root should contain `package.json`).
2. Import the repo in [Vercel](https://vercel.com): framework **Vite**, build `npm run build`, output **`dist`**.
3. Add the same `VITE_*` names under **Project → Settings → Environment Variables**, then **Redeploy**.
## Stack
React, TypeScript, Vite, Tailwind CSS, wagmi + RainbowKit, Solana wallet adapter, Mysten dapp-kit, CoinGecko & other public APIs.
## Disclaimer
Market and sentiment data are for information only. Not financial advice.
