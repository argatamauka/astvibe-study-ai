"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

type PublicConfig = {
  url: string;
  publishableKey: string;
};

function getSafeNext(): string {
  const candidate = new URLSearchParams(window.location.search).get("next");
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) return "/app.html";

  try {
    const target = new URL(candidate, window.location.origin);
    if (target.origin !== window.location.origin) return "/app.html";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/app.html";
  }
}

export default function AuthCallback() {
  const [message, setMessage] = useState("Memverifikasi email dan menyiapkan sesi...");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const configResponse = await fetch("/api/client-config", { cache: "no-store" });
        const config = await configResponse.json() as PublicConfig & { error?: string };
        if (!configResponse.ok || !config.url || !config.publishableKey) {
          throw new Error(config.error || "Konfigurasi Supabase tidak tersedia.");
        }

        const supabase = createClient(config.url, config.publishableKey, {
          auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
        });

        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          const { data, error } = await supabase.auth.getSession();
          if (error || !data.session) {
            throw new Error("Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.");
          }
        }

        if (active) {
          window.location.replace(getSafeNext());
        }
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : "Verifikasi email gagal.");
        }
      }
    })();

    return () => { active = false; };
  }, []);

  return (
    <main className="auth-page">
      <section className="auth-card" aria-live="polite">
        <div className="auth-brand">ASTvibe <span>Study AI</span></div>
        <h1 className="auth-title">Verifikasi akun</h1>
        <p className="auth-muted">{message}</p>
        <a className="auth-primary" href="/login" style={{ textDecoration: "none" }}>
          Kembali ke halaman masuk
        </a>
      </section>
    </main>
  );
}
