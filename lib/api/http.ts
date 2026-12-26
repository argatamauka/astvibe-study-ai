export class HttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

export function jsonError(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json(
      {
        error: error.message,
        ...(error.code ? { code: error.code } : {}),
      },
      {
        status: error.status,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  console.error("ASTvibe API error:", error);
  return Response.json(
    { error: "Terjadi kesalahan pada server. Silakan coba lagi." },
    {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export function assertRecord(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "Format request tidak valid.", "INVALID_BODY");
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 32_000) {
    throw new HttpError(413, "Ukuran request terlalu besar.", "BODY_TOO_LARGE");
  }

  let value: unknown;
  try {
    value = await request.json();
  } catch {
    throw new HttpError(400, "Body request harus berupa JSON yang valid.", "INVALID_JSON");
  }

  assertRecord(value);
  return value;
}
