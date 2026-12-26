import { HttpError } from "@/lib/api/http";

type AdminClient = {
  rpc: (
    name: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{
    data: unknown;
    error: { code?: string; message?: string } | null;
  }>;
};

export type AiOperation = "create_mission" | "append_lessons" | "other";

export async function reserveAiQuota(
  admin: AdminClient,
  userId: string,
  operation: AiOperation,
) {
  const requestId = crypto.randomUUID();
  const { data, error } = await admin.rpc("reserve_ai_quota", {
    p_user_id: userId,
    p_operation: operation,
    p_request_id: requestId,
  });

  if (error) {
    if (error.code === "54000") {
      throw new HttpError(429, "Batas penggunaan AI harian sudah tercapai. Coba lagi setelah kuota reset.", "AI_DAILY_LIMIT");
    }
    if (error.code === "55P03") {
      throw new HttpError(409, "Masih ada permintaan AI yang sedang diproses. Tunggu sebentar lalu coba lagi.", "AI_REQUEST_PENDING");
    }
    console.error("AI quota reservation failed:", error.code, error.message);
    throw new HttpError(503, "Layanan AI sedang tidak tersedia. Silakan coba lagi.", "AI_QUOTA_UNAVAILABLE");
  }

  const reservation = data as Record<string, unknown>;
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
  admin: AdminClient,
  usageId: string,
  userId: string,
): Promise<void> {
  const { error } = await admin.rpc("mark_ai_provider_dispatched", {
    p_usage_id: usageId,
    p_user_id: userId,
  });
  if (error) {
    console.error("AI provider dispatch could not be recorded:", error.code, error.message);
    throw new HttpError(503, "Tidak dapat mengamankan pencatatan penggunaan AI. Coba lagi.", "AI_DISPATCH_FAILED");
  }
}

export async function finalizeAiUsage(
  admin: AdminClient,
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
  const { error } = await admin.rpc("finalize_ai_usage", {
    p_usage_id: input.usageId,
    p_user_id: input.userId,
    p_status: input.status,
    p_model: input.model ?? null,
    p_input_tokens: input.inputTokens ?? null,
    p_output_tokens: input.outputTokens ?? null,
    p_error_message: input.errorMessage?.slice(0, 1000) ?? null,
  });

  if (error) {
    console.error("AI usage finalization failed:", error.code, error.message);
    return false;
  }
  return true;
}
