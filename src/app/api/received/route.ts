import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { zakatReceived } from "@/lib/received";

export async function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const net = req.nextUrl.searchParams.get("net") === "devnet" ? "devnet" : "mainnet";
  try {
    new PublicKey(to);
  } catch {
    return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  }
  try {
    return NextResponse.json({ wallet: to, net, gifts: await zakatReceived(to, net) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message.slice(0, 160) : "Couldn't read Solana" }, { status: 502 });
  }
}
