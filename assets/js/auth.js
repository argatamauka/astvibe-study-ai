/* ==========================================================================
   ASTvibe Study AI — Auth Browser Bridge
   The browser receives only the Supabase publishable key. Secret keys and
   Gemini credentials remain server-side.
   ========================================================================== */
window.AST_AUTH_READY = (async function () {
  const LOGIN_PATH = '/login';
  const APP_PATH = '/app.html';
  const supabaseGlobal = window.supabase;
  let client = null;
  let session = null;
  let user = null;

  function safeNext() {
    return window.location.pathname + window.location.search || APP_PATH;
  }

  function redirectToLogin() {
    const next = safeNext();
    const query = encodeURIComponent(next.startsWith('/') && !next.startsWith('//') ? next : APP_PATH);
    window.location.replace(`${LOGIN_PATH}?next=${query}`);
  }

  function showAccountPill() {
    if (!user || document.getElementById('ast-auth-user-pill')) return;
    const pill = document.createElement('div');
    pill.id = 'ast-auth-user-pill';
    pill.style.cssText = [
      'position:fixed','top:12px','right:14px','z-index:80',
      'display:flex','align-items:center','gap:10px',
      'padding:7px 9px 7px 13px','border-radius:999px',
      'border:1px solid rgba(220,233,245,.95)',
      'background:rgba(255,255,255,.95)',
      'box-shadow:0 8px 24px rgba(26,26,46,.12)',
      'backdrop-filter:blur(12px)','font:600 11px/1.2 Poppins,sans-serif',
      'color:#1A1A2E','max-width:calc(100vw - 28px)'
    ].join(';');

    const email = document.createElement('span');
    email.textContent = user.email || 'Akun ASTvibe';
    email.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px';

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Keluar';
    button.style.cssText = [
      'min-height:34px','padding:0 13px','border:0','border-radius:999px',
      'background:#FFF3EB','color:#C45200','font:700 11px Poppins,sans-serif',
      'cursor:pointer'
    ].join(';');
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = '...';
      try {
        await signOut();
      } catch (error) {
        console.error(error);
        button.disabled = false;
        button.textContent = 'Keluar';
        window.AST_UTILS?.showToast('Gagal keluar. Coba lagi.', 'error');
      }
    });
    pill.append(email, button);
    document.body.appendChild(pill);
  }

  async function getFreshSession() {
    if (!client) throw new Error('Koneksi autentikasi belum siap.');
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    session = data.session || null;
    user = session?.user || null;
    return session;
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
    session = null;
    user = null;
    window.location.replace(LOGIN_PATH);
  }

  async function request(path, options = {}) {
    const current = await getFreshSession();
    if (!current?.access_token) {
      redirectToLogin();
      throw new Error('Sesi masuk tidak ditemukan. Silakan masuk kembali.');
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${current.access_token}`);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(path, {
      ...options,
      headers,
      cache: 'no-store',
    });

    let payload = {};
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }

    if (response.status === 401) {
      try { await client.auth.signOut({ scope: 'local' }); } catch {}
      redirectToLogin();
      throw new Error('Sesi masuk sudah berakhir. Silakan masuk kembali.');
    }

    if (!response.ok) {
      const error = new Error(payload.error || 'Permintaan ke server gagal.');
      error.code = payload.code || 'API_REQUEST_FAILED';
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  try {
    if (!supabaseGlobal?.createClient) {
      throw new Error('Library autentikasi belum termuat. Muat ulang halaman.');
    }

    const response = await fetch('/api/client-config', { cache: 'no-store' });
    const config = await response.json();
    if (!response.ok || !config.url || !config.publishableKey) {
      throw new Error(config.error || 'Konfigurasi Supabase belum tersedia.');
    }

    client = supabaseGlobal.createClient(config.url, config.publishableKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });

    await getFreshSession();
    if (!session) {
      redirectToLogin();
      return false;
    }

    client.auth.onAuthStateChange((event, nextSession) => {
      session = nextSession || null;
      user = session?.user || null;
      if (event === 'SIGNED_OUT' || !session) {
        window.location.replace(LOGIN_PATH);
        return;
      }
      showAccountPill();
    });

    showAccountPill();
    window.AST_AUTH = {
      request,
      signOut,
      getSession: getFreshSession,
      getUser: () => user,
      getAccessToken: async () => (await getFreshSession())?.access_token || null,
    };
    return true;
  } catch (error) {
    console.error('ASTvibe auth bootstrap failed:', error);
    window.AST_AUTH_ERROR = error;
    if (window.location.pathname === APP_PATH || window.location.pathname === '/') {
      redirectToLogin();
    }
    return false;
  }
})();
