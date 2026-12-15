import { ImageResponse } from "next/og";
import { readReceipt } from "@/lib/receipt";
import { hijri } from "@/lib/zakat";

export const alt = "Zakat receipt, verified on Solana";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when a receipt link is shared. It never shows the amount: the gift stays private. */
export default async function Image({ params }: { params: Promise<{ sig: string }> }) {
  const { sig } = await params;
  let r = null;
  for (const net of ["mainnet", "devnet"] as const) {
    try { r = await readReceipt(sig, net); } catch { r = null; }
    if (r) break;
  }
  const ok = !!r?.ok && (r.memo ?? "").includes("Nisab zakat");
  const year = r?.memo?.match(/(\d{4}) AH/)?.[1];
  const when = r?.time ? new Date(r.time * 1000) : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f3ede1", padding: 56, fontFamily: "serif" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fbf8f1", border: "3px solid #1d1a15", borderRadius: 36, padding: "56px 64px", boxShadow: "14px 14px 0 #1d1a15" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 44, fontWeight: 700, color: "#1d1a15" }}>Nisab</span>
            <span style={{ fontSize: 22, letterSpacing: 3, color: ok ? "#2f6b4a" : "#a5492f", border: `2px solid ${ok ? "#2f6b4a" : "#a5492f"}`, borderRadius: 999, padding: "8px 22px" }}>
              {r ? (ok ? "VERIFIED ON SOLANA" : "NOT A NISAB PAYMENT") : "RECEIPT"}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 26, letterSpacing: 6, color: "#6b6355" }}>ZAKAT RECEIPT</span>
            <span style={{ fontSize: 84, color: "#2f6b4a", marginTop: 8 }}>{ok ? `Zakat given${year ? ` · ${year} AH` : ""}` : "A Solana payment"}</span>
            <span style={{ fontSize: 30, color: "#6b6355", marginTop: 14 }}>
              {when ? `${when.toUTCString().slice(5, 16)} · ${hijri(when)}` : "Read live from the blockchain"}
              {r?.net === "devnet" ? " · test (devnet)" : ""}
            </span>
          </div>
          <span style={{ fontSize: 24, color: "#6b6355" }}>Anyone can check it on Solana. The amount and the wallet balance stay private here.</span>
        </div>
      </div>
    ),
    size,
  );
}
