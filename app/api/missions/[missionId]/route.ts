import { HttpError, jsonError } from "@/lib/api/http";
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
