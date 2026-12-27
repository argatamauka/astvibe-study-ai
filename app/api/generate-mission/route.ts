import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { generateInitialMission } from "@/lib/gemini/client";
import { validateInitialMission } from "@/lib/gemini/schema";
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
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const goals = typeof body.goals === "string" ? body.goals.trim() : "";
    const groupId =
      body.group_id === null || body.group_id === ""
        ? null
        : typeof body.group_id === "string"
          ? body.group_id
          : undefined;

    if (!title || title.length > 160 || !description || description.length > 2_000 || goals.length > 2_000) {
      throw new HttpError(400, "Judul, deskripsi, atau target mission tidak valid.", "INVALID_MISSION_INPUT");
    }
    if (groupId === undefined || (groupId !== null && !UUID_PATTERN.test(groupId))) {
      throw new HttpError(400, "Grup mission tidak valid.", "INVALID_GROUP_ID");
    }
    if (!process.env.GEMINI_API_KEY) {
      throw new HttpError(503, "Gemini belum dikonfigurasi di server.", "GEMINI_NOT_CONFIGURED");
    }

    reservation = await reserveAiQuota(quota, "create_mission");
    await setAiUsageDetail(quota, reservation.usageId, ("Generate Mission: " + title).slice(0, 180));
    await markAiProviderDispatched(quota, reservation.usageId, userId);

    const generated = await generateInitialMission({ title, description, goals });
    const valid = validateInitialMission(generated.data);

    const lessonPayload = valid.lessons.map((lesson, index) => {
      const { quiz, ...lessonContent } = lesson;
      return {
        ...lessonContent,
        order_index: index + 1,
        quizzes: quiz,
      };
    });

    const { data: createData, error: createError } = await context.supabase.rpc("create_mission_atomic", {
      p_usage_id: reservation.usageId,
      p_title: title,
      p_description: description,
      p_goal: goals,
      p_group_id: groupId,
      p_outline_titles: valid.outline_titles,
      p_lessons: lessonPayload,
    });

    if (createError) {
      console.error("Atomic mission creation failed:", createError.code, createError.message);
      throw new HttpError(
        createError.code === "42501" ? 403 : 422,
        createError.code === "42501"
          ? "Grup mission tidak ditemukan atau bukan milik akun ini."
          : "Mission gagal disimpan ke database. Silakan coba lagi.",
        "MISSION_PERSIST_FAILED",
      );
    }

    const createResult = createData as Record<string, unknown>;
    const missionId = typeof createResult?.mission_id === "string" ? createResult.mission_id : "";
    if (!missionId) {
      throw new HttpError(500, "Database tidak mengembalikan ID mission.", "MISSION_ID_MISSING");
    }

    const { data: xpAwarded, error: xpError } = await context.supabase.rpc('award_astvibe_xp', {
      p_event_type: 'mission_generated',
      p_source_id: reservation.usageId,
    });
    if (xpError) console.error('Mission EXP award failed:', xpError.code, xpError.message);

    usageFinalized = await finalizeAiUsage(quota, {
      usageId: reservation.usageId,
      userId,
      status: "succeeded",
      model: generated.model,
      inputTokens: generated.inputTokens,
      outputTokens: generated.outputTokens,
    });

    const { data: bundle, error: bundleError } = await context.supabase.rpc("get_mission_bundle", {
      p_mission_id: missionId,
    });

    if (bundleError || !bundle) {
      console.error("Mission was saved but could not be reloaded:", bundleError?.code, bundleError?.message);
      return Response.json(
        {
          mission_id: missionId,
          reload_required: true,
          usage_finalized: usageFinalized,
          xp_awarded: Boolean(xpAwarded),
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return Response.json(
      {
        mission: mapMissionBundle(bundle),
        usage: {
          remaining_today: reservation.remainingToday,
          finalized: usageFinalized,
          xp_awarded: Boolean(xpAwarded),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (reservation && !usageFinalized && userId && authQuotaContext) {
      await finalizeAiUsage(
        authQuotaContext,
        {
          usageId: reservation.usageId,
          userId,
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Mission generation failed",
        },
      );
    }
    return jsonError(error);
  }
}
