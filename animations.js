/* ==========================================================================
   Animasi & UX: Preloader (4 detik), Lenis Smooth Scroll, GSAP + ScrollTrigger
   (Word Reveal & Text Reveal berulang), Pull-to-Refresh, Back to Top Button
   ========================================================================== */
window.AST_ANIM = (function () {
  let lenisInstance = null;
  let gsapTriggers = [];
  let ptrStartY = 0;
  let ptrCurrentY = 0;
  let ptrPulling = false;
  let onRefreshCallback = null;

  function initLenisSmoothScroll() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.Lenis === 'undefined') return;

    lenisInstance = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      lenisInstance.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => {
        lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenisInstance.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  function stopLenis() {
    if (lenisInstance) lenisInstance.stop();
  }

  function startLenis() {
    if (lenisInstance) lenisInstance.start();
  }

  function smoothScrollTo(target, offset = -24) {
    if (lenisInstance) {
      lenisInstance.scrollTo(target, { offset, duration: 1.05 });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else if (typeof target === 'string') {
      const el = document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function jumpToTopInstant() {
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }

  function splitTextIntoWords(element) {
    if (!element || element.dataset.wordsSplit === 'true') {
      return element ? Array.from(element.querySelectorAll('.reveal-word')) : [];
    }

    const processNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        const parts = text.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const clip = document.createElement('span');
            clip.className = 'reveal-word-clip';
            const inner = document.createElement('span');
            inner.className = 'reveal-word';
            inner.textContent = part;
            clip.appendChild(inner);
            frag.appendChild(clip);
          }
        });
        return frag;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const clone = node.cloneNode(false);
        Array.from(node.childNodes).forEach((child) => {
          clone.appendChild(processNode(child));
        });
        return clone;
      }
      return node.cloneNode(true);
    };

    const nextChildren = Array.from(element.childNodes).map(processNode);
    element.innerHTML = '';
    nextChildren.forEach((c) => element.appendChild(c));
    element.dataset.wordsSplit = 'true';
    return Array.from(element.querySelectorAll('.reveal-word'));
  }

  function destroyGsapTriggers() {
    gsapTriggers.forEach((t) => {
      if (t && typeof t.kill === 'function') t.kill();
    });
    gsapTriggers = [];
  }

  function initViewAnimations(root = document) {
    destroyGsapTriggers();
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced && window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);

      // Judul muncul per kata saat di-scroll (berulang saat kembali ke atas lalu turun lagi)
      const headings = Array.from(root.querySelectorAll('[data-gsap-words]'));
      headings.forEach((el) => {
        const words = splitTextIntoWords(el);
        if (!words.length) return;

        window.gsap.set(words, { yPercent: 105, opacity: 0 });
        const anim = window.gsap.to(words, {
          yPercent: 0,
          opacity: 1,
          duration: 0.58,
          stagger: 0.032,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            end: 'bottom 5%',
            toggleActions: 'play reset play reset',
          },
        });
        if (anim.scrollTrigger) gsapTriggers.push(anim.scrollTrigger);
      });

      // Animasi text reveal berulang untuk paragraf/subjudul
      const texts = Array.from(root.querySelectorAll('[data-gsap-text]'));
      texts.forEach((el) => {
        window.gsap.set(el, { y: 20, opacity: 0 });
        const anim = window.gsap.to(el, {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            end: 'bottom 5%',
            toggleActions: 'play reset play reset',
          },
        });
        if (anim.scrollTrigger) gsapTriggers.push(anim.scrollTrigger);
      });

      setTimeout(() => {
        window.ScrollTrigger.refresh();
      }, 120);
    } else {
      // Pastikan teks selalu tampil jika prefers-reduced-motion aktif atau GSAP gagal dimuat
      root.querySelectorAll('[data-gsap-words], [data-gsap-text], [data-motion-card]').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    }

    if (window.MotionEngine && typeof window.MotionEngine.init === 'function') {
      window.MotionEngine.init(root);
    } else {
      // Fallback saat module motion gagal dimuat (misalnya dibuka langsung lewat file://)
      root.querySelectorAll('[data-motion-card]').forEach((card) => {
        card.style.opacity = '1';
        card.style.transform = 'none';
      });
    }
  }

  function refreshScrollTrigger() {
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function runPreloader(onDone) {
    const preloader = document.getElementById('app-preloader');
    const bar = document.getElementById('preloader-bar');
    const status = document.getElementById('preloader-status');
    const percentEl = document.getElementById('preloader-percent');

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!preloader || prefersReduced) {
      if (preloader) preloader.style.display = 'none';
      if (typeof onDone === 'function') onDone();
      return;
    }

    const duration = (window.AST_CONFIG && window.AST_CONFIG.PRELOADER_DURATION_MS) || 4000;
    const steps = [
      { p: 0, text: 'Menyiapkan ruang belajar...' },
      { p: 28, text: 'Memuat peta mission dan grup...' },
      { p: 58, text: 'Menyiapkan sorotan istilah & kuis...' },
      { p: 84, text: 'Mengaktifkan animasi & smooth scroll...' },
      { p: 100, text: 'Siap curi start mata kuliah!' },
    ];

    const startTime = performance.now();
    stopLenis();

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      // Ease-out cubic agar terasa mulus
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.round(eased * 100);

      if (bar) bar.style.width = `${pct}%`;
      if (percentEl) percentEl.textContent = `${pct}%`;
      if (status) {
        let currentLabel = steps[0].text;
        for (const s of steps) {
          if (pct >= s.p) currentLabel = s.text;
        }
        status.textContent = currentLabel;
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        setTimeout(() => {
          preloader.classList.add('is-done');
          startLenis();
          setTimeout(() => {
            preloader.style.display = 'none';
          }, 440);
          if (typeof onDone === 'function') onDone();
        }, 120);
      }
    }

    requestAnimationFrame(frame);
  }

  function initBackToTop() {
    const btn = document.getElementById('back-to-top-btn');
    if (!btn) return;

    const toggleVisibility = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      btn.classList.toggle('is-visible', y > 380);
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    btn.addEventListener('click', () => smoothScrollTo(0));
    toggleVisibility();
  }

  function initPullToRefresh(callback) {
    onRefreshCallback = callback;
    const indicator = document.getElementById('ptr-indicator');
    const label = document.getElementById('ptr-label');
    const spinner = document.getElementById('ptr-spinner');
    if (!indicator) return;

    const threshold = 76;

    window.addEventListener(
      'touchstart',
      (e) => {
        if ((window.scrollY || document.documentElement.scrollTop) > 4) return;
        if (!e.touches || e.touches.length !== 1) return;
        ptrStartY = e.touches[0].clientY;
        ptrCurrentY = ptrStartY;
        ptrPulling = true;
      },
      { passive: true }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (!ptrPulling) return;
        ptrCurrentY = e.touches[0].clientY;
        const delta = ptrCurrentY - ptrStartY;
        if (delta <= 10 || (window.scrollY || document.documentElement.scrollTop) > 4) {
          indicator.classList.remove('is-visible');
          indicator.style.transform = 'translate(-50%, -80px)';
          return;
        }
        const capped = Math.min(delta * 0.65, 92);
        indicator.classList.add('is-visible');
        indicator.style.transform = `translate(-50%, ${Math.round(capped - 12)}px)`;
        if (spinner) spinner.style.transform = `rotate(${Math.round(delta * 2.5)}deg)`;
        if (label) {
          label.textContent =
            delta >= threshold ? 'Lepas untuk memuat ulang' : 'Tarik untuk memuat ulang';
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'touchend',
      () => {
        if (!ptrPulling) return;
        const delta = ptrCurrentY - ptrStartY;
        ptrPulling = false;

        if (delta >= threshold && typeof onRefreshCallback === 'function') {
          if (label) label.textContent = 'Memuat ulang tampilan...';
          if (spinner) spinner.classList.add('animate-spin');
          indicator.style.transform = 'translate(-50%, 10px)';
          Promise.resolve(onRefreshCallback()).finally(() => {
            setTimeout(() => {
              if (spinner) spinner.classList.remove('animate-spin');
              indicator.classList.remove('is-visible');
              indicator.style.transform = 'translate(-50%, -80px)';
            }, 300);
          });
        } else {
          indicator.classList.remove('is-visible');
          indicator.style.transform = 'translate(-50%, -80px)';
        }
        ptrStartY = 0;
        ptrCurrentY = 0;
      },
      { passive: true }
    );
  }

  return {
    initLenisSmoothScroll,
    stopLenis,
    startLenis,
    smoothScrollTo,
    jumpToTopInstant,
    initViewAnimations,
    refreshScrollTrigger,
    runPreloader,
    initBackToTop,
    initPullToRefresh,
  };
})();
