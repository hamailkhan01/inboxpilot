import { getMode } from "@/lib/agent";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ mode: getMode() });
}
