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
- **Your whole picture**: native staked SOL is counted, plus gold or silver standard, savings held elsewhere, debts, and untick tokens that aren't yours.
- **Flags tokens scholars debate**: tokens CoinGecko lists under gambling, interest-based lending or prediction markets get a note.
- **One-signature payment**: USDC to the charity's wallet, plus a memo. Nisab never holds funds or keys.
- **Verifiable receipts** at `/r/<signature>`, read live from Solana, with a share card that says "Zakat given · 1448 AH" and never shows the amount.
- **Quiet by design**: Nisab never posts your gift. After paying you copy the receipt for your records, or share Nisab itself (no amount) to help others give.
- **Charity links, Blinks and a QR**: a mosque makes a donation link, a Blink page and a printable QR at [/give](https://nisab-kappa.vercel.app/give). "Pay my exact zakat" scans the donor's wallet and builds the right payment.
- **Our own Blink page** at [/blink](https://nisab-kappa.vercel.app/blink): renders the Solana Action, runs the spec checks (actions.json, metadata, `X-Action-Version`, `X-Blockchain-Ids`, CORS), signs and sends. It works without dial.to, which Dialect has paused.
- **Test / Real switch everywhere**: the app, the payment, charity links and Blinks all run on devnet with free test SOL. Nothing real moves until you switch.
- **Hijri dates and a hawl reminder**: Google Calendar or Apple/Outlook (.ics), one lunar year after you pay.
- **On your phone**: responsive down to 360 px, installs to the home screen, and connects Android and Seeker wallets through Solana Mobile Wallet Adapter.
- **Docs** written in MDX at [/docs](https://nisab-kappa.vercel.app/docs).

| Blink page (works without dial.to) | Verifiable receipt | On a phone |
| --- | --- | --- |
| ![Blink](docs/screenshots/blink.png) | ![Receipt](docs/screenshots/receipt.png) | ![Mobile](docs/screenshots/mobile.png) |

## How to test it

1. **No wallet**: open the [example](https://nisab-kappa.vercel.app/app?wallet=example), follow the guide, press **Walk through the payment**.
2. **Any wallet, read-only**: paste a Solana address into the [app](https://nisab-kappa.vercel.app/app).
3. **Test payment**: in Phantom, Settings → Developer Settings → Testnet Mode (devnet). Get free SOL at [faucet.solana.com](https://faucet.solana.com). In Nisab, switch the header to **Test**, connect, and pay.
4. **Blink**: open the [test Blink](https://nisab-kappa.vercel.app/blink) with your wallet on devnet and press **$1**. Or make your own at [/give](https://nisab-kappa.vercel.app/give) (choose **Test**), then open its Blink link.
5. **Staked SOL**: weigh [this staking wallet](https://nisab-kappa.vercel.app/app?wallet=HMY86WoQJUvvgGa4UrketVDFPZdK8gZy5BRorUh4jgTB): it holds almost no liquid SOL, and Nisab finds its stake account.

## On-chain evidence

| What | Link |
| --- | --- |
| Live mainnet read of a 150-token wallet | [Scan result](https://nisab-kappa.vercel.app/app?wallet=86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY) |
| Zakat payment made through the app (devnet, signed in Phantom), memo `Nisab zakat 1448 AH · $1.00 · to Nisab test fund (devnet)` | [Nisab receipt](https://nisab-kappa.vercel.app/r/4MzVSmZb2hD6vKRtjkDMkinrfhhK1Vc24mKMgmse2Mnbh4s83SN6UpoDCko9h5YaXNDtUNPG6cfYEfX9QHA5j6ZY?net=devnet) · [Solana Explorer](https://explorer.solana.com/tx/4MzVSmZb2hD6vKRtjkDMkinrfhhK1Vc24mKMgmse2Mnbh4s83SN6UpoDCko9h5YaXNDtUNPG6cfYEfX9QHA5j6ZY?cluster=devnet) |
| Earlier payment from the same wallet | [Nisab receipt](https://nisab-kappa.vercel.app/r/2iYzESYhBpddiqTJAQWndWvz8a8inUXwEai9SYBPz4ipCjSp4THMoJmwixDeMQM5eu94MBmhqz5M7SzrP6JrHGeK?net=devnet) · [Solana Explorer](https://explorer.solana.com/tx/2iYzESYhBpddiqTJAQWndWvz8a8inUXwEai9SYBPz4ipCjSp4THMoJmwixDeMQM5eu94MBmhqz5M7SzrP6JrHGeK?cluster=devnet) |
| Receipt share card (no amount shown) | [opengraph-image](https://nisab-kappa.vercel.app/r/4MzVSmZb2hD6vKRtjkDMkinrfhhK1Vc24mKMgmse2Mnbh4s83SN6UpoDCko9h5YaXNDtUNPG6cfYEfX9QHA5j6ZY/opengraph-image) |
| Blink action metadata, mainnet and devnet | [mainnet](https://nisab-kappa.vercel.app/api/actions/give?to=9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ&name=Test%20Fund) · [devnet](https://nisab-kappa.vercel.app/api/actions/give?to=9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ&name=Test%20Fund&net=devnet) · [rendered](https://nisab-kappa.vercel.app/blink) |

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
| Wallets | Solana Wallet Adapter (Wallet Standard: Phantom, Solflare, Backpack…; Mobile Wallet Adapter on Android) |
| Blinks | `@solana/actions`, plus our own Blink page |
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
                          │          │ /blink (Blink page)      │
                          │          │ /api/rpc (keyed proxy)   │
                          │          └──────────────────────────┘
                          ▼
            USDC + memo → charity wallet ──► /r/<signature> receipt, read from chain
```

The server only reads and quotes. The zakat maths (nisab, debts, gold or silver) runs in the browser, so changes are instant. Payments are built in the browser and signed in the user's wallet; the Blink returns unsigned transactions only. There is no database.

## Track alignment

- **Consumer Apps**: a real yearly need for a large audience, made into one answer and one tap, usable on any phone with no sign-up.
- **CoinGecko API**: load-bearing, not decorative. On-chain long-tail prices and liquidity decide the honest value; exchange rates give the nisab and local currency; categories drive the review flags.
- **Solana**: wallet reads across SPL, Token-2022 and native stake accounts, USDC payments with the Memo program as the zakat record, verifiable receipts, and Blinks for charities on mainnet and devnet.

## Roadmap

Shipped during the hackathon from the first roadmap: native staked SOL, Blinks that work without dial.to, a test (devnet) Blink, charity QR codes, and the mobile install with Mobile Wallet Adapter.

Next:

- LP positions and lending deposits read straight from the protocols.
- Charity directory with verified zakat-eligible wallets (verification needs real organisations, so it isn't faked here).
- Hawl tracking: remember the date your wealth first crossed the nisab, from wallet history.
- Several wallets weighed together as one person's wealth.
- Other chains through CoinGecko's on-chain networks (Base, BNB Chain).

## Team

- **Hammed Ali Oyeleye**: design, product and full-stack build. [GitHub](https://github.com/Alike001)

## Acknowledgements

Price, liquidity, gold, silver and currency data by [CoinGecko](https://www.coingecko.com/en/api). Exit quotes by [Jupiter](https://jup.ag). Nisab is a calculator, not a fatwa.

## License

[MIT](LICENSE)
