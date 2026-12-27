import { HttpError, jsonError } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const params = new URL(request.url).searchParams;
    const missionId = params.get("mission_id") || "";
    const sessionId = params.get("session_id") || "";
    if (!UUID_PATTERN.test(missionId) || !UUID_PATTERN.test(sessionId)) {
      throw new HttpError(400, "ID sesi Quiz Sulit tidak valid.", "INVALID_HARD_QUIZ_SESSION");
    }
    const { data, error } = await context.supabase.rpc("get_hard_quiz_session", {
      p_mission_id: missionId,
      p_session_id: sessionId,
    });
    if (error || !data) throw new HttpError(422, "Sesi Quiz Sulit gagal dimuat.", "HARD_QUIZ_SESSION_LOAD_FAILED");
    return Response.json({ session: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
