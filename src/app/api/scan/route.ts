import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { scanWallet, scanExample } from "@/lib/scan";


export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address")?.trim() ?? "";
  if (address === "example") {
    try {
      return NextResponse.json(await scanExample());
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Example failed" }, { status: 502 });
    }
  }
  try {
    new PublicKey(address);
  } catch {
    return NextResponse.json({ error: "That doesn't look like a Solana wallet address." }, { status: 400 });
  }
  try {
    const net = req.nextUrl.searchParams.get("net") === "devnet" ? "devnet" : "mainnet";
    const report = await scanWallet(address, net);
    return NextResponse.json(report, { headers: { "cache-control": "private, max-age=30" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Scan failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
