"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";

type AuthMode = "signin" | "signup";
type PublicConfig = { url: string; publishableKey: string };

function getSafeNext(): string {
  if (typeof window === "undefined") return "/app.html";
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

export default function LoginForm() {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);

  const isSignup = mode === "signup";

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
          auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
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

  async function handleGoogleSignIn() {
    if (!client || busy) return;
    setBusy(true);
    setMessage("");
    setIsError(false);
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", getSafeNext());
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Google OAuth gagal dimulai.");
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || busy) return;
    setBusy(true);
    setMessage("");
    setIsError(false);
    try {
      if (isSignup) {
        const callbackUrl = new URL("/auth/callback", window.location.origin);
        callbackUrl.searchParams.set("next", getSafeNext());
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: callbackUrl.toString() },
        });
        if (error) throw error;
        if (data.session) {
          window.location.replace(getSafeNext());
          return;
        }
        setMessage("Akun berhasil dibuat. Periksa email untuk mengonfirmasi alamat email sebelum masuk.");
      } else {
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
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
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-[18px] bg-brand text-white flex items-center justify-center font-display-tight text-2xl font-bold shadow-[0_4px_0_0_#C45200]">AS</div>
          <h1 id="auth-title" className="auth-title mt-5">Masuk ke ASTvibe Study AI</h1>
        </div>

        <button className="auth-primary mt-7 flex items-center justify-center gap-3" type="button" onClick={handleGoogleSignIn} disabled={!client || busy || configLoading}>
          <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.4-.4-3.5H24v6.8h11.2c-.2 1.7-1.4 4.2-4 5.9l-.1.2 5.8 4.5.4.1c4.1-3.8 6.3-9.3 6.3-14z"/><path fill="#FF3D00" d="M24 44c5.6 0 10.3-1.8 13.7-4.9l-6.5-5c-1.7 1.2-4 2-7.2 2-5.5 0-10.1-3.8-11.8-9l-.2.1-6 4.6-.1.2C9.3 39.2 16.1 44 24 44z"/><path fill="#4CAF50" d="M12.2 27.1a12 12 0 0 1 0-6.2l-.1-.2-6.1-4.7-.2.1a20 20 0 0 0 0 15.8l6.4-4.8z"/><path fill="#1976D2" d="M24 12c3.9 0 6.5 1.7 8 3.1l5.8-5.7C34.3 6.1 29.6 4 24 4 16.1 4 9.3 8.8 5.8 15.9l6.4 4.9c1.7-5.1 6.3-8.8 11.8-8.8z"/></svg>
          {configLoading ? "Menghubungkan..." : busy ? "Memproses..." : "Lanjutkan dengan Google"}
        </button>

        <div className="flex items-center gap-3 my-5"><span className="h-px bg-hairline dark:bg-darkborder flex-1" /><span className="text-xs text-ink-muted dark:text-darkmuted">atau</span><span className="h-px bg-hairline dark:bg-darkborder flex-1" /></div>

        {!showEmailForm ? (
          <button className="auth-switch w-full" type="button" onClick={() => setShowEmailForm(true)}>Masuk dengan Email</button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {isSignup ? <p className="text-sm font-semibold text-center text-ink dark:text-darktext">Buat akun baru</p> : null}
            <label className="auth-label" htmlFor="auth-email">Email</label>
            <input className="auth-input" id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" required />
            <label className="auth-label" htmlFor="auth-password">Password</label>
            <input className="auth-input" id="auth-password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} placeholder="Minimal 8 karakter" required />
            <button className="auth-primary" type="submit" disabled={!client || busy || configLoading}>{busy ? "Memproses..." : isSignup ? "Buat Akun" : "Masuk"}</button>
            <button className="auth-switch w-full" type="button" onClick={() => { setMode(isSignup ? "signin" : "signup"); setMessage(""); setIsError(false); }}>{isSignup ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}</button>
          </form>
        )}

        {message ? <p className={`auth-message${isError ? " error" : ""}`} role="status" aria-live="polite">{message}</p> : null}
      </section>
    </main>
  );
}
