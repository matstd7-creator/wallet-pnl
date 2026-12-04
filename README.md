# Wallet P&L

Shows whether a crypto wallet is up or down, and why. It covers every chain DeBank indexes (Ethereum, Arbitrum, Optimism, Base, zkSync Era, Scroll, Linea, Cronos, BNB, Polygon and more) and breaks the result into trading, price appreciation, airdrops, DeFi yield (per protocol, live positions) and fees (gas plus bridges).

## What's inside

| File | What it does |
|---|---|
| `index.html` | The whole app (no build step). |
| `api/zerion.js` | Server function that adds your Zerion key (recommended data source). |
| `api/debank.js` | Optional: only used if you host on Vercel with a DeBank key. |
| `vercel.json` | Optional Vercel settings. |

## Data source

**Recommended: Zerion (free key).** Add `ZERION_API_KEY` in Vercel → Settings → Environment Variables (get a free key at https://dashboard.zerion.io). The site then reads balances, live DeFi positions and history from Zerion through `api/zerion.js`, so the key stays on the server. Cronos isn't covered by Zerion.

Fallbacks, used automatically when no Zerion key is set:

By default the app reads Rabby Wallet's public API (the same DeBank data Rabby shows) straight from each visitor's browser. No key and no server are needed. That API is unofficial and rate-limited, so the app paces its requests, and a large wallet can take a few minutes. If you later want it faster and official, host it on Vercel with a DeBank Cloud key (below) and it switches over automatically.

## Free hosting on GitHub Pages (no keys)

1. Create a public GitHub repository and upload `index.html`.
2. Go to Settings → Pages → Source: "Deploy from a branch" → `main` / root → Save.
3. After about a minute the site is live at `https://<your-username>.github.io/<repo>/`.

## Optional: Vercel with your own DeBank key

1. **Get a DeBank key.** Sign up at https://cloud.debank.com, copy your AccessKey and buy some units. Each wallet analysis uses a handful of calls, plus one call per 20 transactions of history.
2. **Put the code on GitHub.** Create a new repository and upload these files, keeping the `api` folder.
3. **Import into Vercel.** Go to https://vercel.com/new, pick the repository and click Deploy. No framework or build settings are needed.
4. **Add your key.** In Vercel, open Project → Settings → Environment Variables and add:
   - `DEBANK_ACCESS_KEY` = your DeBank AccessKey
   - `APP_PASSWORD` = any password (optional, but recommended: without it, anyone who finds your URL spends your units)
5. **Redeploy** (Deployments → ⋯ → Redeploy) so the variables take effect.

Prefer the command line? Run `npm i -g vercel`, then `vercel`, then `vercel env add DEBANK_ACCESS_KEY`, then `vercel --prod`.

## Using it

- Paste an address, or click **Connect wallet** (MetaMask, Rabby, Coinbase Wallet and others).
- Share a link to a specific wallet: `https://your-site.vercel.app/#0xYourAddress`.
- Click a profit source to see the transactions behind it. Click a DeFi protocol for its positions. Click any transaction to see the cost-basis lots it used, or to fix its type. Fixes are saved in your browser.
- **History to read** controls how far back it goes, which affects DeBank unit use.

## How the numbers work

- **Total P&L** = net worth now (DeBank's total: wallet tokens plus DeFi minus debt) minus money put in (transfers in minus transfers out, valued on the day they moved). Bridges between your own chains are matched and don't count as money in or out.
- **DeFi per protocol** = worth now + taken out − put in. It's split into *yield* (extra tokens earned, valued at today's price) and *price moves* while deposited. Rebasing tokens (stETH, aTokens and similar) count as yield too.
- **Unexplained** is whatever the history can't account for, shown openly instead of hidden. Reading more history or fixing a transaction's type usually shrinks it.

Not tax or financial advice.
