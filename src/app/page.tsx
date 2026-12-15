import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import Attribution from "@/components/Attribution";
import LiveNisab from "@/components/LiveNisab";
import HeroScale from "@/components/HeroScale";

/* A real, public wallet (Solana co-founder's), scanned through Nisab on 15 Dec 2026. */
const CASE = {
  address: "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY",
  screen: 12_708_801,
  honest: 118_996,
  tokens: 150,
  noMarket: 113,
};
const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

const PROBLEMS = [
  {
    n: "01",
    title: "Wallets show a price, not what you could sell for",
    body: "A wallet multiplies amount × last price. For a small token, the pool behind that price might hold a few thousand dollars. A $5,000 memecoin sitting in a $3,000 pool is not $5,000 of wealth, but every zakat calculator would charge you 2.5% on it.",
  },
  {
    n: "02",
    title: "Zakat guides stop at “use the market value”",
    body: "Zakat guides from zakat.org, IslamicFinanceGuru and Musaffa agree crypto is zakatable at its value on the due date. None say how to value a token you can't actually sell, an airdrop with no buyers, or a pool that would collapse on a full sale.",
  },
  {
    n: "03",
    title: "Calculators are blank forms",
    body: "Today you type every coin and price into a form by hand, convert the nisab from gold yourself, then send money with no record that it was zakat. For a wallet with 150 tokens, nobody does it properly.",
  },
];

const STEPS = [
  { t: "Read", d: "Every balance in the wallet, straight from Solana: SOL, stablecoins, memecoins, Token-2022. No sign-up, nothing to type." },
  { t: "Price", d: "CoinGecko prices each token, including long-tail tokens most apps can't, with pool liquidity and last-trade time." },
  { t: "Be honest", d: "For every position, Nisab asks Solana's DEX routes what selling all of it would really return. Dead and unsellable tokens count as zero." },
  { t: "Weigh", d: "The total is weighed against today's nisab: 85 g of gold (or 595 g of silver), live, in your own currency." },
  { t: "Pay", d: "One signature sends your zakat in USDC to a charity's wallet, with a memo on Solana and a receipt link anyone can check." },
];

const FEATURES = [
  { t: "Honest valuation", d: "Live exit quotes from Jupiter, and CoinGecko pool liquidity as a fallback. You see the screen value and the real one side by side." },
  { t: "Every token priced", d: "CoinGecko's on-chain data covers the long tail: new memecoins, pump.fun tokens, Token-2022. Not only the top 100." },
  { t: "A reason for every number", d: "Each token is marked Sellable, Thin, No buyers or No market, with a plain sentence saying why." },
  { t: "Live gold and silver nisab", d: "Gold and silver prices from CoinGecko, turned into today's nisab. Switch between the gold and silver standard." },
  { t: "Your currency", d: "Naira, ringgit, rupiah, pound, riyal and 40+ more, from CoinGecko exchange rates. Guessed from your device, changeable." },
  { t: "Your whole picture", d: "Weigh several wallets together against one nisab. Staked SOL is counted. Add cash or gold held elsewhere, subtract debts due now, untick what isn't yours." },
  { t: "Flags what scholars debate", d: "Tokens CoinGecko lists under gambling, interest-based lending or prediction markets get a note, so you can check before counting them." },
  { t: "Pay in one signature", d: "USDC goes from your wallet straight to the charity's. Nisab never holds funds or keys." },
  { t: "Receipts anyone can verify", d: "Every payment gets a public link read live from Solana. Its share card says “Zakat given”, never the amount or your balance." },
  { t: "Links, Blinks and a QR for charities", d: "A mosque or fund makes a donation link, a Blink and a printable QR in 30 seconds, plus a page listing every gift received, read live from Solana." },
  { t: "Hijri dates and a yearly reminder", d: "Dates in the Islamic calendar, and a Google or Apple calendar reminder one lunar year (hawl) after you pay." },
  { t: "Test mode, everywhere", d: "Try the app, the payment and the Blink on devnet. No test wallet? One tap gives you a free one with test SOL. Nothing real moves until you switch to Real." },
  { t: "A statement for your records", d: "Save the result as a one-page PDF: date in both calendars, wallets, nisab, net wealth and zakat due." },
  { t: "On your phone", d: "Works in any mobile browser, installs to your home screen, and connects Android and Seeker wallets through Solana Mobile Wallet Adapter." },
];

const FAQ = [
  { q: "Is this a fatwa?", a: "No. Nisab is a calculator. It follows the common method (2.5% of net zakatable wealth held above the nisab for a lunar year) and leaves the choices scholars differ on to you: gold or silver, debts, screen or sale value. Ask a scholar you trust when unsure." },
  { q: "Why does Nisab count less than my wallet shows?", a: "Because part of what your wallet shows can't be turned into money. Nisab counts what a full sale would return today. You can switch to screen price in one tap if you prefer it." },
  { q: "Does Nisab hold my money or see my keys?", a: "Never. Reading a wallet needs only its public address. Payments are signed in your own wallet and go directly to the charity's address." },
  { q: "Do I need a wallet to try it?", a: "No. The example wallet shows the whole flow, payment included, without connecting anything. When you're ready, use Test mode with free devnet SOL, then Real." },
  { q: "What isn't covered yet?", a: "Staked SOL is counted. LP positions and lending deposits aren't read yet; add them under “held elsewhere”. NFTs aren't counted. Only Solana wallets for now." },
  { q: "Which token do I pay with?", a: "USDC on Solana (1 USDC = $1), whatever you hold and whatever currency you view Nisab in, so the charity receives a steady amount. Short of USDC? Nisab tells you before you sign; swap some SOL to USDC in your wallet first. Test mode uses free devnet SOL." },
  { q: "Is it free?", a: "Yes. No account, no fee on payments, no database of your wallets. The code is open source." },
];

export default function Landing() {
  return (
    <div className="relative z-10 flex min-h-screen flex-col overflow-x-clip">
      <SiteHeader />

      {/* ---------- hero ---------- */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-14 pt-10 md:grid-cols-[1.2fr_1fr] md:pt-20">
        <div className="rise min-w-0">
          <p className="mb-5 text-xs uppercase tracking-[.2em] text-gold">Zakat for Solana wallets · powered by CoinGecko</p>
          <h1 className="font-serif text-[2.7rem] leading-[1.02] tracking-tight sm:text-6xl md:text-[4.4rem]">
            What does your wallet <em className="text-green">really</em> owe?
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
            Muslims pay <b className="text-ink">zakat</b>, 2.5% of their savings each year, once they hold more than the <b className="text-ink">nisab</b>
            {" "}(the value of 85 g of gold). For crypto, nobody could tell you how much that is. Nisab reads your Solana wallet, prices every token with
            CoinGecko, counts only what you could actually sell, and lets you pay a charity in one signature.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/app?wallet=example" className="ink-btn rounded-full px-7 py-3.5 text-center font-medium">Try the example, no wallet →</Link>
            <Link href="/app" className="ghost-btn rounded-full px-7 py-3.5 text-center font-medium">Weigh my wallet</Link>
          </div>
          <p className="mt-4 text-sm text-ink-2">Free · no sign-up · works on any phone · <Link href="/docs" className="underline decoration-gold underline-offset-4">read the guide</Link></p>
        </div>

        <HeroScale />
      </section>

      <LiveNisab />

      {/* ---------- the case: a real wallet ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5 pt-14">
        <figure className="rise rounded-3xl border border-ink bg-white/60 p-6 shadow-[6px_6px_0_var(--ink)] md:p-8">
          <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[.18em] text-ink-2">
            <span>A real public wallet, scanned with Nisab · 15 Dec 2026</span>
            <span className="num">{CASE.address.slice(0, 4)}…{CASE.address.slice(-4)} · {CASE.tokens} tokens</span>
          </figcaption>
          <dl className="mt-6 grid gap-6 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <dt className="text-sm text-ink-2">Wallet app says</dt>
              <dd className="num mt-1 text-2xl text-ink-2 line-through decoration-rust/70 md:text-3xl">{usd(CASE.screen)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Could actually sell for</dt>
              <dd className="num mt-1 text-2xl font-semibold text-green md:text-3xl">{usd(CASE.honest)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Zakat on the screen value</dt>
              <dd className="num mt-1 text-2xl text-rust md:text-3xl">{usd(CASE.screen * 0.025)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium">Zakat, honestly</dt>
              <dd className="num mt-1 text-3xl font-semibold md:text-4xl">{usd(CASE.honest * 0.025)}</dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-dashed border-rule pt-4 text-sm leading-relaxed text-ink-2">
            {CASE.noMarket} of its {CASE.tokens} tokens have no market at all, and airdrops worth millions on screen have no buyers. Paying 2.5% of the screen value would mean
            paying {Math.round(CASE.screen / CASE.honest)}× too much.{" "}
            <Link href={`/app?wallet=${CASE.address}&net=mainnet`} className="font-medium text-ink underline decoration-gold underline-offset-4">Scan it again, live →</Link>
          </p>
        </figure>
      </section>

      {/* ---------- problem ---------- */}
      <section id="problem" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20">
        <p className="text-xs uppercase tracking-[.2em] text-gold">The problem</p>
        <h2 className="mt-3 max-w-3xl font-serif text-4xl leading-tight tracking-tight md:text-5xl">
          Zakat on crypto is a yearly duty for millions of people, and there is no honest way to work it out.
        </h2>
        <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-2">
          About 2 billion Muslims are asked to pay zakat every lunar year. Many now hold their savings on Solana, in dozens of tokens, and pay too much, too little, or nothing, because the tools stop at the top coins.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PROBLEMS.map((p) => (
            <article key={p.n} className="rounded-2xl border border-rule bg-white/30 p-6">
              <span className="num text-sm text-rust">{p.n}</span>
              <h3 className="mt-2 font-serif text-xl leading-snug">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{p.body}</p>
            </article>
          ))}
        </div>
        <div className="mt-8 rounded-2xl bg-ink p-6 text-paper md:flex md:items-center md:justify-between md:gap-8 md:p-8">
          <p className="max-w-2xl font-serif text-2xl leading-snug">
            Nisab gives one clear answer, <em className="text-[#e0b04a]">“you owe this much”</em>, that you can check line by line and pay on the spot.
          </p>
          <Link href="/app?wallet=example" className="mt-5 inline-block shrink-0 rounded-full bg-paper px-6 py-3 font-medium text-ink md:mt-0">See it on the example</Link>
        </div>
      </section>

      {/* ---------- how it works ---------- */}
      <section id="how" className="border-y border-rule bg-paper-2/60">
        <div className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20">
          <p className="text-xs uppercase tracking-[.2em] text-gold">How it works</p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight md:text-5xl">Five steps, about ten seconds.</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.t} className="relative rounded-2xl border border-rule bg-paper p-5">
                <span className="num grid h-8 w-8 place-items-center rounded-full border border-ink text-sm">{i + 1}</span>
                <p className="mt-4 font-serif text-xl">{s.t}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-rule bg-paper p-6">
              <p className="font-serif text-xl">What “honest value” means, on one token</p>
              <table className="mt-4 w-full text-sm">
                <tbody className="[&_td]:py-2 [&_tr]:border-b [&_tr]:border-dashed [&_tr]:border-rule">
                  <tr><td className="text-ink-2">You hold</td><td className="num text-right">266,405,352 tokens</td></tr>
                  <tr><td className="text-ink-2">Price × amount</td><td className="num text-right">$3,000</td></tr>
                  <tr><td className="text-ink-2">Liquidity in its pool</td><td className="num text-right">$4,108</td></tr>
                  <tr><td className="text-ink-2">Best route for selling all of it</td><td className="num text-right font-semibold text-green">$1,646</td></tr>
                </tbody>
              </table>
              <p className="mt-3 text-xs text-ink-2">A thin token from the example wallet, scanned 15 Dec 2026. Selling it all moves the price 45%, so Nisab counts $1,646, not $3,000.</p>
            </div>
            <div className="rounded-2xl border border-rule bg-paper p-6">
              <p className="font-serif text-xl">The maths, in full</p>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ink-2">
                <li><b className="text-ink">Wealth</b> = what your tokens could sell for + savings held elsewhere − debts due now</li>
                <li><b className="text-ink">Nisab</b> = 85 g × today&apos;s gold price (or 595 g × silver)</li>
                <li><b className="text-ink">Zakat</b> = 2.5% of wealth, if wealth ≥ nisab. Otherwise nothing is due.</li>
                <li><b className="text-ink">Stablecoins</b> count at face value. Tokens with no market count as zero.</li>
              </ul>
              <Link href="/docs/method" className="mt-4 inline-block text-sm underline decoration-gold underline-offset-4">Read the method and sources →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- features ---------- */}
      <section id="features" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20">
        <p className="text-xs uppercase tracking-[.2em] text-gold">What you get</p>
        <h2 className="mt-3 font-serif text-4xl tracking-tight md:text-5xl">Everything in one place, nothing to install.</h2>
        <div className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.t} className="border-t border-ink pt-4">
              <p className="font-medium">{f.t}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- who ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { t: "For holders", d: "Know your number before Ramadan. Pay it, keep the receipt, get reminded next year.", cta: "Weigh a wallet", href: "/app" },
            { t: "For mosques and charities", d: "Paste your wallet, get a donation link, a Blink and a QR for the wall. Every gift lands directly in your wallet with a zakat memo.", cta: "Make a link", href: "/give" },
            { t: "For developers", d: "Open source. The scan, valuation and Blink endpoints are documented and easy to reuse.", cta: "Read the docs", href: "/docs" },
          ].map((c) => (
            <div key={c.t} className="flex flex-col rounded-2xl border border-rule bg-white/30 p-6">
              <p className="font-serif text-2xl">{c.t}</p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-2">{c.d}</p>
              <Link href={c.href} className="mt-5 text-sm font-medium underline decoration-gold underline-offset-4">{c.cta} →</Link>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- built on ---------- */}
      <section className="border-y border-rule bg-paper-2/60">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 md:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-[.2em] text-gold">Built on</p>
            <p className="mt-3 font-serif text-3xl leading-tight">Real data, real rails.</p>
          </div>
          <div className="text-sm leading-relaxed text-ink-2">
            <p className="font-medium text-ink">CoinGecko API</p>
            <p className="mt-1">On-chain token prices, pool liquidity and last trades for every Solana token; coin categories; gold, silver and 45+ currency rates; trending pools for the example wallet.</p>
          </div>
          <div className="text-sm leading-relaxed text-ink-2">
            <p className="font-medium text-ink">Solana</p>
            <p className="mt-1">Wallet balances (SPL and Token-2022), USDC transfers with the Memo program, Solana Actions/Blinks, and Jupiter routes for real exit quotes.</p>
          </div>
        </div>
      </section>

      {/* ---------- faq ---------- */}
      <section id="faq" className="mx-auto w-full max-w-3xl scroll-mt-20 px-5 py-20">
        <h2 className="font-serif text-4xl tracking-tight">Questions</h2>
        <div className="mt-8 divide-y divide-rule border-y border-rule">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {f.q}
                <span className="text-xl text-ink-2 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- final cta ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-20">
        <div className="rounded-3xl border border-ink bg-white/50 p-8 text-center shadow-[6px_6px_0_var(--ink)] md:p-12">
          <p className="text-xs uppercase tracking-[.2em] text-gold">Ramadan 1448 begins around 8 Feb 2027</p>
          <p className="mx-auto mt-3 max-w-2xl font-serif text-4xl leading-tight tracking-tight">Find your number before then. It takes ten seconds.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/app?wallet=example" className="ink-btn rounded-full px-7 py-3.5 font-medium">Try the example →</Link>
            <Link href="/app" className="ghost-btn rounded-full px-7 py-3.5 font-medium">Weigh my wallet</Link>
          </div>
        </div>
      </section>

      <Attribution />
    </div>
  );
}
