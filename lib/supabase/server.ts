import { createSupabaseContext, fromSupabaseUrl } from "@supabase/server";
import { HttpError } from "@/lib/api/http";

function requiredEnv(name: string, fallback?: string): string {
  const value = process.env[name] || (fallback ? process.env[fallback] : undefined);
  if (!value) {
    throw new HttpError(
      503,
      `Konfigurasi server belum lengkap: ${name}.`,
      "SERVER_CONFIGURATION_MISSING",
    );
  }
  return value;
}

export async function requireUserContext(request: Request) {
  const url = requiredEnv("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = requiredEnv(
    "SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  );
  const secretKey = requiredEnv(
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  );

  let jwksUrl: URL;
  try {
    jwksUrl = new URL(
      process.env.SUPABASE_JWKS_URL ||
        "/auth/v1/.well-known/jwks.json",
      url,
    );
  } catch {
    throw new HttpError(503, "SUPABASE_URL tidak valid.", "SERVER_CONFIGURATION_INVALID");
  }

  const { data, error } = await createSupabaseContext(request, {
    auth: "user",
    issuer: fromSupabaseUrl(url),
    env: {
      url,
      publishableKeys: { default: publishableKey },
      secretKeys: { default: secretKey },
      jwks: jwksUrl,
    },
  });

  if (error || !data?.userClaims) {
    throw new HttpError(
      error?.status || 401,
      "Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.",
      "UNAUTHENTICATED",
    );
  }

  const claims = data.userClaims as Record<string, unknown>;
  const jwtClaims = data.jwtClaims as Record<string, unknown> | null;
  const userId = String(claims.id || claims.sub || jwtClaims?.sub || "");

  if (!userId) {
    throw new HttpError(401, "Identitas pengguna tidak ditemukan.", "UNAUTHENTICATED");
  }

  return {
    context: data,
    userId,
    email: typeof claims.email === "string" ? claims.email : null,
  };
}
