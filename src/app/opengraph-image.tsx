import { ImageResponse } from "next/og";

export const alt = "Nisab: what your Solana wallet really owes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f3ede1", padding: "64px 80px", fontFamily: "serif", color: "#1d1a15" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <span style={{ fontSize: 52, fontWeight: 700 }}>Nisab</span>
          <span style={{ fontSize: 26, letterSpacing: 4, color: "#a07a2c" }}>ZAKAT FOR SOLANA WALLETS</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 96, lineHeight: 1.05 }}>What does your wallet</span>
          <span style={{ fontSize: 96, lineHeight: 1.05, color: "#2f6b4a", fontStyle: "italic" }}>really owe?</span>
        </div>
        <div style={{ display: "flex", gap: 24, fontSize: 30 }}>
          <span style={{ display: "flex", flexDirection: "column", border: "3px solid #1d1a15", borderRadius: 24, padding: "18px 28px", background: "#fbf8f1" }}>
            <span style={{ fontSize: 20, letterSpacing: 3, color: "#6b6355" }}>WALLET APP SAYS</span>
            <span style={{ color: "#a5492f", textDecoration: "line-through" }}>$12,708,801</span>
          </span>
          <span style={{ display: "flex", flexDirection: "column", border: "3px solid #1d1a15", borderRadius: 24, padding: "18px 28px", background: "#fbf8f1" }}>
            <span style={{ fontSize: 20, letterSpacing: 3, color: "#6b6355" }}>COULD ACTUALLY SELL FOR</span>
            <span style={{ color: "#2f6b4a" }}>$118,996</span>
          </span>
          <span style={{ display: "flex", alignItems: "center", fontSize: 26, color: "#6b6355", maxWidth: 360 }}>Priced by CoinGecko. Paid on Solana in one signature.</span>
        </div>
      </div>
    ),
    size,
  );
}
