import { createClient } from "@supabase/supabase-js";
import { HttpError } from "@/lib/api/http";

function requiredEnv(name: string, fallback?: string): string {
  const value = process.env[name] || (fallback ? process.env[fallback] : undefined);
  if (!value) {
    throw new HttpError(503, `Konfigurasi server belum lengkap: ${name}.`, "SERVER_CONFIGURATION_MISSING");
  }
  return value;
}

function bearerToken(request: Request): string {
  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) {
    throw new HttpError(401, "Sesi masuk tidak ditemukan. Silakan masuk kembali.", "UNAUTHENTICATED");
  }
  return match[1];
}

export async function requireUserContext(request: Request) {
  const url = requiredEnv("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = requiredEnv(
    "SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  );
  const accessToken = bearerToken(request);

  const supabase = createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });

  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error || !data.user) {
    throw new HttpError(401, "Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.", "UNAUTHENTICATED");
  }

  return {
    context: { supabase },
    quota: {
      url,
      publishableKey,
      accessToken,
    },
    userId: data.user.id,
    email: data.user.email || null,
    user: data.user,
  };
}
