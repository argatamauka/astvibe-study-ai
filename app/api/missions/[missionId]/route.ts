import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ missionId: string }>;
};

export async function DELETE(request: Request, routeContext: RouteContext) {
  try {
    const { context } = await requireUserContext(request);
    const { missionId } = await routeContext.params;

    if (!missionId) {
      throw new HttpError(400, "mission_id wajib diisi.", "MISSION_ID_REQUIRED");
    }

    const { data, error } = await context.supabase.rpc("delete_mission", {
      p_mission_id: missionId,
    });

    if (error) {
      console.error("Mission deletion failed:", error.code, error.message);
      throw new HttpError(
        error.code === "42501" ? 404 : 500,
        error.code === "42501" ? "Mission tidak ditemukan." : "Gagal menghapus mission.",
        "MISSION_DELETE_FAILED",
      );
    }

    return Response.json({ result: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, routeContext: RouteContext) {
  try {
    const { context } = await requireUserContext(request);
    const { missionId } = await routeContext.params;
    const body = await readJson(request);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const goal = typeof body.goal === "string" ? body.goal.trim() : "";
    const groupId = body.group_id === null || body.group_id === "" ? null : typeof body.group_id === "string" ? body.group_id : undefined;

    if (!missionId || !title || title.length > 160 || description.length > 2000 || goal.length > 2000 || groupId === undefined) {
      throw new HttpError(400, "Detail Mission tidak valid.", "INVALID_MISSION_DETAILS");
    }

    const { data, error } = await context.supabase.rpc("update_mission_details", {
      p_mission_id: missionId,
      p_title: title,
      p_description: description,
      p_goal: goal,
      p_group_id: groupId,
    });
    if (error) {
      console.error("Mission update failed:", error.code, error.message);
      throw new HttpError(error.code === "42501" ? 404 : 422, error.code === "42501" ? "Mission atau grup tidak ditemukan." : "Gagal memperbarui Mission.", "MISSION_UPDATE_FAILED");
    }
    return Response.json({ result: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
