import { HttpError, jsonError, readJson } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const { data, error } = await context.supabase.rpc("get_mission_groups");
    if (error) {
      console.error("Group list failed:", error.code, error.message);
      throw new HttpError(500, "Gagal memuat grup mission.", "GROUP_LIST_FAILED");
    }

    return Response.json(
      { groups: Array.isArray(data) ? data : [] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const groupId = typeof body.group_id === "string" ? body.group_id : null;

    if (!name || name.length > 60) {
      throw new HttpError(400, "Nama grup harus berisi 1–60 karakter.", "INVALID_GROUP_NAME");
    }

    const { data, error } = await context.supabase.rpc("upsert_mission_group", {
      p_name: name,
      p_group_id: groupId,
    });

    if (error) {
      if (error.code === "23505") {
        throw new HttpError(409, "Nama grup sudah digunakan.", "GROUP_NAME_EXISTS");
      }
      console.error("Group save failed:", error.code, error.message);
      throw new HttpError(500, "Gagal menyimpan grup mission.", "GROUP_SAVE_FAILED");
    }

    return Response.json({ group: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { context } = await requireUserContext(request);
    const body = await readJson(request);
    const groupId = typeof body.group_id === "string" ? body.group_id : "";

    if (!groupId) {
      throw new HttpError(400, "group_id wajib diisi.", "GROUP_ID_REQUIRED");
    }

    const { data, error } = await context.supabase.rpc("delete_mission_group", {
      p_group_id: groupId,
    });

    if (error) {
      console.error("Group deletion failed:", error.code, error.message);
      throw new HttpError(
        error.code === "42501" ? 404 : 500,
        error.code === "42501" ? "Grup tidak ditemukan." : "Gagal menghapus grup.",
        "GROUP_DELETE_FAILED",
      );
    }

    return Response.json({ result: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
