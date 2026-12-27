import { HttpError } from "@/lib/api/http";

export type QuotaContext = {
  url: string;
  publishableKey: string;
  accessToken: string;
};

export type AiOperation = "create_mission" | "append_lessons" | "generate_hard_quiz" | "other";

async function callQuotaFunction(
  context: QuotaContext,
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const endpoint = new URL("/functions/v1/astvibe-ai-quota", context.url);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: context.publishableKey,
      Authorization: `Bearer ${context.accessToken}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify(body),
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = await response.json() as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const code = typeof payload.code === "string" ? payload.code : "AI_QUOTA_FAILED";
    const message = typeof payload.error === "string" ? payload.error : "Operasi kuota AI gagal.";

    if (response.status === 429 || code === "54000") {
      throw new HttpError(429, "Batas penggunaan AI harian sudah tercapai. Coba lagi setelah kuota reset.", "AI_DAILY_LIMIT");
    }
    if (response.status === 409 || code === "55P03") {
      throw new HttpError(409, "Masih ada permintaan AI yang sedang diproses. Tunggu sebentar lalu coba lagi.", "AI_REQUEST_PENDING");
    }
    if (response.status === 401 || response.status === 403) {
      console.error("AI quota Edge Function authorization failed:", response.status, code, message);
      // An upstream quota-service auth failure is not proof that the user's
      // application session is invalid. Return 502 so the browser auth bridge
      // does not sign the user out on this downstream failure.
      throw new HttpError(
        502,
        "Layanan verifikasi kuota AI menolak permintaan. Sesi aplikasi tetap aktif; coba lagi beberapa saat.",
        "AI_QUOTA_AUTH_FAILED",
      );
    }

    console.error("AI quota Edge Function failed:", code, message);
    throw new HttpError(503, "Layanan kuota AI sedang tidak tersedia. Silakan coba lagi.", code);
  }

  const data = payload.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new HttpError(503, "Respons layanan kuota AI tidak valid.", "AI_QUOTA_INVALID_RESPONSE");
  }
  return data as Record<string, unknown>;
}

export async function reserveAiQuota(
  context: QuotaContext,
  operation: AiOperation,
) {
  const requestId = crypto.randomUUID();
  const reservation = await callQuotaFunction(context, {
    action: "reserve",
    operation,
    request_id: requestId,
  });

  const usageId = typeof reservation.usage_id === "string" ? reservation.usage_id : "";
  if (!usageId) {
    throw new HttpError(503, "Server tidak menerima ID reservasi kuota yang valid.", "AI_QUOTA_INVALID_RESPONSE");
  }

  return {
    usageId,
    requestId,
    remainingToday:
      typeof reservation.remaining_today === "number" ? reservation.remaining_today : null,
  };
}

export async function markAiProviderDispatched(
  context: QuotaContext,
  usageId: string,
  userId: string,
): Promise<void> {
  await callQuotaFunction(context, {
    action: "dispatch",
    usage_id: usageId,
    user_id: userId,
  });
}

export async function finalizeAiUsage(
  context: QuotaContext,
  input: {
    usageId: string;
    userId: string;
    status: "succeeded" | "failed";
    model?: string | null;
    inputTokens?: number | null;
    outputTokens?: number | null;
    errorMessage?: string | null;
  },
): Promise<boolean> {
  try {
    await callQuotaFunction(context, {
      action: "finalize",
      usage_id: input.usageId,
      user_id: input.userId,
      status: input.status,
      model: input.model ?? null,
      input_tokens: input.inputTokens ?? null,
      output_tokens: input.outputTokens ?? null,
      error_message: input.errorMessage?.slice(0, 1000) ?? null,
    });
    return true;
  } catch (error) {
    console.error("AI usage finalization failed:", error);
    return false;
  }
}

export async function getAiQuotaSummary(context: QuotaContext) {
  return callQuotaFunction(context, { action: "summary" });
}

export async function setAiUsageDetail(
  context: QuotaContext,
  usageId: string,
  detail: string,
) {
  return callQuotaFunction(context, {
    action: "detail",
    usage_id: usageId,
    detail,
  });
}
