import { jsonError, HttpError } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";
import { mapMissionBundles } from "@/lib/mission/mapper";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { context } = await requireUserContext(request);

    const [{ data: missionData, error: missionError }, { data: groupData, error: groupError }] =
      await Promise.all([
        context.supabase.rpc("get_my_missions"),
        context.supabase.rpc("get_mission_groups"),
      ]);

    if (missionError) {
      console.error("Mission sync failed:", missionError.code, missionError.message);
      throw new HttpError(500, "Gagal memuat mission dari database.", "MISSION_SYNC_FAILED");
    }
    if (groupError) {
      console.error("Group sync failed:", groupError.code, groupError.message);
      throw new HttpError(500, "Gagal memuat grup mission.", "GROUP_SYNC_FAILED");
    }

    return Response.json(
      {
        missions: mapMissionBundles(missionData),
        groups: Array.isArray(groupData) ? groupData : [],
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error);
  }
}
