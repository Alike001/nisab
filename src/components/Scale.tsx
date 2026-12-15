"use client";
/** The signature visual: your honest wealth on the left pan, the nisab (85 g of gold) on the right. */
export default function Scale({ left, right, leftLabel, rightLabel, busy, rocking, leftTitle = "Your wallet" }: { left: number; right: number; leftLabel: string; rightLabel: string; busy?: boolean; rocking?: boolean; leftTitle?: string }) {
  const total = left + right;
  // tilt in degrees: heavier side goes down. Clamp to ±14.
  const tilt = busy ? 0 : total > 0 ? Math.max(-14, Math.min(14, ((right - left) / Math.max(left, right, 1)) * 14)) : 0;
  return (
    <svg viewBox="0 0 400 260" className="w-full max-w-[460px]" role="img" aria-label={`Scale: ${leftLabel} versus ${rightLabel}`}>
      <defs>
        <linearGradient id="brass" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6418" />
          <stop offset=".5" stopColor="#d4a945" />
          <stop offset="1" stopColor="#8a6418" />
        </linearGradient>
      </defs>
      {/* base + post */}
      <path d="M150 248h100l-12-16h-76z" fill="var(--ink)" />
      <rect x="196" y="58" width="8" height="176" fill="var(--ink)" />
      <circle cx="200" cy="56" r="9" fill="url(#brass)" stroke="var(--ink)" strokeWidth="2" />
      <g className={rocking ? "scale-rock" : ""} style={{ transformOrigin: "200px 56px" }}>
      <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: "200px 56px", transition: "transform 1.2s cubic-bezier(.3,1.6,.5,1)" }} className={busy ? "animate-pulse" : ""}>
        <rect x="58" y="52" width="284" height="7" rx="3.5" fill="var(--ink)" />
        {/* left pan */}
        <g style={{ transform: `rotate(${-tilt}deg)`, transformOrigin: "70px 56px", transition: "transform 1.2s cubic-bezier(.3,1.6,.5,1)" }}>
        <g className={rocking ? "scale-rock-inv" : ""} style={{ transformOrigin: "70px 56px" }}>
          <path d="M70 58 L34 150 M70 58 L106 150" stroke="var(--ink)" strokeWidth="1.5" />
          <path d="M24 150h92a46 20 0 0 1-92 0z" fill="var(--green)" />
          <text x="70" y="186" textAnchor="middle" fontSize="12" fill="var(--ink-2)" fontFamily="var(--font-geist-sans)">{leftTitle}</text>
          <text x="70" y="204" textAnchor="middle" fontSize="14" fill="var(--ink)" fontWeight="600" fontFamily="var(--font-geist-mono)">{leftLabel}</text>
        </g>
        </g>
        {/* right pan */}
        <g style={{ transform: `rotate(${-tilt}deg)`, transformOrigin: "330px 56px", transition: "transform 1.2s cubic-bezier(.3,1.6,.5,1)" }}>
        <g className={rocking ? "scale-rock-inv" : ""} style={{ transformOrigin: "330px 56px" }}>
          <path d="M330 58 L294 150 M330 58 L366 150" stroke="var(--ink)" strokeWidth="1.5" />
          <path d="M284 150h92a46 20 0 0 1-92 0z" fill="url(#brass)" />
          <text x="330" y="186" textAnchor="middle" fontSize="12" fill="var(--ink-2)" fontFamily="var(--font-geist-sans)">Nisab</text>
          <text x="330" y="204" textAnchor="middle" fontSize="14" fill="var(--ink)" fontWeight="600" fontFamily="var(--font-geist-mono)">{rightLabel}</text>
        </g>
        </g>
      </g>
      </g>
    </svg>
  );
}
