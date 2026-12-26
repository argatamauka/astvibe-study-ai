import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const body = await readJson(request);

    const missionId = typeof body.mission_id === "string" ? body.mission_id : "";
    const lessonId = typeof body.lesson_id === "string" ? body.lesson_id : "";
    const answers = body.answers;

    if (!UUID_PATTERN.test(missionId) || !UUID_PATTERN.test(lessonId)) {
      throw new HttpError(400, "ID mission atau lesson tidak valid.", "INVALID_QUIZ_TARGET");
    }
    if (!Array.isArray(answers) || answers.length !== 3 ||
        answers.some((answer) => !Number.isInteger(answer) || Number(answer) < 0 || Number(answer) > 3)) {
      throw new HttpError(400, "Kuis harus dijawab dengan tiga indeks opsi yang valid.", "INVALID_QUIZ_ANSWERS");
    }

    const { data, error } = await context.supabase.rpc("submit_lesson_quiz_atomic", {
      p_mission_id: missionId,
      p_lesson_id: lessonId,
      p_answers: answers,
    });

    if (error) {
      if (error.code === "42501") {
        throw new HttpError(403, "Lesson belum terbuka atau bukan milik akun ini.", "LESSON_LOCKED");
      }
      if (error.code === "22023") {
        throw new HttpError(400, "Jawaban kuis tidak valid.", "INVALID_QUIZ_ANSWERS");
      }
      console.error("Quiz submission failed:", error.code, error.message);
      throw new HttpError(500, "Jawaban kuis gagal disimpan.", "QUIZ_SUBMIT_FAILED");
    }

    return Response.json(
      { result: data },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error);
  }
}
