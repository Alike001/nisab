"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Scale from "./Scale";
import Ledger from "./Ledger";
import PayPanel from "./PayPanel";
import Attribution from "./Attribution";
import Tour from "./Tour";
import { computeZakat, formatMoney, hijri, nisabUsd, NISAB_GRAMS, type Currency, type Metals, type Standard, type Valuation } from "@/lib/zakat";
import type { ScanReport } from "@/lib/scan";

/** Devnet-only test recipient. Nobody holds its key: test payments simply land there. */
const TEST_FUND = "9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ";

type Rates = { currencies: Currency[]; metals: Metals; source: string; at: string };

const LOCALE_CURRENCY: Record<string, string> = {
  NG: "ngn", GB: "gbp", MY: "myr", ID: "idr", PK: "pkr", IN: "inr", AE: "aed", SA: "sar", EG: "egp", TR: "try",
  BD: "bdt", ZA: "zar", KE: "kes", CA: "cad", AU: "aud", EU: "eur", DE: "eur", FR: "eur", NL: "eur", PH: "php", SG: "sgd",
};

function guessCurrency() {
  if (typeof navigator === "undefined") return "usd";
  const region = (navigator.language.split("-")[1] || "").toUpperCase();
  return LOCALE_CURRENCY[region] ?? "usd";
}

export default function NisabApp({ initialAddress, payTo, payToName }: { initialAddress?: string; payTo?: string; payToName?: string }) {
  const { publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const [rates, setRates] = useState<Rates | null>(null);
  const [currencyCode, setCurrencyCode] = useState("usd");
  const [standard, setStandard] = useState<Standard>("gold");
  const [valuation, setValuation] = useState<Valuation>("honest");
  const [addressInput, setAddressInput] = useState(initialAddress ?? "");
  const [report, setReport] = useState<ScanReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [otherLocal, setOtherLocal] = useState("");
  const [debtsLocal, setDebtsLocal] = useState("");
  const [tour, setTour] = useState(false);

  useEffect(() => {
    setCurrencyCode(guessCurrency());
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setRates(d)))
      .catch(() => setError("Couldn't load live gold and currency prices."));
  }, []);

  const scan = useCallback(async (addr: string) => {
    setBusy(true);
    setError(null);
    setExcluded(new Set());
    try {
      const r = await fetch(`/api/scan?address=${encodeURIComponent(addr)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Scan failed");
      setReport(d);
      if (d.example) setTour(true);
      const url = new URL(window.location.href);
      url.searchParams.set("wallet", addr);
      window.history.replaceState(null, "", url);
      setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed");
    } finally {
      setBusy(false);
    }
  }, []);

  // scan connected wallet automatically
  useEffect(() => {
    if (publicKey) {
      const a = publicKey.toBase58();
      setAddressInput(a);
      scan(a);
    }
  }, [publicKey, scan]);

  useEffect(() => {
    if (initialAddress) scan(initialAddress);
  }, [initialAddress, scan]);

  const cur: Currency = useMemo(
    () => rates?.currencies.find((c) => c.code === currencyCode) ?? { code: "usd", name: "US Dollar", usdPer: 1 },
    [rates, currencyCode],
  );
  const nisab = rates ? nisabUsd(rates.metals, standard) : 0;
  const walletUsd = useMemo(() => {
    if (!report) return 0;
    return report.lines.filter((l) => !excluded.has(l.mint)).reduce((s, l) => s + (valuation === "honest" ? l.honestUsd : l.marketUsd), 0);
  }, [report, excluded, valuation]);
  const otherUsd = (Number(otherLocal.replace(/,/g, "")) || 0) * cur.usdPer;
  const debtsUsd = (Number(debtsLocal.replace(/,/g, "")) || 0) * cur.usdPer;
  const z = computeZakat({ walletUsd, otherAssetsUsd: otherUsd, debtsUsd, nisab });
  const fmt = (usd: number) => formatMoney(usd, cur);
  const gap = report ? report.totals.marketUsd - report.totals.honestUsd : 0;
  const solUsd = report?.lines.find((l) => l.symbol === "SOL")?.priceUsd ?? 0;

  return (
    <div className="relative z-10 overflow-x-clip">
      {/* ---------- header ---------- */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <a href="/" className="flex items-baseline gap-2">
          <span className="font-serif text-3xl font-semibold tracking-tight">Nisab</span>
          <span className="hidden text-sm text-ink-2 sm:inline">نصاب · zakat for your Solana wallet</span>
        </a>
        <nav className="flex items-center gap-4 text-sm">
          <a href="#how" className="hidden hover:underline sm:inline">How it works</a>
          <a href="/give" className="hidden hover:underline sm:inline">For charities</a>
          <button onClick={() => setVisible(true)} className="ink-btn rounded-full px-4 py-2">
            {publicKey ? `${publicKey.toBase58().slice(0, 4)}…${publicKey.toBase58().slice(-4)}` : "Connect wallet"}
          </button>
        </nav>
      </header>

      {/* ---------- hero ---------- */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-6 md:grid-cols-[1.15fr_1fr] md:pt-12">
        <div className="rise min-w-0">
          <p className="mb-4 text-xs uppercase tracking-[.2em] text-gold">Ramadan 1448 begins around 8 Feb 2027</p>
          <h1 className="font-serif text-[2.6rem] leading-[1.02] tracking-tight sm:text-5xl md:text-7xl">
            What does your wallet <em className="text-green">really</em> owe?
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">
            Zakat is 2.5% of the wealth you hold above the <b className="text-ink">nisab</b>, the value of 85&nbsp;g of gold. Your wallet app shows you
            screen prices. Nisab prices every token with CoinGecko and counts <b className="text-ink">only what you could actually sell</b>. Then you pay in one tap.
          </p>
          <div className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-ink/15 bg-white/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">New here? Try it with no wallet.</p>
              <p className="text-sm text-ink-2">An example wallet, priced live, with a 3-step guide.</p>
            </div>
            <button onClick={() => { setAddressInput(""); scan("example"); }} disabled={busy} className="ink-btn shrink-0 rounded-full px-5 py-2.5 text-sm font-medium">
              {busy && !addressInput ? "Loading…" : "Try an example →"}
            </button>
          </div>
          <form
            className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (addressInput.trim()) scan(addressInput.trim());
            }}
          >
            <input
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Paste any Solana wallet address"
              className="num flex-1 rounded-full border border-ink/30 bg-white/60 px-5 py-3 text-sm outline-none focus:border-ink"
              spellCheck={false}
            />
            <button disabled={busy || !addressInput.trim()} className="ink-btn rounded-full px-6 py-3 text-sm font-medium">
              {busy ? "Weighing…" : "Weigh it"}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-2">
            <span>or</span>
            <button onClick={() => setVisible(true)} className="underline decoration-gold underline-offset-4 hover:text-ink">connect your wallet</button>
            <label className="flex min-w-0 items-center gap-2">
              <span className="shrink-0">currency</span>
              <select value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} className="min-w-0 max-w-[220px] rounded-md border border-ink/20 bg-white/60 px-2 py-1 text-ink">
                {(rates?.currencies ?? [{ code: "usd", name: "US Dollar", usdPer: 1 }]).map((c) => (
                  <option key={c.code} value={c.code}>{c.code.toUpperCase()} · {c.name}</option>
                ))}
              </select>
            </label>
          </div>
          {error && <p className="mt-4 rounded-lg border border-rust/40 bg-rust/5 px-4 py-3 text-sm text-rust">{error}</p>}
        </div>
        <div className="flex flex-col items-center">
          <Scale
            busy={busy}
            left={report ? z.net : 0}
            right={nisab}
            leftLabel={report ? formatMoney(z.net, cur, { compact: true }) : "?"}
            rightLabel={rates ? formatMoney(nisab, cur, { compact: true }) : "…"}
          />
          <p className="mt-2 text-center text-xs text-ink-2">
            Nisab today: {NISAB_GRAMS[standard]} g of {standard} = <b className="num text-ink">{rates ? fmt(nisab) : "…"}</b>
            <br />live {standard} price from CoinGecko · {hijri()}
          </p>
        </div>
      </section>

      {/* ---------- result ---------- */}
      {report && rates && (
        <section id="result" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16">
          {report.example && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-3 text-sm">
              <p><b>Example wallet.</b> The holdings are made up; every price, liquidity figure and exit quote is live from CoinGecko and Solana right now.</p>
              <button onClick={() => setTour(true)} className="underline underline-offset-4">Replay the guide</button>
            </div>
          )}
          <div className="rise grid gap-6 md:grid-cols-[1.3fr_1fr]">
            <div id="verdict" className="rounded-3xl border border-ink bg-white/50 p-6 shadow-[6px_6px_0_var(--ink)] md:p-7">
              <p className="text-xs uppercase tracking-[.2em] text-ink-2">
                {report.example ? "Example wallet" : `${report.address.slice(0, 4)}…${report.address.slice(-4)}`} · weighed {new Date(report.scannedAt).toLocaleTimeString()}
              </p>
              {z.above ? (
                <>
                  <p className="mt-4 font-serif text-2xl">Your zakat this year</p>
                  <p className="num mt-1 text-5xl font-semibold tracking-tight text-green md:text-6xl">{fmt(z.due)}</p>
                  <p className="mt-3 text-ink-2">
                    2.5% of <b className="num text-ink">{fmt(z.net)}</b>, which is {z.ratio.toFixed(1)}× the nisab.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 font-serif text-2xl">No zakat due on this wallet</p>
                  <p className="num mt-1 text-5xl font-semibold tracking-tight md:text-6xl">{fmt(0)}</p>
                  <p className="mt-3 text-ink-2">
                    You hold <b className="num text-ink">{fmt(z.net)}</b>, which is <b className="num text-ink">{fmt(Math.max(0, nisab - z.net))}</b> below the nisab.
                    Add cash or savings you hold elsewhere below: zakat is on your total wealth.
                  </p>
                </>
              )}
              {gap > 1 && valuation === "honest" && (
                <div className="mt-6 rounded-2xl bg-paper-2 p-4 text-sm">
                  <p>
                    <b>Your wallet shows {fmt(report.totals.marketUsd)}.</b> If you sold everything right now you would get about{" "}
                    <b className="text-green">{fmt(report.totals.honestUsd)}</b>.
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-rust/20">
                    <div className="h-full rounded-full bg-green" style={{ width: `${Math.min(100, (report.totals.honestUsd / Math.max(report.totals.marketUsd, 1)) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-ink-2">
                    The gap of {fmt(gap)} is thin liquidity, dead pools and price impact. Nisab doesn&apos;t make you pay zakat on money you can&apos;t get.
                  </p>
                </div>
              )}
            </div>

            {/* settings */}
            <div className="rounded-3xl border border-rule bg-white/30 p-6 text-sm">
              <p className="font-serif text-xl">Adjust</p>
              <div className="mt-4 space-y-4">
                <Toggle label="Nisab standard" value={standard} onChange={(v) => setStandard(v as Standard)}
                  options={[{ v: "gold", l: "Gold · 85 g" }, { v: "silver", l: "Silver · 595 g" }]}
                  hint="Silver gives a lower threshold, so more people pay. Many scholars prefer it for cash wealth." />
                <Toggle label="Value tokens at" value={valuation} onChange={(v) => setValuation(v as Valuation)}
                  options={[{ v: "honest", l: "What I could sell for" }, { v: "market", l: "Screen price" }]}
                  hint="Honest value uses live liquidity: a $5k memecoin in a $3k pool isn't $5k of wealth." />
                <Field label={`Cash, bank, gold held elsewhere (${cur.code.toUpperCase()})`} value={otherLocal} onChange={setOtherLocal} />
                <Field label={`Debts due now (${cur.code.toUpperCase()})`} value={debtsLocal} onChange={setDebtsLocal} />
              </div>
            </div>
          </div>

          <Ledger report={report} cur={cur} valuation={valuation} excluded={excluded} setExcluded={setExcluded} />

          <PayPanel
            dueUsd={z.due}
            cur={cur}
            solUsd={solUsd}
            defaultTo={payTo ?? (report.example ? TEST_FUND : undefined)}
            defaultToName={payToName ?? (report.example ? "Nisab test fund (devnet)" : undefined)}
            hijriYear={hijri().split(" ").pop() ?? ""}
          />
        </section>
      )}

      {tour && report?.example && <Tour onClose={() => setTour(false)} />}
      <HowItWorks />
      <Attribution source={rates?.source ?? report?.source} />
    </div>
  );
}

function Toggle({ label, value, options, onChange, hint }: { label: string; value: string; options: { v: string; l: string }[]; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs uppercase tracking-wider text-ink-2">{label}</p>
      <div className="flex rounded-full border border-ink/30 p-1">
        {options.map((o) => (
          <button key={o.v} onClick={() => onChange(o.v)} className={`flex-1 rounded-full px-3 py-1.5 transition ${value === o.v ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>
            {o.l}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1.5 text-xs text-ink-2">{hint}</p>}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-wider text-ink-2">{label}</span>
      <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0"
        className="num w-full rounded-xl border border-ink/30 bg-white/60 px-3 py-2 outline-none focus:border-ink" />
    </label>
  );
}

function HowItWorks() {
  const steps = [
    ["Read", "Nisab reads every token in the wallet straight from Solana: SOL, stablecoins, memecoins, Token-2022."],
    ["Price", "CoinGecko prices each one, including tokens most apps can't price, with liquidity and last-trade time."],
    ["Be honest", "For each position we ask Solana's DEXes what a full sale would really return. Dead and unsellable tokens count as zero."],
    ["Weigh", "Your total is weighed against today's nisab: 85 g of gold (or 595 g of silver) in your own currency."],
    ["Pay", "One signature sends your zakat in USDC to the charity you choose, with an on-chain receipt you can share."],
  ];
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16">
      <h2 className="font-serif text-4xl tracking-tight">How it works</h2>
      <ol className="mt-8 grid gap-4 md:grid-cols-5">
        {steps.map(([t, d], i) => (
          <li key={t} className="rounded-2xl border border-rule bg-white/30 p-5">
            <span className="num text-xs text-gold">0{i + 1}</span>
            <p className="mt-1 font-serif text-xl">{t}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-3xl text-xs leading-relaxed text-ink-2">
        Nisab is a calculator, not a fatwa. It follows the common method (2.5% of net zakatable wealth held above the nisab for a lunar year) and leaves
        the choices scholars differ on (gold or silver, debts, screen or sale value) to you. Ask your local scholar when unsure.
      </p>
    </section>
  );
}
