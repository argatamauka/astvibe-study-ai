import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { generateNextLessons } from "@/lib/gemini/client";
import { validateNextLessons } from "@/lib/gemini/schema";
import { reserveAiQuota, markAiProviderDispatched, finalizeAiUsage, setAiUsageDetail } from "@/lib/ai/quota";
import { mapMissionBundle } from "@/lib/mission/mapper";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  let reservation: Awaited<ReturnType<typeof reserveAiQuota>> | null = null;
  let usageFinalized = false;
  let userId = "";
  let authQuotaContext: import("@/lib/ai/quota").QuotaContext | null = null;

  try {
    const auth = await requireUserContext(request);
    const { context, quota } = auth;
    userId = auth.userId;
    authQuotaContext = quota;
    
    const body = await readJson(request);
    const missionId = typeof body.mission_id === "string" ? body.mission_id : "";
    const startIndex = Number.isInteger(body.start_index) ? Number(body.start_index) : null;

    if (!UUID_PATTERN.test(missionId)) {
      throw new HttpError(400, "ID mission tidak valid.", "INVALID_MISSION_ID");
    }
    if (!process.env.GEMINI_API_KEY) {
      throw new HttpError(503, "Gemini belum dikonfigurasi di server.", "GEMINI_NOT_CONFIGURED");
    }

    const { data: currentBundle, error: bundleError } = await context.supabase.rpc("get_mission_bundle", {
      p_mission_id: missionId,
    });

    if (bundleError || !currentBundle) {
      throw new HttpError(404, "Mission tidak ditemukan.", "MISSION_NOT_FOUND");
    }

    const bundle = currentBundle as Record<string, unknown>;
    const mission = bundle.mission as Record<string, unknown>;
    const existingLessons = Array.isArray(bundle.lessons) ? bundle.lessons : [];
    const outline = Array.isArray(mission?.outline_titles) ? mission.outline_titles as string[] : [];
    const existingCount = existingLessons.length;

    if (startIndex !== null && startIndex !== existingCount) {
      throw new HttpError(409, "Progress mission berubah. Muat ulang daftar lesson sebelum melanjutkan.", "MISSION_PROGRESS_CHANGED");
    }
    if (existingCount >= outline.length) {
      throw new HttpError(409, "Semua lesson dalam outline sudah dibuat.", "MISSION_OUTLINE_COMPLETE");
    }

    const lastLesson = existingLessons[existingLessons.length - 1] as Record<string, unknown> | undefined;
    if (!lastLesson || lastLesson.status !== "completed") {
      throw new HttpError(409, "Selesaikan kuis lesson terakhir terlebih dahulu.", "PREVIOUS_LESSON_NOT_COMPLETED");
    }

    const expectedTitles = outline.slice(existingCount, Math.min(existingCount + 2, outline.length));
    if (expectedTitles.length < 1 || expectedTitles.length > 2) {
      throw new HttpError(409, "Tidak ada lesson berikutnya untuk dibuat.", "NO_NEXT_LESSONS");
    }

    reservation = await reserveAiQuota(quota, "append_lessons");
    await setAiUsageDetail(quota, reservation.usageId, ("Generate +2 Lesson: " + String(mission.title || "Mission")).slice(0, 180));
    await markAiProviderDispatched(quota, reservation.usageId, userId);

    const generated = await generateNextLessons({
      title: String(mission.title || ""),
      description: String(mission.description || ""),
      expectedTitles,
    });
    const lessons = validateNextLessons(generated.data, expectedTitles);

    const lessonPayload = lessons.map((lesson, index) => {
      const { quiz, ...lessonContent } = lesson;
      return {
        ...lessonContent,
        order_index: existingCount + index + 1,
        quizzes: quiz,
      };
    });

    const { error: appendError } = await context.supabase.rpc("append_lessons_atomic", {
      p_mission_id: missionId,
      p_usage_id: reservation.usageId,
      p_lessons: lessonPayload,
    });

    if (appendError) {
      console.error("Atomic lesson append failed:", appendError.code, appendError.message);
      throw new HttpError(422, "Lesson baru gagal disimpan. Silakan coba lagi.", "LESSON_PERSIST_FAILED");
    }

    const { data: xpAwarded, error: xpError } = await context.supabase.rpc('award_astvibe_xp', {
      p_event_type: 'lesson_generated',
      p_source_id: reservation.usageId,
    });
    if (xpError) console.error('Lesson EXP award failed:', xpError.code, xpError.message);

    usageFinalized = await finalizeAiUsage(quota, {
      usageId: reservation.usageId,
      userId,
      status: "succeeded",
      model: generated.model,
      inputTokens: generated.inputTokens,
      outputTokens: generated.outputTokens,
    });

    const { data: missionList, error: updatedBundleError } = await context.supabase.rpc("get_my_missions");
    const updatedBundle = Array.isArray(missionList)
      ? missionList.find((item) => {
          const value = item as Record<string, unknown>;
          const mission = value.mission as Record<string, unknown> | undefined;
          return mission?.id === missionId;
        })
      : null;

    if (updatedBundleError || !updatedBundle) {
      console.error("Lessons were saved but could not be reloaded:", updatedBundleError?.code, updatedBundleError?.message);
      return Response.json(
        { mission_id: missionId, reload_required: true, usage_finalized: usageFinalized, xp_awarded: Boolean(xpAwarded) },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const updatedMission = mapMissionBundle(updatedBundle);
    return Response.json(
      {
        mission: updatedMission,
        lessons: updatedMission.lessons.slice(existingCount),
        usage: {
          remaining_today: reservation.remainingToday,
          finalized: usageFinalized,
          xp_awarded: Boolean(xpAwarded),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (reservation && !usageFinalized && userId) {
      if (authQuotaContext) await finalizeAiUsage(authQuotaContext, {
        usageId: reservation.usageId,
        userId,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Lesson append failed",
      });
    }
    return jsonError(error);
  }
}
