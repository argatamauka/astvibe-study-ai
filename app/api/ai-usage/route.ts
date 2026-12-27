import { jsonError } from "@/lib/api/http";
import { getAiQuotaSummary } from "@/lib/ai/quota";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { quota } = await requireUserContext(request);
    const summary = await getAiQuotaSummary(quota);
    return Response.json(summary, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
