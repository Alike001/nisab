import { createActionHeaders } from "@solana/actions";

export function GET() {
  return Response.json({ rules: [{ pathPattern: "/api/actions/**", apiPath: "/api/actions/**" }] }, { headers: createActionHeaders({ chainId: "mainnet", actionVersion: "2.4" }) });
}
export const OPTIONS = GET;
