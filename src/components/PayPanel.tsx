"use client";
import { useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { buildZakatTx, type Net } from "@/lib/pay";
import { formatMoney, hijri, nextHawl, type Currency } from "@/lib/zakat";

function validKey(s: string) {
  try {
    new PublicKey(s.trim());
    return true;
  } catch {
    return false;
  }
}

export default function PayPanel({ dueUsd, cur, solUsd, defaultTo, defaultToName, hijriYear }: {
  dueUsd: number; cur: Currency; solUsd: number; defaultTo?: string; defaultToName?: string; hijriYear: string;
}) {
  const { publicKey, signTransaction } = useWallet();
  const { setVisible } = useWalletModal();
  const [net, setNet] = useState<Net>("devnet");
  const [to, setTo] = useState(defaultTo ?? "");
  const [amountLocal, setAmountLocal] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" | "error"; msg?: string; sig?: string }>({ kind: "idle" });

  useEffect(() => {
    const v = dueUsd / cur.usdPer;
    setAmountLocal(v > 0 ? (v >= 100 ? Math.round(v).toString() : v.toFixed(2)) : "");
  }, [dueUsd, cur]);

  const usd = (Number(amountLocal.replace(/,/g, "")) || 0) * cur.usdPer;
  const canPay = usd > 0 && validKey(to) && (net === "mainnet" || solUsd > 0);

  async function pay() {
    if (!publicKey || !signTransaction) return setVisible(true);
    setState({ kind: "busy", msg: "Waiting for your signature…" });
    try {
      const memo = `Nisab zakat ${hijriYear} AH · ${formatMoney(usd, cur)}${defaultToName ? ` · to ${defaultToName}` : ""}`;
      const { tx, conn, lastValidBlockHeight } = await buildZakatTx({ net, from: publicKey, to: new PublicKey(to.trim()), usd, solUsd, memo });
      const signed = await signTransaction(tx);
      setState({ kind: "busy", msg: "Sending to Solana…" });
      const sig = await conn.sendRawTransaction(signed.serialize());
      await conn.confirmTransaction({ signature: sig, blockhash: tx.recentBlockhash!, lastValidBlockHeight }, "confirmed");
      setState({ kind: "done", sig });
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      setState({
        kind: "error",
        msg: /insufficient|0x1\b/i.test(m)
          ? net === "mainnet" ? "Not enough USDC (or SOL for the fee) in this wallet." : "Not enough devnet SOL. Get some free at faucet.solana.com."
          : /reject|cancel/i.test(m) ? "You cancelled the signature." : m.slice(0, 200),
      });
    }
  }

  function reminder() {
    const d = nextHawl();
    const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nisab//EN", "BEGIN:VEVENT",
      `UID:${Date.now()}@nisab`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${ymd}`, "SUMMARY:Zakat is due again: weigh your wallet with Nisab",
      `DESCRIPTION:One lunar year (hawl) since your last zakat (${hijri()}). Open Nisab to recalculate at today's prices.`,
      "BEGIN:VALARM", "TRIGGER:-P3D", "ACTION:DISPLAY", "DESCRIPTION:Zakat due in 3 days", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "nisab-zakat-reminder.ics";
    a.click();
  }

  const receiptUrl = state.sig ? `/r/${state.sig}?net=${net}` : "";

  return (
    <div id="pay" className="rise mt-8 scroll-mt-6 grid gap-6 rounded-3xl border border-ink bg-ink p-7 text-paper md:grid-cols-[1.2fr_1fr]">
      <div>
        <p className="font-serif text-3xl">Pay it, and keep the receipt.</p>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-paper/70">
          One signature sends your zakat straight to the charity&apos;s wallet. No middleman holds it. A memo on Solana records it as zakat, and you get a receipt link anyone can verify.
        </p>
        <div className="mt-6 space-y-4 text-sm">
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
              {net === "mainnet" ? `Sent as ${usd.toFixed(2)} USDC on Solana mainnet.` : <>Test mode: sent as {(usd / (solUsd || 1)).toFixed(4)} devnet SOL. No real money. Need test SOL? Switch your wallet to devnet and get it free at <a href="https://faucet.solana.com" target="_blank" rel="noreferrer" className="underline">faucet.solana.com</a>.</>}
            </span>
          </label>
          <div className="flex rounded-full border border-paper/30 p-1">
            {(["devnet", "mainnet"] as Net[]).map((n) => (
              <button key={n} onClick={() => setNet(n)} className={`flex-1 rounded-full px-3 py-1.5 transition ${net === n ? "bg-paper text-ink" : "hover:bg-paper/10"}`}>
                {n === "devnet" ? "Test mode (devnet)" : "Real (mainnet USDC)"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-paper/5 p-6">
        {state.kind === "done" ? (
          <div>
            <p className="font-serif text-2xl">Paid. Taqabbal Allahu minna wa minkum.</p>
            <p className="mt-2 text-sm text-paper/70">Your zakat is on-chain with a memo. Share the receipt, not your wallet balance.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={receiptUrl} className="rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink">Open receipt</a>
              <a target="_blank" rel="noreferrer" className="rounded-full border border-paper/40 px-5 py-2.5 text-sm"
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("I paid my zakat on Solana with Nisab: valued honestly, receipt on-chain.")}&url=${encodeURIComponent(location.origin + receiptUrl)}`}>
                Share
              </a>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-xs uppercase tracking-wider text-paper/60">You are about to give</p>
            <p className="num mt-1 text-4xl font-semibold">{formatMoney(usd, cur)}</p>
            {state.msg && <p className={`mt-3 text-sm ${state.kind === "error" ? "text-[#f0a58f]" : "text-paper/70"}`}>{state.msg}</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          {state.kind !== "done" && (
            <button disabled={!canPay || state.kind === "busy"} onClick={pay} className="rounded-full bg-[var(--gold)] px-6 py-3 font-medium text-ink transition hover:brightness-110 disabled:opacity-40">
              {!publicKey ? "Connect wallet to pay" : state.kind === "busy" ? "Working…" : `Pay zakat${net === "devnet" ? " (test)" : ""}`}
            </button>
          )}
          <button onClick={reminder} className="rounded-full border border-paper/30 px-6 py-2.5 text-sm hover:bg-paper/10">
            Remind me in one lunar year ({nextHawl().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })})
          </button>
        </div>
      </div>
    </div>
  );
}
