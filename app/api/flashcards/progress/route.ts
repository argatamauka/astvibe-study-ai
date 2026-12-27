import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const missionId = new URL(request.url).searchParams.get("mission_id") || "";
    if (!UUID_PATTERN.test(missionId)) throw new HttpError(400, "ID Mission tidak valid.", "INVALID_MISSION_ID");
    const { data, error } = await context.supabase.rpc("get_astvibe_flashcard_progress", { p_mission_id: missionId });
    if (error) throw new HttpError(422, "Progres flashcard gagal dimuat.", "FLASHCARD_PROGRESS_LOAD_FAILED");
    return Response.json({ progress: Array.isArray(data) ? data : [] }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const body = await readJson(request);
    const missionId = typeof body.mission_id === "string" ? body.mission_id : "";
    const lessonId = typeof body.lesson_id === "string" ? body.lesson_id : "";
    const termIndex = Number(body.term_index);
    const isMastered = body.is_mastered === true;
    if (!UUID_PATTERN.test(missionId) || !UUID_PATTERN.test(lessonId) || !Number.isInteger(termIndex) || termIndex < 0 || termIndex > 2) {
      throw new HttpError(400, "Data progres flashcard tidak valid.", "INVALID_FLASHCARD_PROGRESS");
    }
    const { data, error } = await context.supabase.rpc("set_astvibe_flashcard_mastered", {
      p_mission_id: missionId,
      p_lesson_id: lessonId,
      p_term_index: termIndex,
      p_is_mastered: isMastered,
    });
    if (error || !data) throw new HttpError(422, "Progres flashcard gagal disimpan.", "FLASHCARD_PROGRESS_SAVE_FAILED");
    return Response.json({ progress: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
