import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const body = await readJson(request);
    const missionId = typeof body.mission_id === "string" ? body.mission_id : "";
    const groupId =
      body.group_id === null || body.group_id === ""
        ? null
        : typeof body.group_id === "string"
          ? body.group_id
          : undefined;

    if (!missionId || groupId === undefined) {
      throw new HttpError(400, "Mission dan grup yang valid wajib dipilih.", "INVALID_GROUP_ASSIGNMENT");
    }

    const { data, error } = await context.supabase.rpc("set_mission_group", {
      p_mission_id: missionId,
      p_group_id: groupId,
    });

    if (error) {
      console.error("Mission group assignment failed:", error.code, error.message);
      throw new HttpError(
        error.code === "42501" ? 404 : 500,
        error.code === "42501" ? "Mission atau grup tidak ditemukan." : "Gagal mengubah grup mission.",
        "MISSION_GROUP_UPDATE_FAILED",
      );
    }

    return Response.json({ result: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
