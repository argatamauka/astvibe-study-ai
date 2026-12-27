import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { generateHardQuizBatch } from "@/lib/gemini/client";
import { validateHardQuizBatch } from "@/lib/gemini/schema";
import { reserveAiQuota, markAiProviderDispatched, finalizeAiUsage, setAiUsageDetail } from "@/lib/ai/quota";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  let reservation: Awaited<ReturnType<typeof reserveAiQuota>> | null = null;
  let usageFinalized = false;
  let userId = "";
  let quotaContext: import("@/lib/ai/quota").QuotaContext | null = null;

  try {
    const auth = await requireUserContext(request);
    const { context, quota } = auth;
    userId = auth.userId;
    quotaContext = quota;

    const body = await readJson(request);
    const missionId = typeof body.mission_id === "string" ? body.mission_id : "";
    const sessionId = typeof body.session_id === "string" ? body.session_id : "";
    const batchNumber = Number(body.batch_number);

    if (!UUID_PATTERN.test(missionId) || !UUID_PATTERN.test(sessionId)) {
      throw new HttpError(400, "Mission atau sesi Quiz Sulit tidak valid.", "INVALID_QUIZ_REFERENCE");
    }
    if (!Number.isInteger(batchNumber) || batchNumber < 1 || batchNumber > 4) {
      throw new HttpError(400, "Nomor batch Quiz Sulit harus 1 sampai 4.", "INVALID_BATCH_NUMBER");
    }
    if (!process.env.GEMINI_API_KEY) {
      throw new HttpError(503, "Gemini belum dikonfigurasi di server.", "GEMINI_NOT_CONFIGURED");
    }

    const { data: bundle, error: bundleError } = await context.supabase.rpc("get_mission_bundle", {
      p_mission_id: missionId,
    });
    if (bundleError || !bundle || typeof bundle !== "object") {
      throw new HttpError(404, "Mission tidak ditemukan atau tidak dapat dimuat.", "MISSION_NOT_FOUND");
    }

    const payload = bundle as Record<string, unknown>;
    const mission = payload.mission && typeof payload.mission === "object"
      ? payload.mission as Record<string, unknown> : {};
    const lessonRows = Array.isArray(payload.lessons) ? payload.lessons as Array<Record<string, unknown>> : [];
    const lessons = lessonRows
      .filter((lesson) => lesson.status !== "locked")
      .map((lesson) => ({
        title: String(lesson.title || ""),
        content: String(lesson.content_markdown || ""),
        keyTerms: Array.isArray(lesson.key_terms)
          ? lesson.key_terms.map((item) => {
              if (!item || typeof item !== "object") return "";
              return String((item as Record<string, unknown>).term || "");
            }).filter(Boolean)
          : [],
      }))
      .slice(0, 15);

    const outlineTitles = Array.isArray(mission.outline_titles)
      ? mission.outline_titles.map(String).slice(0, 15) : [];
    const title = String(mission.title || "");
    const description = String(mission.description || "");
    if (!title || outlineTitles.length < 3) {
      throw new HttpError(409, "Mission belum memiliki outline yang cukup untuk Quiz Sulit.", "MISSION_OUTLINE_MISSING");
    }

    reservation = await reserveAiQuota(quota, "generate_hard_quiz");
    await setAiUsageDetail(quota, reservation.usageId, ("Quiz Sulit (+3): " + title).slice(0, 180));
    await markAiProviderDispatched(quota, reservation.usageId, userId);

    const generated = await generateHardQuizBatch({ title, description, outlineTitles, lessons });
    const valid = validateHardQuizBatch(generated.data);

    const { data: batch, error: persistError } = await context.supabase.rpc("create_hard_quiz_batch", {
      p_mission_id: missionId,
      p_session_id: sessionId,
      p_usage_id: reservation.usageId,
      p_batch_number: batchNumber,
      p_model: generated.model,
      p_questions: valid.questions,
    });
    if (persistError || !batch) {
      console.error("Hard quiz batch persistence failed:", persistError?.code, persistError?.message);
      throw new HttpError(
        persistError?.code === "22023" || persistError?.code === "23505" ? 409 : 500,
        persistError?.message || "Batch Quiz Sulit gagal disimpan.",
        "HARD_QUIZ_PERSIST_FAILED",
      );
    }

    usageFinalized = await finalizeAiUsage(quota, {
      usageId: reservation.usageId,
      userId,
      status: "succeeded",
      model: generated.model,
      inputTokens: generated.inputTokens,
      outputTokens: generated.outputTokens,
    });

    return Response.json({
      batch,
      usage: { remaining_today: reservation.remainingToday, finalized: usageFinalized },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (reservation && !usageFinalized && userId && quotaContext) {
      await finalizeAiUsage(quotaContext, {
        usageId: reservation.usageId,
        userId,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Hard quiz generation failed",
      });
    }
    return jsonError(error);
  }
}
