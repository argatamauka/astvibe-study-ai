"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type AuthMode = "signin" | "signup";

type PublicConfig = {
  url: string;
  publishableKey: string;
};

function getSafeNext(): string {
  if (typeof window === "undefined") return "/app.html";
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/app.html";
}

export default function LoginForm() {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);

  const isSignup = mode === "signup";
  const heading = useMemo(() => isSignup ? "Mulai perjalanan belajarmu." : "Selamat datang kembali.", [isSignup]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/client-config", { cache: "no-store" });
        const config = await response.json() as PublicConfig & { error?: string };
        if (!response.ok || !config.url || !config.publishableKey) {
          throw new Error(config.error || "Konfigurasi Supabase belum tersedia di server.");
        }
        const supabase = createClient(config.url, config.publishableKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        });
        const { data } = await supabase.auth.getSession();
        if (data.session && active) {
          window.location.replace(getSafeNext());
          return;
        }
        if (active) setClient(supabase);
      } catch (error) {
        if (active) {
          setIsError(true);
          setMessage(error instanceof Error ? error.message : "Gagal menghubungkan Supabase.");
        }
      } finally {
        if (active) setConfigLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || busy) return;
    setBusy(true);
    setMessage("");
    setIsError(false);

    try {
      if (isSignup) {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getSafeNext())}`,
          },
        });
        if (error) throw error;

        if (data.session) {
          window.location.replace(getSafeNext());
          return;
        }

        setMessage("Akun berhasil dibuat. Periksa email untuk mengonfirmasi alamat email sebelum masuk.");
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        window.location.replace(getSafeNext());
        return;
      }
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Autentikasi gagal. Periksa kembali data masuk.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">ASTvibe <span>Study AI</span></div>
        <div style={{ marginTop: 25 }}>
          <span className="auth-eyebrow">Ruang belajar terstruktur</span>
          <h1 id="auth-title" className="auth-title">{heading}</h1>
          <p className="auth-muted">
            Simpan mission dan progres belajarmu dengan akun ASTvibe Study AI.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="auth-label" htmlFor="auth-email">Email</label>
          <input
            className="auth-input"
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@email.com"
            required
          />

          <label className="auth-label" htmlFor="auth-password">Password</label>
          <input
            className="auth-input"
            id="auth-password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            placeholder="Minimal 8 karakter"
            required
          />

          <button className="auth-primary" type="submit" disabled={!client || busy || configLoading}>
            {configLoading ? "Menghubungkan..." : busy ? "Memproses..." : isSignup ? "Buat Akun" : "Masuk"}
          </button>
        </form>

        <button
          className="auth-switch"
          type="button"
          onClick={() => {
            setMode(isSignup ? "signin" : "signup");
            setMessage("");
            setIsError(false);
          }}
        >
          {isSignup ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
        </button>

        {message ? (
          <p className={`auth-message${isError ? " error" : ""}`} role="status" aria-live="polite">
            {message}
          </p>
        ) : null}

        <p className="auth-footnote">
          Dengan masuk, kamu menyimpan progres belajar di akunmu. API key Gemini tidak pernah dikirim ke browser.
        </p>
      </section>
    </main>
  );
}
