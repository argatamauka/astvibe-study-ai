import { withSupabase } from "npm:@supabase/server@1";

type QuotaAction = "reserve" | "dispatch" | "finalize" | "summary" | "detail";

function jsonError(status: number, code: string, message: string) {
  return Response.json(
    { error: message, code },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

Deno.serve(withSupabase({ auth: "user" }, async (request, ctx) => {
  if (request.method !== "POST") {
    return jsonError(405, "METHOD_NOT_ALLOWED", "Gunakan POST.");
  }

  // @supabase/server normalizes the authenticated identity as userClaims.id.
  // The raw JWT subject is available on jwtClaims.sub, not userClaims.sub.
  const userId = ctx.userClaims?.id;
  if (!userId) {
    return jsonError(401, "UNAUTHENTICATED", "Sesi pengguna tidak valid.");
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return jsonError(400, "INVALID_BODY", "Body harus berupa JSON object.");
    }
    body = raw as Record<string, unknown>;
  } catch {
    return jsonError(400, "INVALID_JSON", "Body JSON tidak valid.");
  }

  const action = body.action as QuotaAction;
  const admin = ctx.supabaseAdmin;

  if (action === "reserve") {
    const operation = body.operation;
    const requestId = body.request_id;

    if (
      !["create_mission", "append_lessons", "generate_hard_quiz", "other"].includes(String(operation)) ||
      !isUuid(requestId)
    ) {
      return jsonError(400, "INVALID_QUOTA_REQUEST", "Permintaan reservasi kuota tidak valid.");
    }

    const { data, error } = await admin.rpc("reserve_ai_quota", {
      p_user_id: userId,
      p_operation: operation,
      p_request_id: requestId,
    });

    if (error) {
      const status = error.code === "54000" ? 429
        : error.code === "55P03" ? 409
        : error.code === "42501" ? 403 : 503;
      return jsonError(status, error.code || "AI_QUOTA_FAILED", error.message || "Reservasi kuota AI gagal.");
    }
    return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "summary") {
    const { data, error } = await admin.rpc("get_ai_quota_summary", {
      p_user_id: userId,
    });

    if (error) {
      return jsonError(
        error.code === "42501" ? 403 : 503,
        error.code || "AI_QUOTA_SUMMARY_FAILED",
        error.message || "Ringkasan kuota AI gagal dimuat.",
      );
    }
    return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "detail") {
    const usageId = typeof body.usage_id === "string" ? body.usage_id : "";
    const detail = typeof body.detail === "string" ? body.detail.trim() : "";
    if (!isUuid(usageId) || !detail || detail.length > 180) {
      return jsonError(400, "INVALID_AI_USAGE_DETAIL", "Detail penggunaan AI tidak valid.");
    }
    const { data, error } = await admin.rpc("set_ai_usage_detail", {
      p_user_id: userId,
      p_usage_id: usageId,
      p_detail: detail,
    });
    if (error) {
      return jsonError(503, error.code || "AI_USAGE_DETAIL_FAILED", error.message || "Detail penggunaan AI gagal disimpan.");
    }
    return Response.json({ data: { updated: data === true } }, { headers: { "Cache-Control": "no-store" } });
  }

  const usageId = body.usage_id;
  if (!isUuid(usageId) || body.user_id !== userId) {
    return jsonError(400, "INVALID_USAGE_REFERENCE", "Referensi penggunaan AI tidak valid.");
  }

  if (action === "dispatch") {
    const { data, error } = await admin.rpc("mark_ai_provider_dispatched", {
      p_usage_id: usageId,
      p_user_id: userId,
    });

    if (error) {
      return jsonError(
        error.code === "42501" ? 403 : 409,
        error.code || "AI_DISPATCH_FAILED",
        error.message || "Pencatatan dispatch gagal.",
      );
    }
    return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
  }

  if (action === "finalize") {
    const status = body.status;
    const model = typeof body.model === "string" ? body.model.slice(0, 120) : null;
    const inputTokens = body.input_tokens === null || body.input_tokens === undefined
      ? null : Number(body.input_tokens);
    const outputTokens = body.output_tokens === null || body.output_tokens === undefined
      ? null : Number(body.output_tokens);
    const errorMessage = typeof body.error_message === "string"
      ? body.error_message.slice(0, 1000) : null;

    if (
      !["succeeded", "failed"].includes(String(status)) ||
      (inputTokens !== null && (!Number.isSafeInteger(inputTokens) || inputTokens < 0)) ||
      (outputTokens !== null && (!Number.isSafeInteger(outputTokens) || outputTokens < 0))
    ) {
      return jsonError(400, "INVALID_FINALIZATION", "Data finalisasi kuota tidak valid.");
    }

    const { data, error } = await admin.rpc("finalize_ai_usage", {
      p_usage_id: usageId,
      p_user_id: userId,
      p_status: status,
      p_model: model,
      p_input_tokens: inputTokens,
      p_output_tokens: outputTokens,
      p_error_message: errorMessage,
    });

    if (error) {
      return jsonError(
        error.code === "42501" ? 403 : 409,
        error.code || "AI_FINALIZE_FAILED",
        error.message || "Finalisasi kuota gagal.",
      );
    }
    return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
  }

  return jsonError(400, "UNKNOWN_ACTION", "Aksi kuota AI tidak dikenal.");
}));
