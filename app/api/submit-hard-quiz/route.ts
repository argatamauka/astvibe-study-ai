import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const body = await readJson(request);
    const batchId = typeof body.batch_id === "string" ? body.batch_id : "";
    const answers = Array.isArray(body.answers) ? body.answers : [];

    if (!UUID_PATTERN.test(batchId) || answers.length !== 3) {
      throw new HttpError(400, "Batch atau jawaban Quiz Sulit tidak valid.", "INVALID_HARD_QUIZ_SUBMISSION");
    }
    const validAnswers = answers.map((answer) => {
      if (!answer || typeof answer !== "object") {
        throw new HttpError(400, "Format jawaban Quiz Sulit tidak valid.", "INVALID_HARD_QUIZ_SUBMISSION");
      }
      const item = answer as Record<string, unknown>;
      if (typeof item.question_id !== "string" || !UUID_PATTERN.test(item.question_id)) {
        throw new HttpError(400, "ID soal Quiz Sulit tidak valid.", "INVALID_HARD_QUIZ_SUBMISSION");
      }
      const selectedIndex = Number(item.selected_index);
      if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 3) {
        throw new HttpError(400, "Pilihan jawaban Quiz Sulit tidak valid.", "INVALID_HARD_QUIZ_SUBMISSION");
      }
      return { question_id: item.question_id, selected_index: selectedIndex };
    });

    const { data, error } = await context.supabase.rpc("grade_hard_quiz_batch", {
      p_batch_id: batchId,
      p_answers: validAnswers,
    });
    if (error || !data) {
      console.error("Hard quiz grading failed:", error?.code, error?.message);
      throw new HttpError(
        error?.code === "23505" ? 409 : 422,
        error?.message || "Jawaban Quiz Sulit gagal diperiksa.",
        "HARD_QUIZ_GRADING_FAILED",
      );
    }

    return Response.json({ result: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
