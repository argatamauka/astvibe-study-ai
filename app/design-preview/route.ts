import { brotliDecompressSync } from "node:zlib";
import { createHash } from "node:crypto";
import { PART_0 } from "./payload/part0";
import { PART_1 } from "./payload/part1";
import { PART_2 } from "./payload/part2";
import { PART_3 } from "./payload/part3";
import { PART_4 } from "./payload/part4";
import { PART_5 } from "./payload/part5";
import { PART_6 } from "./payload/part6";
import { PART_7 } from "./payload/part7";
import { PART_8 } from "./payload/part8";
import { PART_9 } from "./payload/part9";
import { PART_10 } from "./payload/part10";
import { PART_11 } from "./payload/part11";
import { PART_12 } from "./payload/part12";
import { PART_13 } from "./payload/part13";
import { PART_14 } from "./payload/part14";
import { PART_15 } from "./payload/part15";
import { PART_16 } from "./payload/part16";
import { PART_17 } from "./payload/part17";
import { PART_18 } from "./payload/part18";
import { PART_19 } from "./payload/part19";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encodedPrototype = [
  PART_0, PART_1, PART_2, PART_3, PART_4, PART_5, PART_6, PART_7, PART_8, PART_9, PART_10, PART_11, PART_12, PART_13, PART_14, PART_15, PART_16, PART_17, PART_18, PART_19
].join("");

const expectedSha256 = "1eb3db428a919bafb2e1cba6275a25e87cc1c9641baab585a159503b3c5e1124";

function getClerkScripts() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const encodedDomain = publishableKey.split("_")[2] ?? "";
  const frontendApi = encodedDomain
    ? Buffer.from(encodedDomain, "base64").toString("utf8").replace(/[$]$/, "")
    : "";

  const configured = publishableKey.startsWith("pk_") &&
    /^[a-z0-9.-]+$/i.test(frontendApi);

  if (!configured) {
    return {
      configured: false,
      html: '<script>window.__ASTVIBE_CLERK_CONFIGURED__ = false;</script>',
    };
  }

  const safeKey = publishableKey.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return {
    configured: true,
    html: `
      <script>window.__ASTVIBE_CLERK_CONFIGURED__ = true;</script>
      <script defer crossorigin="anonymous" src="https://${frontendApi}/npm/@clerk/ui@1/dist/ui.browser.js"></script>
      <script defer crossorigin="anonymous" data-clerk-publishable-key="${safeKey}" src="https://${frontendApi}/npm/@clerk/clerk-js@6/dist/clerk.browser.js"></script>
    `,
  };
}

export async function GET() {
  const html = brotliDecompressSync(Buffer.from(encodedPrototype, "base64"));
  const actualSha256 = createHash("sha256").update(html).digest("hex");

  if (actualSha256 !== expectedSha256) {
    return new Response("Uploaded ASTvibe prototype integrity check failed.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  let sourceHtml = html.toString("utf8");

  const replaceRegion = (source: string, startMarker: string, endMarker: string, replacement: string): string | null => {
    const start = source.indexOf(startMarker);
    const end = source.indexOf(endMarker, start);
    if (start < 0 || end < 0 || end <= start) return null;
    return source.slice(0, start) + replacement + source.slice(end);
  };

  const mountReplacement = "      function mountClerkSignIn() {\n        const googleButton = document.querySelector('[data-action=\"google-login-real\"]');\n        const emailForm = document.getElementById('form-email-login');\n        if (!googleButton && !emailForm) return;\n\n        const openClerkSignIn = (initialValues = {}, withSignUp = true) => {\n          if (!window.Clerk || !window.__ASTVIBE_CLERK_CONFIGURED__) {\n            showToast('Layanan login belum tersedia. Muat ulang halaman atau periksa konfigurasi Clerk.', 'error');\n            return;\n          }\n\n          if (window.Clerk.isSignedIn) {\n            applyClerkUser(window.Clerk.user);\n            return;\n          }\n\n          try {\n            window.Clerk.openSignIn({\n              routing: 'hash',\n              withSignUp,\n              fallbackRedirectUrl: window.location.origin + '/',\n              signUpFallbackRedirectUrl: window.location.origin + '/',\n              initialValues,\n              appearance: {\n                variables: {\n                  colorPrimary: '#F76703',\n                  colorText: '#18212F',\n                  colorBackground: '#FFFDF9',\n                  colorInputBackground: '#FFFFFF',\n                  colorInputText: '#18212F',\n                  borderRadius: '1rem',\n                  fontFamily: 'Quicksand, sans-serif',\n                },\n                elements: {\n                  rootBox: 'w-full',\n                  card: 'shadow-none border-0',\n                  formButtonPrimary: 'rounded-full',\n                  socialButtonsBlockButton: 'rounded-full',\n                  formFieldInput: 'rounded-xl',\n                },\n              },\n            });\n          } catch (error) {\n            console.error('Clerk sign-in overlay failed:', error);\n            showToast('Login Clerk gagal dibuka. Silakan coba lagi.', 'error');\n          }\n        };\n\n        if (googleButton && googleButton.dataset.clerkHandler !== 'true') {\n          googleButton.dataset.clerkHandler = 'true';\n          googleButton.addEventListener('click', (event) => {\n            event.preventDefault();\n            openClerkSignIn();\n          });\n        }\n\n        if (emailForm && emailForm.dataset.clerkHandler !== 'true') {\n          emailForm.dataset.clerkHandler = 'true';\n          emailForm.addEventListener('submit', async (event) => {\n            event.preventDefault();\n\n            const identifierInput = document.getElementById('login-identifier');\n            const passwordInput = document.getElementById('login-password');\n            const submitButton = emailForm.querySelector('button[type=\"submit\"]');\n            const identifier = identifierInput?.value.trim() || '';\n            const password = passwordInput?.value || '';\n\n            if (!identifier || !password) {\n              showToast('Isi email/username dan password terlebih dahulu.', 'error');\n              return;\n            }\n\n            if (!window.Clerk || !window.__ASTVIBE_CLERK_CONFIGURED__) {\n              showToast('Layanan login Clerk belum siap. Muat ulang halaman.', 'error');\n              return;\n            }\n\n            if (window.Clerk.isSignedIn) {\n              applyClerkUser(window.Clerk.user);\n              return;\n            }\n\n            if (!window.Clerk.client?.signIn?.create || !window.Clerk.setActive) {\n              showToast('Modul autentikasi Clerk belum selesai dimuat. Coba lagi sebentar.', 'error');\n              return;\n            }\n\n            const originalButtonText = submitButton?.textContent || 'Masuk';\n            if (submitButton) {\n              submitButton.disabled = true;\n              submitButton.textContent = 'Memeriksa...';\n            }\n\n            try {\n              const signInAttempt = await window.Clerk.client.signIn.create({\n                identifier,\n                password,\n              });\n\n              if (signInAttempt.status === 'complete' && signInAttempt.createdSessionId) {\n                await window.Clerk.setActive({ session: signInAttempt.createdSessionId });\n                if (window.Clerk.user) applyClerkUser(window.Clerk.user);\n                return;\n              }\n\n              if (\n                signInAttempt.status === 'needs_second_factor' ||\n                signInAttempt.status === 'needs_client_trust' ||\n                signInAttempt.status === 'needs_new_password' ||\n                signInAttempt.status === 'needs_first_factor'\n              ) {\n                const initialValues = identifier.includes('@')\n                  ? { emailAddress: identifier }\n                  : { username: identifier };\n                showToast('Akun ini memerlukan langkah verifikasi tambahan. Lanjutkan melalui Clerk.', 'info');\n                openClerkSignIn(initialValues, false);\n                return;\n              }\n\n              showToast('Login belum selesai. Periksa metode autentikasi yang aktif di Clerk.', 'error');\n            } catch (error) {\n              console.error('Clerk password sign-in failed:', error);\n              const clerkMessage =\n                error?.errors?.[0]?.longMessage ||\n                error?.errors?.[0]?.message ||\n                'Email/username atau password tidak cocok.';\n              showToast(clerkMessage, 'error');\n            } finally {\n              if (submitButton && !window.Clerk?.isSignedIn) {\n                submitButton.disabled = false;\n                submitButton.textContent = originalButtonText;\n              }\n            }\n          });\n        }\n      }\n\n";

  const loginReplacement = "      function renderLoginView() {\n        return `\n          <section class=\"flex-1 flex items-center justify-center px-5 py-12 hero-warm-gradient\">\n            <div class=\"w-full max-w-md ast-card p-7 sm:p-9 space-y-6\">\n              <div class=\"text-center space-y-3\">\n                <div class=\"w-14 h-14 mx-auto rounded-2xl bg-brand-orange text-white font-display font-bold text-xl flex items-center justify-center shadow-btn-3d-sm\">\n                  AS\n                </div>\n                <h1 class=\"font-display font-bold text-2xl sm:text-[26px] text-light-ink dark:text-dark-text\">\n                  Masuk ke ASTvibe Study AI\n                </h1>\n              </div>\n\n              <!-- Tombol Google OAuth Asli -->\n              <button\n                type=\"button\"\n                data-action=\"google-login-real\"\n                class=\"w-full min-h-[48px] px-5 rounded-full border border-light-hairline dark:border-dark-border bg-white dark:bg-dark-raised hover:border-brand-orange flex items-center justify-center gap-3 text-sm font-semibold text-light-ink dark:text-dark-text shadow-sm transition\"\n              >\n                <svg class=\"w-5 h-5 shrink-0\" viewBox=\"0 0 24 24\">\n                  <path fill=\"#4285F4\" d=\"M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 01-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z\"/>\n                  <path fill=\"#34A853\" d=\"M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0012 24z\"/>\n                  <path fill=\"#FBBC05\" d=\"M5.29 14.3A7.22 7.22 0 014.91 12c0-.8.14-1.58.38-2.3V6.6H1.29A12 12 0 000 12c0 1.94.46 3.77 1.29 5.4l4-3.1z\"/>\n                  <path fill=\"#EA4335\" d=\"M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 001.29 6.6l4 3.1C6.23 6.86 8.88 4.75 12 4.75z\"/>\n                </svg>\n                <span>Lanjutkan dengan Google</span>\n              </button>\n\n              <div class=\"relative flex items-center justify-center\">\n                <div class=\"w-full border-t border-light-hairline dark:border-dark-border\"></div>\n                <span class=\"px-3 text-xs text-light-muted dark:text-dark-muted bg-light-bg dark:bg-dark-surface absolute\">atau email/username</span>\n              </div>\n\n              <form id=\"form-email-login\" class=\"space-y-3.5\">\n                <div>\n                  <label for=\"login-identifier\" class=\"block text-xs font-semibold mb-1 text-light-ink dark:text-dark-text\">Email atau Username</label>\n                  <input id=\"login-identifier\" name=\"identifier\" type=\"text\" required autocomplete=\"username\" autocapitalize=\"none\" spellcheck=\"false\" placeholder=\"Email atau username kamu\" class=\"ast-input\" />\n                </div>\n                <div>\n                  <label for=\"login-password\" class=\"block text-xs font-semibold mb-1 text-light-ink dark:text-dark-text\">Password</label>\n                  <input id=\"login-password\" name=\"password\" type=\"password\" required autocomplete=\"current-password\" placeholder=\"Masukkan password\" class=\"ast-input\" />\n                </div>\n                <button type=\"submit\" class=\"btn-primary w-full\">Masuk</button>\n              </form>\n\n              <div class=\"text-center pt-1\">\n                <button type=\"button\" data-action=\"go-landing\" class=\"text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-brand-orange transition\">\n                  ← Kembali ke Beranda\n                </button>\n              </div>\n            </div>\n          </section>\n        `;\n      }\n\n";

  let patchedHtml = replaceRegion(
    sourceHtml,
    "      function mountClerkSignIn() {",
    "      async function logoutUser() {",
    mountReplacement
  );
  if (patchedHtml) {
    patchedHtml = replaceRegion(
      patchedHtml,
      "      function renderLoginView() {",
      "      /* DASHBOARD (Halaman Utama Setelah Login",
      loginReplacement
    );
  }
  if (!patchedHtml) {
    return new Response("ASTvibe previous login layout patch could not be applied.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  sourceHtml = patchedHtml;

  const clerk = getClerkScripts();
  const servedHtml = sourceHtml.replace("</head>", clerk.html + "\n</head>");

  if (servedHtml === sourceHtml) {
    return new Response("ASTvibe prototype head insertion point was not found.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(servedHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-ASTvibe-Design-Source": "uploaded-prototype-clerk",
      "X-ASTvibe-Prototype-SHA256": actualSha256,
      "X-ASTvibe-Clerk-Configured": clerk.configured ? "true" : "false",
      "X-ASTvibe-Login-Layout": "previous-google-email-form",
    },
  });
}
