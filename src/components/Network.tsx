"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { Net } from "@/lib/pay";

const Ctx = createContext<{ net: Net; setNet: (n: Net) => void }>({ net: "mainnet", setNet: () => {} });

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [net, setNetState] = useState<Net>("mainnet");
  useEffect(() => {
    const saved = localStorage.getItem("nisab-net");
    if (saved === "devnet" || saved === "mainnet") setNetState(saved);
  }, []);
  const setNet = (n: Net) => {
    setNetState(n);
    localStorage.setItem("nisab-net", n);
  };
  return <Ctx.Provider value={{ net, setNet }}>{children}</Ctx.Provider>;
}

export const useNetwork = () => useContext(Ctx);

/** The one place to switch between real money and test money. */
export function NetSwitch({ compact = false }: { compact?: boolean }) {
  const { net, setNet } = useNetwork();
  return (
    <div role="radiogroup" aria-label="Network" className="flex items-center rounded-full border border-ink/25 bg-white/50 p-0.5 text-xs">
      {(["mainnet", "devnet"] as Net[]).map((n) => (
        <button
          key={n}
          role="radio"
          aria-checked={net === n}
          onClick={() => setNet(n)}
          title={n === "mainnet" ? "Real balances, real USDC payments" : "Devnet: free test SOL, nothing real moves"}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${net === n ? (n === "mainnet" ? "bg-ink text-paper" : "bg-gold text-ink") : "text-ink-2 hover:text-ink"}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${n === "mainnet" ? "bg-green" : "bg-[#e0b04a]"} ${net === n && n === "mainnet" ? "bg-[#7fd1a0]" : ""}`} />
          {n === "mainnet" ? (compact ? "Real" : "Real · mainnet") : compact ? "Test" : "Test · devnet"}
        </button>
      ))}
    </div>
  );
}
