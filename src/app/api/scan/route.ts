import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { scanWallet } from "@/lib/scan";


export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address")?.trim() ?? "";
  try {
    new PublicKey(address);
  } catch {
    return NextResponse.json({ error: "That doesn't look like a Solana wallet address." }, { status: 400 });
  }
  try {
    const report = await scanWallet(address);
    return NextResponse.json(report, { headers: { "cache-control": "private, max-age=30" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Scan failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
