/* ==========================================================================
   Motion Library (ESM) — motion@11.11.13
   Catatan: Hanya mengimpor { animate, inView } karena `hover` belum tersedia
   pada motion@11.11.13. Interaksi hover ditangani via pointerenter/pointerleave
   yang aman untuk perangkat sentuh (mengabaikan touch).
   ========================================================================== */
import { animate, inView } from 'https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm';

const activeCleanups = [];

function initMotionEngine(root = document) {
  while (activeCleanups.length > 0) {
    const stop = activeCleanups.pop();
    if (typeof stop === 'function') stop();
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = Array.from(root.querySelectorAll('[data-motion-card]'));

  cards.forEach((card, idx) => {
    if (prefersReduced) {
      card.style.opacity = '1';
      card.style.transform = 'none';
      return;
    }

    const delay = Math.min((idx % 4) * 0.07, 0.21);
    const rectInit = card.getBoundingClientRect();
    const alreadyVisible = rectInit.top < window.innerHeight * 0.92;

    if (!alreadyVisible) {
      card.style.opacity = '0';
      card.style.transform = 'translateY(24px) scale(0.98)';
    }

    const stopInView = inView(
      card,
      () => {
        try {
          animate(
            card,
            { opacity: [0, 1], y: [24, 0], scale: [0.98, 1] },
            { duration: 0.52, delay, ease: [0.22, 1, 0.36, 1] }
          );
        } catch {
          card.style.opacity = '1';
          card.style.transform = 'none';
        }

        return () => {
          const rect = card.getBoundingClientRect();
          if (rect.top > window.innerHeight * 0.88) {
            card.style.opacity = '0';
            card.style.transform = 'translateY(24px) scale(0.98)';
          }
        };
      },
      { amount: 0.1 }
    );

    activeCleanups.push(stopInView);
  });

  if (!prefersReduced) {
    const hoverCards = Array.from(root.querySelectorAll('[data-motion-hover]'));
    hoverCards.forEach((card) => {
      const onEnter = (event) => {
        if (event.pointerType === 'touch') return;
        try {
          animate(card, { y: -6, scale: 1.012 }, { duration: 0.22, ease: [0.22, 1, 0.36, 1] });
        } catch {
          // Abaikan jika browser gagal menganimasikan
        }
      };
      const onLeave = (event) => {
        if (event.pointerType === 'touch') return;
        try {
          animate(card, { y: 0, scale: 1 }, { duration: 0.22, ease: [0.22, 1, 0.36, 1] });
        } catch {
          // Abaikan
        }
      };

      card.addEventListener('pointerenter', onEnter);
      card.addEventListener('pointerleave', onLeave);

      activeCleanups.push(() => {
        card.removeEventListener('pointerenter', onEnter);
        card.removeEventListener('pointerleave', onLeave);
      });
    });
  }
}

window.MotionEngine = { init: initMotionEngine };
window.dispatchEvent(new CustomEvent('motion-engine-ready'));
