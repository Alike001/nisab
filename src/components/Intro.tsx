"use client";
import { useEffect, useState } from "react";

/** A short title card when the app opens: once per visit, tap to skip, skipped for reduced motion. */
export default function Intro() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  useEffect(() => {
    const seen = sessionStorage.getItem("nisab-intro");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduced) return setPhase("gone");
    sessionStorage.setItem("nisab-intro", "1");
    const t1 = setTimeout(() => setPhase("fade"), 2300);
    const t2 = setTimeout(() => setPhase("gone"), 2800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  if (phase === "gone") return null;
  return (
    <>
    {/* Runs before first paint: a returning visitor (or reduced motion) never sees a flash of the intro. */}
    <script
      dangerouslySetInnerHTML={{
        __html: `try{if(sessionStorage.getItem("nisab-intro")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("intro-seen")}catch(e){}`,
      }}
    />
    <div
      onClick={() => setPhase("gone")}
      className={`intro-overlay fixed inset-0 z-[100] grid cursor-pointer place-items-center bg-paper px-6 transition-opacity duration-500 ${phase === "fade" ? "opacity-0" : "opacity-100"}`}
      aria-hidden
    >
      <div className="text-center">
        <p className="intro-in font-serif text-6xl font-semibold tracking-tight sm:text-7xl">Nisab</p>
        <p className="intro-in mt-1 font-serif text-2xl text-gold [animation-delay:.15s]" lang="ar">نصاب</p>
        <div className="mx-auto mt-6 h-px w-48 bg-rule">
          <div className="intro-line h-px w-full bg-ink" />
        </div>
        <p className="intro-in mt-5 text-lg text-ink-2 [animation-delay:.35s]">What your wallet <em className="font-serif text-green">really</em> owes.</p>
      </div>
    </div>
    </>
  );
}
