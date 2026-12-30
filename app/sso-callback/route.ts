export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getClerkConfig() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const encodedDomain = publishableKey.split("_")[2] ?? "";
  const frontendApi = encodedDomain
    ? Buffer.from(encodedDomain, "base64").toString("utf8").replace(/[$]$/, "")
    : "";

  const configured =
    publishableKey.startsWith("pk_") &&
    /^[a-z0-9.-]+$/i.test(frontendApi);

  return { configured, publishableKey, frontendApi };
}

export async function GET() {
  const clerk = getClerkConfig();

  if (!clerk.configured) {
    return new Response("Clerk is not configured for this deployment.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const safeKey = clerk.publishableKey
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;");

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Menyelesaikan login Google — ASTvibe Study AI</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #fffaf6;
      color: #18212f;
      font-family: Arial, sans-serif;
    }
    main {
      width: min(100%, 420px);
      padding: 32px;
      border: 1px solid #dce9f5;
      border-radius: 24px;
      background: #fff;
      box-shadow: 0 14px 30px -14px rgba(26, 26, 46, .14);
      text-align: center;
    }
    .mark {
      width: 56px;
      height: 56px;
      margin: 0 auto 20px;
      display: grid;
      place-items: center;
      border-radius: 16px;
      background: #f76703;
      color: #fff;
      font-weight: 700;
      font-size: 20px;
    }
    h1 { margin: 0 0 10px; font-size: 21px; }
    p { margin: 0; color: #6b7280; font-size: 14px; line-height: 1.6; }
    a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      margin-top: 22px;
      padding: 0 22px;
      border-radius: 999px;
      background: #f76703;
      color: #fff;
      font-weight: 700;
      text-decoration: none;
    }
    #error-link { display: none; }
  </style>
  <script defer crossorigin="anonymous" data-clerk-publishable-key="${safeKey}" src="https://${clerk.frontendApi}/npm/@clerk/clerk-js@6/dist/clerk.browser.js"></script>
</head>
<body>
  <main>
    <div class="mark">AS</div>
    <h1 id="sso-title">Menyelesaikan login Google…</h1>
    <p id="sso-message">Mohon tunggu, kami sedang menghubungkan akun Google kamu ke ASTvibe Study AI.</p>
    <a id="error-link" href="/login">Kembali ke halaman login</a>
  </main>
  <script>
    (async function () {
      const title = document.getElementById('sso-title');
      const message = document.getElementById('sso-message');
      const errorLink = document.getElementById('error-link');

      const showError = (error) => {
        console.error('ASTvibe Google OAuth callback failed:', error);
        title.textContent = 'Login Google belum selesai';
        message.textContent =
          error?.errors?.[0]?.longMessage ||
          error?.errors?.[0]?.message ||
          'Kami belum dapat menyelesaikan login. Silakan coba masuk kembali.';
        errorLink.style.display = 'inline-flex';
      };

      try {
        let attempts = 0;
        while (!window.Clerk && attempts < 100) {
          await new Promise((resolve) => setTimeout(resolve, 100));
          attempts += 1;
        }

        if (!window.Clerk) {
          throw new Error('Clerk authentication script failed to load.');
        }

        await window.Clerk.load();
        if (typeof window.Clerk.handleRedirectCallback !== 'function') {
          throw new Error('Clerk OAuth callback handler is unavailable.');
        }

        await window.Clerk.handleRedirectCallback({
          redirectUrlComplete: window.location.origin + '/',
        });

        if (window.Clerk.isSignedIn) {
          window.location.replace(window.location.origin + '/');
        } else {
          title.textContent = 'Perlu langkah tambahan';
          message.textContent = 'Login Google membutuhkan verifikasi tambahan. Silakan lanjutkan dari halaman login.';
          errorLink.style.display = 'inline-flex';
        }
      } catch (error) {
        showError(error);
      }
    })();
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-ASTvibe-Auth-Callback": "clerk-google-oauth",
    },
  });
}
