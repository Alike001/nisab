"use client";
import { useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { buildZakatTx, type Net } from "@/lib/pay";
import { formatMoney, hijri, nextHawl, type Currency } from "@/lib/zakat";
import { useNetwork } from "./Network";
import { TestWalletButton, useIsTestWallet } from "./TestWallet";
import { copyText } from "@/lib/copy";

/** A real devnet payment made through this app, shown at the end of the example walk-through. */
const SAMPLE_RECEIPT = process.env.NEXT_PUBLIC_SAMPLE_RECEIPT || "4MzVSmZb2hD6vKRtjkDMkinrfhhK1Vc24mKMgmse2Mnbh4s83SN6UpoDCko9h5YaXNDtUNPG6cfYEfX9QHA5j6ZY";

function validKey(s: string) {
  try {
    new PublicKey(s.trim());
    return true;
  } catch {
    return false;
  }
}

const short = (a: string) => (a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);

export default function PayPanel({ dueUsd, cur, solUsd, defaultTo, defaultToName, hijriYear, example, onConnect, onTestWallet, usdcHeld }: {
  dueUsd: number; cur: Currency; solUsd: number; defaultTo?: string; defaultToName?: string; hijriYear: string;
  example: boolean; onConnect: (n?: Net) => void; onTestWallet?: () => void;
  /** USDC in the connected wallet, when the weighed wallet is the connected one on mainnet. */
  usdcHeld?: number;
}) {
  const { publicKey, signTransaction } = useWallet();
  const { net, setNet } = useNetwork();
  const isTestWallet = useIsTestWallet();
  const [to, setTo] = useState(defaultTo ?? "");
  const [amountLocal, setAmountLocal] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" | "error"; msg?: string; sig?: string; net?: string }>({ kind: "idle" });
  const [walk, setWalk] = useState(0); // example walk-through step, 0 = not started

  useEffect(() => setTo(defaultTo ?? ""), [defaultTo]);
  useEffect(() => {
    // Below the nisab nothing is due; in test mode we still suggest $1 so the flow can be tried.
    const base = dueUsd > 0 ? dueUsd : net === "devnet" && !example ? 1 : 0;
    const v = base / cur.usdPer;
    setAmountLocal(v > 0 ? (v >= 100 ? Math.round(v).toString() : v.toFixed(2)) : "");
  }, [dueUsd, cur, net, example]);

  const usd = (Number(amountLocal.replace(/,/g, "")) || 0) * cur.usdPer;
  const canPay = usd > 0 && validKey(to) && (net === "mainnet" || solUsd > 0) && !(isTestWallet && net === "mainnet");
  const memo = `Nisab zakat ${hijriYear} AH · ${formatMoney(usd, cur)}${defaultToName ? ` · to ${defaultToName}` : ""}`;
  const asset = net === "mainnet" ? `${usd.toFixed(2)} USDC` : `${(usd / (solUsd || 1)).toFixed(4)} devnet SOL`;

  async function pay() {
    if (!publicKey || !signTransaction) return onConnect();
    setState({ kind: "busy", msg: "Waiting for your signature…" });
    try {
      const { tx, conn, lastValidBlockHeight } = await buildZakatTx({ net, from: publicKey, to: new PublicKey(to.trim()), usd, solUsd, memo });
      const signed = await signTransaction(tx);
      setState({ kind: "busy", msg: "Sending to Solana…" });
      const sig = await conn.sendRawTransaction(signed.serialize());
      await conn.confirmTransaction({ signature: sig, blockhash: tx.recentBlockhash!, lastValidBlockHeight }, "confirmed");
      setState({ kind: "done", sig, net });
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      setState({
        kind: "error",
        msg: /insufficient|0x1\b|debit an account/i.test(m)
          ? net === "mainnet" ? "Not enough USDC (or SOL for the fee) in this wallet." : "Not enough devnet SOL for this amount. Lower it, or get free test SOL at faucet.solana.com."
          : /reject|cancel|declin/i.test(m) ? "The signature was cancelled in your wallet. Nothing was sent."
          : /blockhash|network|fetch/i.test(m) ? `Couldn't reach Solana ${net}. Check your wallet is on ${net === "mainnet" ? "mainnet" : "devnet (Testnet Mode)"} and try again.`
          : m.slice(0, 200),
      });
    }
  }

  const [copied, setCopied] = useState(false);
  const due = nextHawl();
  const ymd = due.toISOString().slice(0, 10).replace(/-/g, "");
  const ymdNext = new Date(due.getTime() + 86400000).toISOString().slice(0, 10).replace(/-/g, "");
  const reminderText = `One lunar year (hawl) has passed since your last zakat (${hijri()}). Weigh your wallet again at today's prices: `;
  const googleCal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent("Zakat is due again (Nisab)")}&dates=${ymd}/${ymdNext}&details=${encodeURIComponent(reminderText + (typeof window === "undefined" ? "" : window.location.origin + "/app"))}`;

  function reminder() {
    const d = due;
    const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nisab//EN", "BEGIN:VEVENT",
      `UID:${Date.now()}@nisab`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${ymd}`, "SUMMARY:Zakat is due again: weigh your wallet with Nisab",
      `DESCRIPTION:${reminderText}${window.location.origin}/app`,
      "BEGIN:VALARM", "TRIGGER:-P3D", "ACTION:DISPLAY", "DESCRIPTION:Zakat due in 3 days", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "nisab-zakat-reminder.ics";
    a.click();
  }

  const receiptUrl = state.sig ? `/r/${state.sig}?net=${state.net}` : "";

  return (
    <div id="pay" className="rise mt-8 scroll-mt-24 grid gap-6 rounded-3xl border border-ink bg-ink p-6 text-paper md:grid-cols-[1.2fr_1fr] md:p-7">
      <div className="min-w-0">
        <p className="font-serif text-3xl">Pay it, and keep the receipt.</p>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-paper/70">
          One signature sends your zakat straight to the charity&apos;s wallet. No middleman holds it. A memo on Solana records it as zakat, and you get a receipt link anyone can verify.
        </p>

        {!example && (
          <div className={`mt-5 rounded-xl px-4 py-3 text-sm ${net === "mainnet" ? "bg-paper/10" : "bg-[#e0b04a]/20"}`}>
            {net === "mainnet" ? (
              isTestWallet ? (
                <>You are using the <b>Nisab test wallet</b>, which only holds devnet SOL. <button onClick={() => setNet("devnet")} className="underline">Switch to Test</button> to pay with it, or connect your own wallet for Real.</>
              ) : (
                <>You are in <b>Real</b> mode: this sends real USDC on Solana mainnet. <button onClick={() => setNet("devnet")} className="underline">Switch to Test</button></>
              )
            ) : (
              isTestWallet ? (
                <>You are in <b>Test</b> mode with the <b>Nisab test wallet</b>: free devnet SOL, nothing real moves. <button onClick={() => setNet("mainnet")} className="underline">Switch to Real</button></>
              ) : (
                <>
                  You are in <b>Test</b> mode: this sends free devnet SOL, nothing real moves. Your wallet must be on devnet (Phantom: Settings → Developer Settings → Testnet Mode). <button onClick={() => setNet("mainnet")} className="underline">Switch to Real</button>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    No devnet wallet?
                    <TestWalletButton className="rounded-full bg-paper px-3 py-1 text-xs font-medium text-ink" label="Use a free test wallet (one tap)" />
                  </span>
                </>
              )
            )}
          </div>
        )}

        <div className="mt-5 space-y-4 text-sm">
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-paper/60">
              Charity or zakat fund wallet {defaultToName && <b className="normal-case text-paper">· {defaultToName}</b>}
            </span>
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipient Solana address"
              className="num w-full rounded-xl border border-paper/30 bg-transparent px-3 py-2.5 outline-none focus:border-paper" spellCheck={false} />
            {to && !validKey(to) && <span className="mt-1 block text-xs text-[#f0a58f]">That isn&apos;t a valid Solana address.</span>}
            {!defaultTo && <span className="mt-1 block text-xs text-paper/50">Charities can make a one-click link on <a href="/give" className="underline">/give</a>.</span>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-paper/60">Amount ({cur.code.toUpperCase()})</span>
            <input inputMode="decimal" value={amountLocal} onChange={(e) => setAmountLocal(e.target.value)}
              className="num w-full rounded-xl border border-paper/30 bg-transparent px-3 py-2.5 text-lg outline-none focus:border-paper" />
            <span className="mt-1 block text-xs text-paper/50">
              {example ? `In real use this is sent as ${usd.toFixed(2)} USDC on Solana (1 USDC = $1), whatever currency you view it in.` : `Sent as ${asset}${net === "mainnet" && cur.code !== "usd" ? " (1 USDC = $1)" : ""}.`}
              {dueUsd === 0 && !example && " No zakat is due, so this would be sadaqah (voluntary charity)."}
            </span>
            {net === "mainnet" && !example && usdcHeld !== undefined && usd > 0 && usdcHeld < usd && (
              <span className="mt-2 block rounded-lg bg-[#e0b04a]/20 px-3 py-2 text-xs leading-relaxed text-paper">
                This wallet holds <b className="num">{usdcHeld.toFixed(2)} USDC</b>. Zakat is paid in USDC so the charity gets a steady dollar amount.
                Swap some SOL or another token to USDC first, in your wallet app or{" "}
                <a href="https://jup.ag/swap/SOL-USDC" target="_blank" rel="noreferrer" className="underline">on Jupiter ↗</a>, then pay.
              </span>
            )}
          </label>
          {validKey(to) && (
            <a href={`/received/${to.trim()}?net=${net}${defaultToName ? `&name=${encodeURIComponent(defaultToName)}` : ""}`} className="inline-block text-xs text-paper/60 underline underline-offset-4 hover:text-paper">
              See all zakat this wallet has received →
            </a>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl bg-paper/5 p-5 md:p-6">
        {example ? (
          <Walkthrough step={walk} setStep={setWalk} usd={usd} cur={cur} to={to} toName={defaultToName} memo={memo}
            onTryTest={() => { setNet("devnet"); onConnect("devnet"); }} onTryReal={() => { setNet("mainnet"); onConnect("mainnet"); }} onTestWallet={onTestWallet} />
        ) : state.kind === "done" ? (
          <div>
            <p className="font-serif text-2xl">Paid. Taqabbal Allahu minna wa minkum.</p>
            <p className="mt-2 text-sm text-paper/70">Your zakat is on-chain with a memo. Keep the receipt for your records, or send it to the charity as proof.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={receiptUrl} className="rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink">Open receipt</a>
              <button onClick={() => { copyText(location.origin + receiptUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                className="rounded-full border border-paper/40 px-5 py-2.5 text-sm">{copied ? "Copied" : "Copy receipt link"}</button>
            </div>
            <p className="mt-5 border-t border-paper/15 pt-4 text-xs text-paper/60">
              Giving quietly is best, so we never share your gift for you. Want to help others give?{" "}
              <a target="_blank" rel="noreferrer" className="underline"
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("Not sure what zakat you owe on your crypto? Nisab weighs a Solana wallet at what it could actually sell for, not the screen price, and lets you pay a charity in one signature.")}&url=${encodeURIComponent(location.origin)}`}>
                Share Nisab, not your gift
              </a>.
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs uppercase tracking-wider text-paper/60">You are about to give</p>
            <p className="num mt-1 text-4xl font-semibold">{formatMoney(usd, cur)}</p>
            <p className="num mt-1 text-xs text-paper/50">{asset} → {to ? short(to) : "…"}</p>
            {state.msg && <p className={`mt-3 text-sm ${state.kind === "error" ? "text-[#f0a58f]" : "text-paper/70"}`}>{state.msg}</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          {!example && state.kind !== "done" && (
            <button disabled={(!!publicKey && !canPay) || state.kind === "busy"} onClick={pay}
              className="rounded-full bg-[var(--gold)] px-6 py-3 font-medium text-ink transition hover:brightness-110 disabled:opacity-40">
              {!publicKey ? "Connect wallet to pay" : state.kind === "busy" ? "Working…" : net === "devnet" ? "Pay (test, devnet)" : "Pay zakat in USDC"}
            </button>
          )}
          <div className="rounded-2xl border border-paper/20 p-3">
            <p className="text-xs text-paper/60">
              Remind me in one lunar year · <span className="text-paper">{due.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={googleCal} target="_blank" rel="noreferrer" className="rounded-full border border-paper/30 px-3 py-2 text-center text-xs hover:bg-paper/10">Google Calendar</a>
              <button onClick={reminder} className="rounded-full border border-paper/30 px-3 py-2 text-xs hover:bg-paper/10">Apple / Outlook (.ics)</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The payment, shown step by step with no wallet. Every value is the one a real payment would use. */
function Walkthrough({ step, setStep, usd, cur, to, toName, memo, onTryTest, onTryReal, onTestWallet }: {
  step: number; setStep: (n: number) => void; usd: number; cur: Currency; to: string; toName?: string; memo: string;
  onTryTest: () => void; onTryReal: () => void; onTestWallet?: () => void;
}) {
  if (step === 0)
    return (
      <div>
        <p className="text-xs uppercase tracking-wider text-paper/60">Example · no wallet needed</p>
        <p className="num mt-1 text-4xl font-semibold">{formatMoney(usd, cur)}</p>
        <p className="mt-3 text-sm text-paper/70">See exactly what happens when you pay: the transaction, the signature, and the receipt. Nothing is sent.</p>
        <button onClick={() => setStep(1)} className="mt-4 w-full rounded-full bg-[var(--gold)] px-6 py-3 font-medium text-ink hover:brightness-110">
          Walk through the payment →
        </button>
      </div>
    );
  const steps = ["The transaction", "You sign once", "The receipt"];
  return (
    <div>
      <div className="flex gap-1.5">
        {steps.map((t, i) => <span key={t} className={`h-1 flex-1 rounded-full ${i < step ? "bg-[var(--gold)]" : "bg-paper/15"}`} />)}
      </div>
      <p className="mt-3 text-xs uppercase tracking-wider text-paper/60">Step {step} of 3 · {steps[step - 1]}</p>
      {step === 1 && (
        <ol className="mt-3 space-y-2 text-sm">
          <li className="rounded-lg bg-paper/10 p-3"><span className="text-paper/60">1.</span> Open the charity&apos;s USDC account if it has none (you pay ~$0.30 rent once).</li>
          <li className="rounded-lg bg-paper/10 p-3"><span className="text-paper/60">2.</span> Send <b className="num">{usd.toFixed(2)} USDC</b> → {toName ?? "charity"} <span className="num text-paper/60">({short(to)})</span></li>
          <li className="rounded-lg bg-paper/10 p-3"><span className="text-paper/60">3.</span> Write a memo on Solana: <span className="num block break-words pt-1 text-xs text-paper/80">&ldquo;{memo}&rdquo;</span></li>
        </ol>
      )}
      {step === 2 && (
        <div className="mt-3 space-y-3 text-sm text-paper/80">
          <p>Your wallet (Phantom, Solflare, Backpack…) shows these three steps and asks for <b className="text-paper">one signature</b>.</p>
          <p>Nisab never holds your money or your keys. The funds go from your wallet to the charity&apos;s wallet directly, in about a second, for a fee under one cent.</p>
        </div>
      )}
      {step === 3 && (
        <div className="mt-3 text-sm">
          <div className="rounded-xl border border-paper/20 p-4">
            <p className="font-serif text-lg">Zakat receipt</p>
            <p className="num mt-1 text-2xl">{usd.toFixed(2)} USDC</p>
            <p className="mt-1 text-xs text-paper/60">to {toName ?? short(to)} · {hijri()} · verified on Solana</p>
          </div>
          <p className="mt-3 text-paper/70">You get a link anyone can check. It is read live from the blockchain, and it shows the payment, never your balance.</p>
          {SAMPLE_RECEIPT && <a href={`/r/${SAMPLE_RECEIPT}?net=devnet`} className="mt-2 inline-block underline">See a real receipt (devnet) →</a>}
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <button onClick={() => setStep(step - 1)} className="rounded-full border border-paper/30 px-4 py-2 text-sm hover:bg-paper/10">Back</button>
        {step < 3 && <button onClick={() => setStep(step + 1)} className="flex-1 rounded-full bg-paper px-4 py-2 text-sm font-medium text-ink">Next</button>}
      </div>
      {step === 3 && (
        <div className="mt-4 border-t border-paper/15 pt-4">
          <p className="text-sm font-medium">Now try it with your own wallet</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button onClick={onTryTest} className="rounded-full bg-[var(--gold)] px-4 py-2.5 text-sm font-medium text-ink hover:brightness-110">Test mode · free</button>
            <button onClick={onTryReal} className="rounded-full border border-paper/40 px-4 py-2.5 text-sm hover:bg-paper/10">Real · mainnet</button>
          </div>
          {onTestWallet && (
            <button onClick={onTestWallet} className="mt-2 w-full rounded-full border border-[var(--gold)] px-4 py-2.5 text-sm text-[var(--gold)] hover:bg-paper/10">
              No wallet? Use a free test wallet
            </button>
          )}
          <p className="mt-2 text-xs text-paper/50">Test mode uses free devnet SOL: nothing real moves.</p>
        </div>
      )}
    </div>
  );
}
