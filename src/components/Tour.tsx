"use client";
import { useEffect, useState } from "react";

const STEPS = [
  { id: "verdict", title: "1 · The answer", body: "This is what the wallet owes, in your currency. Underneath: the screen value versus what you could actually sell for. Zakat is counted on the second number." },
  { id: "ledger", title: "2 · Why the numbers differ", body: "Every token, priced by CoinGecko. Look for the Thin row: a token whose pool is too small to sell into. Its screen value is mostly air, so Nisab counts only the real exit." },
  { id: "pay", title: "3 · Pay, then share the receipt", body: "Press “Walk through the payment” to see the transaction, the signature and the receipt, with no wallet. When you're ready, try it yourself in Test mode (free devnet SOL) or for real." },
];

export default function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const el = document.getElementById(STEPS[i].id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.classList.add("ring-4", "ring-gold/60");
    return () => el?.classList.remove("ring-4", "ring-gold/60");
  }, [i]);
  const s = STEPS[i];
  return (
    <div role="dialog" aria-label="Guide" className="print:hidden fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-ink bg-paper p-5 shadow-[4px_4px_0_var(--ink)] sm:bottom-6">
      <div className="flex items-start justify-between gap-4">
        <p className="font-serif text-xl">{s.title}</p>
        <button onClick={onClose} aria-label="Close guide" className="text-ink-2 hover:text-ink">✕</button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.body}</p>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-1.5">{STEPS.map((_, k) => <span key={k} className={`h-1.5 w-6 rounded-full ${k <= i ? "bg-ink" : "bg-ink/15"}`} />)}</div>
        <div className="flex gap-2">
          {i > 0 && <button onClick={() => setI(i - 1)} className="ghost-btn rounded-full px-4 py-1.5 text-sm">Back</button>}
          <button onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : onClose())} className="ink-btn rounded-full px-4 py-1.5 text-sm">
            {i < STEPS.length - 1 ? "Next" : "Done"}
          </button>
        </div>
      </div>
    </div>
  );
}
