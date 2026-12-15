import { ACTIONS_CORS_HEADERS } from "@solana/actions";

export function GET() {
  return Response.json({ rules: [{ pathPattern: "/api/actions/**", apiPath: "/api/actions/**" }] }, { headers: ACTIONS_CORS_HEADERS });
}
export const OPTIONS = GET;
