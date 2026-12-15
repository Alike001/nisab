import { NextResponse } from "next/server";
import { currencyTable } from "@/lib/scan";


export async function GET() {
  try {
    return NextResponse.json(await currencyTable(), { headers: { "cache-control": "public, s-maxage=300" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "rates failed" }, { status: 502 });
  }
}
