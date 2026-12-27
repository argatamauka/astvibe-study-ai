(function () {
  const THEME_KEY = 'astvibe_study_ai_theme';
  const root = document.documentElement;
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');

  function updateThemeIcon() {
    const icon = document.getElementById('landing-theme-icon');
    if (!icon) return;
    const dark = root.classList.contains('dark');
    icon.innerHTML = dark
      ? '<path stroke-linecap="round" stroke-linejoin="round" d="M20.5 15.5A8.5 8.5 0 018.5 3.5a8.5 8.5 0 1012 12z"/>'
      : '<circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>';
  }

  document.getElementById('landing-theme-toggle')?.addEventListener('click', () => {
    root.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, root.classList.contains('dark') ? 'dark' : 'light');
    updateThemeIcon();
  });
  updateThemeIcon();

  const preloader = document.getElementById('landing-preloader');
  const hidePreloader = () => {
    if (!preloader) return;
    preloader.style.opacity = '0';
    setTimeout(() => preloader.remove(), 350);
  };
  const failsafe = setTimeout(hidePreloader, 5000);

  async function init() {
    try {
      if (window.supabase?.createClient) {
        const response = await fetch('/api/client-config', { cache: 'no-store' });
        const config = await response.json();
        if (response.ok && config.url && config.publishableKey) {
          const client = window.supabase.createClient(config.url, config.publishableKey, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
          });
          const { data } = await client.auth.getSession();
          if (data.session) {
            window.location.replace('/app.html');
            return;
          }
        }
      }
    } catch (_) {
      // Public landing remains accessible when auth configuration is temporarily unavailable.
    }

    const main = document.getElementById('landing-main');
    if (main && window.AST_VIEWS?.renderBeranda) {
      main.innerHTML = window.AST_VIEWS.renderBeranda({ missions: [] });
    }

    if (window.Lenis) {
      new window.Lenis({ autoRaf: true, smoothWheel: true });
    }

    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.utils.toArray('[data-gsap-words]').forEach((element) => {
        gsap.from(element, { opacity: 0, y: 28, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: element, start: 'top 85%' } });
      });
      gsap.utils.toArray('[data-gsap-text]').forEach((element) => {
        gsap.from(element, { opacity: 0, y: 18, duration: 0.7, delay: 0.1, ease: 'power2.out', scrollTrigger: { trigger: element, start: 'top 88%' } });
      });
    }

    clearTimeout(failsafe);
    setTimeout(hidePreloader, 250);
  }

  void init();
})();
