# Nisab

**Zakat for your Solana wallet, valued honestly: every token priced by CoinGecko, counted at what it could actually sell for, paid in one signature.**

**[Try it live → nisab-kappa.vercel.app](https://nisab-kappa.vercel.app)** · **[Try the example, no wallet needed →](https://nisab-kappa.vercel.app/app?wallet=example)** · **Demo video: TODO**

![Nisab landing page](docs/screenshots/landing.png)

*Built for Long Tail (CoinGecko API × Superteam), 2026: Consumer Apps track. Data: CoinGecko API. Chain: Solana.*

---

## The problem

About 2 billion Muslims are asked to pay **zakat** every lunar year: 2.5% of their savings, once they hold more than the **nisab** (the value of 85 g of gold). More and more of those savings sit on Solana, spread over dozens of tokens. Zakat guides ([zakat.org](https://www.zakat.org/), [IslamicFinanceGuru](https://www.islamicfinanceguru.com/), [Musaffa](https://academy.musaffa.com/)) agree crypto is zakatable at market value, and none of them say how to value a token you can't sell. Calculators are blank forms where you type every coin by hand. And wallets show *amount × last price*, so a $5,000 memecoin in a $3,000 pool is counted as $5,000 of wealth.

A real public wallet, scanned with Nisab today:

| | |
| --- | --- |
| Wallet app shows | $12,708,801 |
| Could actually be sold for | **$118,996** |
| Zakat on the screen value | $317,720 |
| **Zakat, honestly** | **$2,975** |

150 tokens: 113 have no market at all, and airdrops worth millions on screen have no buyers. [Scan it yourself](https://nisab-kappa.vercel.app/app?wallet=86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY).

## The solution

Nisab reads every token in a Solana wallet, prices each one with CoinGecko's on-chain data, and asks Jupiter what selling all of it would really return. It weighs the result against today's gold or silver nisab in your own currency, and gives one answer: *you owe this much*. One signature then sends that amount in USDC straight to a charity, with a zakat memo on Solana and a receipt link anyone can verify.

![A real wallet weighed by Nisab](docs/screenshots/real-wallet.png)

## What's in it

- **Example wallet with no wallet needed**: made-up holdings with live prices, a 3-step guide, and a walk-through of the payment.
- **Honest valuation**: every token is marked Sellable, Thin, No buyers or No market, with a one-line reason.
- **Live nisab**: gold and silver from CoinGecko, in 45+ currencies (naira, ringgit, rupiah, pound, riyal…).
- **Your whole picture**: gold or silver standard, savings held elsewhere, debts, untick tokens that aren't yours.
- **Flags tokens scholars debate**: tokens CoinGecko lists under gambling, interest-based lending or prediction markets get a note.
- **One-signature payment**: USDC to the charity's wallet, plus a memo. Nisab never holds funds or keys.
- **Verifiable receipts** at `/r/<signature>`, read live from Solana.
- **Charity links and a Solana Blink**: "Pay my exact zakat" scans the donor's wallet and builds the right payment, inside X or any Blink-aware wallet.
- **Test / Real switch**: try everything on devnet with free test SOL. Nothing real moves until you switch.
- **Hijri dates and a hawl reminder**: a calendar file for one lunar year after you pay.
- **Docs** written in MDX at [/docs](https://nisab-kappa.vercel.app/docs).

## How to test it

1. **No wallet**: open the [example](https://nisab-kappa.vercel.app/app?wallet=example), follow the guide, press **Walk through the payment**.
2. **Any wallet, read-only**: paste a Solana address into the [app](https://nisab-kappa.vercel.app/app).
3. **Test payment**: in Phantom, Settings → Developer Settings → Testnet Mode (devnet). Get free SOL at [faucet.solana.com](https://faucet.solana.com). In Nisab, switch the header to **Test**, connect, and pay.
4. **Blink**: open [this Blink on dial.to](https://dial.to/?action=solana-action:https://nisab-kappa.vercel.app/api/actions/give?to=9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ%26name=Test%20Fund).

## On-chain evidence

| What | Link |
| --- | --- |
| Live mainnet read of a 150-token wallet | [Scan result](https://nisab-kappa.vercel.app/app?wallet=86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY) |
| Zakat payment made through the app (devnet, wallet-signed in Phantom) | [Nisab receipt](https://nisab-kappa.vercel.app/r/2iYzESYhBpddiqTJAQWndWvz8a8inUXwEai9SYBPz4ipCjSp4THMoJmwixDeMQM5eu94MBmhqz5M7SzrP6JrHGeK?net=devnet) · [Solana Explorer](https://explorer.solana.com/tx/2iYzESYhBpddiqTJAQWndWvz8a8inUXwEai9SYBPz4ipCjSp4THMoJmwixDeMQM5eu94MBmhqz5M7SzrP6JrHGeK?cluster=devnet) |
| Blink action metadata | [/api/actions/give](https://nisab-kappa.vercel.app/api/actions/give?to=9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ&name=Test%20Fund) |

## Quick start

```bash
git clone https://github.com/Alike001/nisab.git
cd nisab
pnpm install
cp .env.example .env.local
pnpm dev
```

Then open [localhost:3000](http://localhost:3000). You need Node 20+, [pnpm](https://pnpm.io/installation) and a free [CoinGecko Demo API key](https://www.coingecko.com/en/api) in `.env.local`:

| Variable | Needed for |
| --- | --- |
| `COINGECKO_API_KEY` | Token prices (server-only) |
| `COINGECKO_PLAN` | `demo` or `pro` (switches host and header) |
| `SOLANA_RPC_URL` | Reading mainnet wallets; a free [Helius](https://dashboard.helius.dev) key works (server-only) |
| `NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL` | Test mode (default public devnet) |
| `NEXT_PUBLIC_SITE_URL` | Absolute links in the Blink |

## How the CoinGecko API is used

| Endpoint | Used for |
| --- | --- |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Price, pool reserve, last trade, logo and coin id for every token in the wallet, batched |
| `/exchange_rates` | Gold and silver prices for the nisab, and 45+ fiat currencies |
| `/coins/{id}` | Categories, to flag gambling, lending and prediction-market tokens |
| `/onchain/networks/solana/trending_pools` | Picks a real thin-liquidity token for the example wallet |

The key never leaves the server. Responses are cached in memory (rates 5 min, tokens 1 min, categories 24 h), and the last good answer is served if a call fails.

## Stack

| Layer | Technology |
| --- | --- |
| Market data | **CoinGecko API** (on-chain DEX data, exchange rates, categories) |
| Chain | **Solana**: web3.js, SPL Token + Token-2022, Memo program, USDC |
| Wallets | Solana Wallet Adapter (Wallet Standard: Phantom, Solflare, Backpack…) |
| Blinks | `@solana/actions` |
| Exit quotes | Jupiter quote API |
| App | Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript, MDX |
| Hosting | Vercel |

## How it works

```
 Browser                              Nisab server (Next.js)                 Outside
┌──────────────────────┐   address   ┌──────────────────────────┐  balances ┌─────────────────┐
│ Landing · App · Docs │────────────►│ /api/scan                │◄─────────►│ Solana RPC      │
│                      │◄────────────│  1. read every balance   │  prices   ├─────────────────┤
│ Test / Real switch   │   report    │  2. price + liquidity    │◄─────────►│ CoinGecko API   │
│                      │             │  3. full-sale quote      │  quotes   ├─────────────────┤
│ Wallet signs tx ─────┼──┐          │  4. status + reason      │◄─────────►│ Jupiter         │
└──────────────────────┘  │          ├──────────────────────────┤           └─────────────────┘
                          │          │ /api/actions/give (Blink)│
                          │          │ /api/rpc (keyed proxy)   │
                          │          └──────────────────────────┘
                          ▼
            USDC + memo → charity wallet ──► /r/<signature> receipt, read from chain
```

The server only reads and quotes. The zakat maths (nisab, debts, gold or silver) runs in the browser, so changes are instant. Payments are built in the browser and signed in the user's wallet; the Blink returns unsigned transactions only. There is no database.

## Track alignment

- **Consumer Apps**: a real yearly need for a large audience, made into one answer and one tap, usable on any phone with no sign-up.
- **CoinGecko API**: load-bearing, not decorative. On-chain long-tail prices and liquidity decide the honest value; exchange rates give the nisab and local currency; categories drive the review flags.
- **Solana**: wallet reads across SPL and Token-2022, USDC payments with the Memo program as the zakat record, verifiable receipts, and a Blink for charities.

## Roadmap

- Read staked SOL, liquid-staking tokens and LP positions directly.
- Charity directory with verified zakat-eligible wallets.
- Hawl tracking: remember the date your wealth first crossed the nisab, from wallet history.
- Other chains through CoinGecko's on-chain networks (Base, BNB Chain).
- A Seeker / Solana Mobile build.

## Team

- **Hammed Ali Oyeleye**: design, product and full-stack build. [GitHub](https://github.com/Alike001)

## Acknowledgements

Price, liquidity, gold, silver and currency data by [CoinGecko](https://www.coingecko.com/en/api). Exit quotes by [Jupiter](https://jup.ag). Nisab is a calculator, not a fatwa.

## License

[MIT](LICENSE)
