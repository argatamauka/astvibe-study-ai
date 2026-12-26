import { createClient } from "npm:@supabase/supabase-js@2";

type QuotaAction = "reserve" | "dispatch" | "finalize";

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

function readNamedKey(variable: string, fallback?: string): string {
  const raw = Deno.env.get(variable);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.default === "string" && parsed.default) return parsed.default;
    } catch {
      // Continue to legacy fallback for projects that have not migrated key formats.
    }
  }
  const legacy = fallback ? Deno.env.get(fallback) : undefined;
  if (legacy) return legacy;
  throw new Error(`Missing Supabase runtime key: ${variable}`);
}

const supabaseUrl = Deno.env.get("SUPABASE_URL");
if (!supabaseUrl) throw new Error("SUPABASE_URL is not configured.");

const publishableKey = readNamedKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const secretKey = readNamedKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");

const supabaseAdmin = createClient(supabaseUrl, secretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") {
    return jsonError(405, "METHOD_NOT_ALLOWED", "Gunakan POST.");
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonError(401, "UNAUTHENTICATED", "Sesi pengguna tidak valid.");
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { headers: { Authorization: authorization } },
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    return jsonError(401, "UNAUTHENTICATED", "Sesi pengguna tidak valid.");
  }
  const userId = userData.user.id;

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

  if (action === "reserve") {
    const operation = body.operation;
    const requestId = body.request_id;
    if (
      !["create_mission", "append_lessons", "other"].includes(String(operation)) ||
      !isUuid(requestId)
    ) {
      return jsonError(400, "INVALID_QUOTA_REQUEST", "Permintaan reservasi kuota tidak valid.");
    }

    const { data, error } = await supabaseAdmin.rpc("reserve_ai_quota", {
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

  const usageId = body.usage_id;
  if (!isUuid(usageId) || body.user_id !== userId) {
    return jsonError(400, "INVALID_USAGE_REFERENCE", "Referensi penggunaan AI tidak valid.");
  }

  if (action === "dispatch") {
    const { data, error } = await supabaseAdmin.rpc("mark_ai_provider_dispatched", {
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

    const { data, error } = await supabaseAdmin.rpc("finalize_ai_usage", {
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
});

