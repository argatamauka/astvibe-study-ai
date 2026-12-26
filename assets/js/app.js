/* ==========================================================================
   Controller Utama ASTvibe Study AI
   Menangani state, localStorage, sidebar desktop & mobile drawer, tema,
   modal (Generate Mission, Grup, Konfirmasi), event delegation, dan kuis.
   ========================================================================== */
(function () {
  const { STORAGE_KEY, THEME_KEY, SIDEBAR_KEY, QUIZ_PASS_SCORE } = window.AST_CONFIG;
  const { uid, showToast, isLessonUnlocked } = window.AST_UTILS;

  const state = {
    view: 'beranda', // 'beranda' | 'mission' | 'workspace'
    groups: [],
    missions: [],
    selectedGroupId: 'all',
    activeMissionId: null,
    activeLessonIndex: 0,
    sidebarCollapsed: false,
    mobileLessonListOpen: false,
    isGeneratingMission: false,
    isGeneratingMoreLessons: false,
    editingGroupId: null,
  };

  const pendingQuizSelections = {};
  let confirmCallback = null;

  window.AST_APP_REF = {
    isGeneratingMore: () => state.isGeneratingMoreLessons,
  };

  // ---------- Persistensi ----------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state.groups = Array.isArray(parsed.groups) ? parsed.groups : [];
        state.missions = Array.isArray(parsed.missions) ? parsed.missions : [];
      }
    } catch {
      state.groups = [];
      state.missions = [];
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ groups: state.groups, missions: state.missions })
      );
    } catch {
      showToast('Gagal menyimpan data ke localStorage browser.', 'error');
    }
  }

  // ---------- Tema ----------
  function updateThemeButtons(isDark) {
    const sunSvg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m8.66-9h-1M4.34 12h-1m15.07 6.07l-.7-.7M6.34 6.34l-.7-.7m12.73 0l-.7.7M6.34 17.66l-.7.7M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>`;
    const moonSvg = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>`;

    document.querySelectorAll('.theme-icon-slot').forEach((el) => {
      el.innerHTML = isDark ? sunSvg : moonSvg;
    });
    document.querySelectorAll('.theme-label-slot').forEach((el) => {
      el.textContent = isDark ? 'Mode Terang' : 'Mode Gelap';
    });
  }

  function initTheme() {
    const isDark = localStorage.getItem(THEME_KEY) === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
    updateThemeButtons(isDark);
  }

  function toggleTheme() {
    const isDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    updateThemeButtons(isDark);
  }

  // ---------- Sidebar ----------
  function applyDesktopSidebarState() {
    const sidebar = document.getElementById('desktop-sidebar');
    const btn = document.getElementById('sidebar-collapse-btn');
    const icon = document.getElementById('sidebar-collapse-icon');
    if (!sidebar) return;

    sidebar.classList.toggle('is-collapsed', state.sidebarCollapsed);
    if (btn) btn.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
    if (icon) icon.style.transform = state.sidebarCollapsed ? 'rotate(180deg)' : 'rotate(0deg)';
  }

  function toggleDesktopSidebar() {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    localStorage.setItem(SIDEBAR_KEY, String(state.sidebarCollapsed));
    applyDesktopSidebarState();
    setTimeout(() => window.AST_ANIM.refreshScrollTrigger(), 240);
  }

  function openMobileSidebar() {
    document.getElementById('mobile-sidebar-drawer')?.classList.remove('hidden');
    document.getElementById('mobile-sidebar-backdrop')?.classList.remove('hidden');
    document.getElementById('mobile-sidebar-open')?.setAttribute('aria-expanded', 'true');
    window.AST_ANIM.stopLenis();
    setTimeout(() => document.getElementById('mobile-sidebar-close')?.focus(), 40);
  }

  function closeMobileSidebar(returnFocus = false) {
    document.getElementById('mobile-sidebar-drawer')?.classList.add('hidden');
    document.getElementById('mobile-sidebar-backdrop')?.classList.add('hidden');
    window.AST_ANIM.startLenis();
    const trigger = document.getElementById('mobile-sidebar-open');
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      if (returnFocus) trigger.focus();
    }
  }

  function updateSidebarActiveState() {
    const countStr = String(state.missions.length);
    const desktopCount = document.getElementById('sidebar-mission-count');
    const mobileCount = document.getElementById('mobile-mission-count');
    if (desktopCount) desktopCount.textContent = countStr;
    if (mobileCount) mobileCount.textContent = countStr;

    const isBeranda = state.view === 'beranda';
    document.querySelectorAll('.sidebar-nav-btn[data-nav], .mobile-nav-btn[data-nav]').forEach((btn) => {
      const nav = btn.getAttribute('data-nav');
      const active = (nav === 'beranda' && isBeranda) || (nav === 'mission' && !isBeranda);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
      btn.classList.toggle('bg-brand-wash', active);
      btn.classList.toggle('dark:bg-darkraised', active);
      btn.classList.toggle('text-brand-dark', active);
      btn.classList.toggle('dark:text-brand', active);
      btn.classList.toggle('font-semibold', active);
      btn.classList.toggle('text-ink-body', !active);
      btn.classList.toggle('dark:text-darkmuted', !active);
    });
  }

  // ---------- Render & Navigasi ----------
  function renderApp(scrollTop = false) {
    const main = document.getElementById('app-main');
    if (!main) return;

    updateSidebarActiveState();

    if (state.view === 'beranda') {
      main.innerHTML = window.AST_VIEWS.renderBeranda(state);
    } else if (state.view === 'workspace') {
      main.innerHTML = window.AST_VIEWS.renderMissionWorkspace(state, pendingQuizSelections);
    } else {
      main.innerHTML = window.AST_VIEWS.renderMissionList(state);
    }

    if (scrollTop) window.AST_ANIM.jumpToTopInstant();

    requestAnimationFrame(() => {
      window.AST_ANIM.initViewAnimations(main);
    });
  }

  function navigateTo(view) {
    closeMobileSidebar(false);
    state.view = view;
    state.mobileLessonListOpen = false;
    if (view !== 'workspace') {
      state.activeMissionId = null;
    }
    renderApp(true);
  }

  // ---------- Modals ----------
  function populateGroupSelect() {
    const sel = document.getElementById('input-mission-group');
    if (!sel) return;
    sel.innerHTML =
      `<option value="">Tanpa Grup</option>` +
      state.groups
        .map((g) => `<option value="${window.AST_UTILS.escapeHtml(g.id)}">${window.AST_UTILS.escapeHtml(g.name)}</option>`)
        .join('');
    if (state.selectedGroupId !== 'all' && state.selectedGroupId !== 'none') {
      sel.value = state.selectedGroupId;
    }
  }

  function openGenerateMissionModal() {
    closeMobileSidebar(false);
    populateGroupSelect();
    document.getElementById('mission-error-box')?.classList.add('hidden');
    document.getElementById('mission-loading-box')?.classList.add('hidden');
    document.getElementById('modal-generate-mission')?.classList.remove('hidden');
    window.AST_ANIM.stopLenis();
    setTimeout(() => document.getElementById('input-mission-title')?.focus(), 40);
  }

  function closeGenerateMissionModal() {
    if (state.isGeneratingMission) return;
    document.getElementById('modal-generate-mission')?.classList.add('hidden');
    window.AST_ANIM.startLenis();
  }

  function openGroupModal(editGroupId = null) {
    state.editingGroupId = editGroupId;
    const titleEl = document.getElementById('modal-group-title');
    const submitBtn = document.getElementById('submit-group-btn');
    const input = document.getElementById('input-group-name');
    const err = document.getElementById('group-error-msg');
    if (err) err.classList.add('hidden');

    if (editGroupId) {
      const group = state.groups.find((g) => g.id === editGroupId);
      if (titleEl) titleEl.textContent = 'Ubah Nama Grup';
      if (submitBtn) submitBtn.textContent = 'Simpan Perubahan';
      if (input) input.value = group ? group.name : '';
    } else {
      if (titleEl) titleEl.textContent = 'Buat Grup Mission';
      if (submitBtn) submitBtn.textContent = 'Simpan Grup';
      if (input) input.value = '';
    }

    document.getElementById('modal-group')?.classList.remove('hidden');
    window.AST_ANIM.stopLenis();
    setTimeout(() => input?.focus(), 40);
  }

  function closeGroupModal() {
    state.editingGroupId = null;
    document.getElementById('modal-group')?.classList.add('hidden');
    window.AST_ANIM.startLenis();
  }

  function openConfirmModal(title, desc, onConfirm) {
    const t = document.getElementById('modal-confirm-title');
    const d = document.getElementById('modal-confirm-desc');
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
    confirmCallback = onConfirm;
    document.getElementById('modal-confirm')?.classList.remove('hidden');
    window.AST_ANIM.stopLenis();
    setTimeout(() => document.getElementById('confirm-cancel-btn')?.focus(), 40);
  }

  function closeConfirmModal() {
    confirmCallback = null;
    document.getElementById('modal-confirm')?.classList.add('hidden');
    window.AST_ANIM.startLenis();
  }

  // ---------- Aksi Mission & Demo ----------
  function loadDemoAndOpen() {
    let demo = state.missions.find((m) => m.is_demo);
    if (!demo) {
      const targetGroup =
        state.selectedGroupId !== 'all' && state.selectedGroupId !== 'none'
          ? state.selectedGroupId
          : '';
      demo = window.AST_DEMO_DATA.buildDemoMission(targetGroup);
      state.missions.unshift(demo);
      saveState();
      showToast('Contoh Mission Demo berhasil dimuat!', 'success');
    }
    state.activeMissionId = demo.id;
    state.activeLessonIndex = 0;
    state.view = 'workspace';
    renderApp(true);
  }

  async function handleGenerateMissionSubmit(e) {
    e.preventDefault();
    if (state.isGeneratingMission) return;

    const title = document.getElementById('input-mission-title').value.trim();
    const description = document.getElementById('input-mission-desc').value.trim();
    const goals = document.getElementById('input-mission-goals').value.trim();
    const groupId = document.getElementById('input-mission-group').value;

    const errBox = document.getElementById('mission-error-box');
    const loadBox = document.getElementById('mission-loading-box');
    const submitBtn = document.getElementById('submit-mission-btn');

    if (!title || !description) return;

    errBox.classList.add('hidden');
    loadBox.classList.remove('hidden');
    submitBtn.disabled = true;
    state.isGeneratingMission = true;

    try {
      const result = await window.AST_GEMINI.generateInitialMission({ title, description, goals });
      const newMission = {
        id: uid('mission'),
        is_demo: false,
        title,
        description,
        goals,
        group_id: groupId,
        outline_titles: result.outline_titles,
        lessons: result.lessons.map((l, idx) => ({
          ...l,
          id: uid('lesson'),
          order_index: idx,
          is_completed: false,
          last_score: null,
          last_answers: null,
          quiz_submitted: false,
        })),
        created_at: new Date().toISOString(),
      };
      state.missions.unshift(newMission);
      saveState();
      document.getElementById('form-generate-mission').reset();
      state.isGeneratingMission = false;
      closeGenerateMissionModal();
      state.activeMissionId = newMission.id;
      state.activeLessonIndex = 0;
      state.view = 'workspace';
      renderApp(true);
      showToast('Mission baru dan 3 lesson awal berhasil dibuat!', 'success');
    } catch (err) {
      errBox.textContent = err.message || 'Terjadi kesalahan saat generate mission.';
      errBox.classList.remove('hidden');
    } finally {
      state.isGeneratingMission = false;
      loadBox.classList.add('hidden');
      submitBtn.disabled = false;
    }
  }

  async function handleGenerateMoreLessons() {
    if (state.isGeneratingMoreLessons) return;
    const mission = state.missions.find((m) => m.id === state.activeMissionId);
    if (!mission) return;

    const startIndex = mission.lessons.length;
    if (startIndex >= mission.outline_titles.length) return;

    state.isGeneratingMoreLessons = true;
    renderApp(false);

    try {
      let nextLessons = [];
      if (mission.is_demo) {
        await new Promise((r) => setTimeout(r, 650));
        nextLessons = window.AST_DEMO_DATA.getNextDemoLessons(startIndex, 2);
      } else {
        const res = await window.AST_GEMINI.generateNextLessons({
          mission,
          startIndex,
          count: 2,
        });
        nextLessons = (res.lessons || []).map((l, i) => ({
          ...l,
          id: uid('lesson'),
          order_index: startIndex + i,
          is_completed: false,
          last_score: null,
          last_answers: null,
          quiz_submitted: false,
        }));
      }

      if (nextLessons.length > 0) {
        mission.lessons.push(...nextLessons);
        saveState();
        showToast(`${nextLessons.length} lesson berikutnya berhasil ditambahkan!`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'Gagal menambah lesson baru.', 'error');
    } finally {
      state.isGeneratingMoreLessons = false;
      renderApp(false);
    }
  }

  function handleGroupFormSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('input-group-name');
    const err = document.getElementById('group-error-msg');
    const name = input.value.trim();

    if (!name) return;
    const duplicate = state.groups.some(
      (g) => g.name.toLowerCase() === name.toLowerCase() && g.id !== state.editingGroupId
    );
    if (duplicate) {
      err.textContent = 'Nama grup sudah digunakan. Silakan pilih nama lain.';
      err.classList.remove('hidden');
      return;
    }

    if (state.editingGroupId) {
      const target = state.groups.find((g) => g.id === state.editingGroupId);
      if (target) target.name = name;
      showToast(`Nama grup diubah menjadi "${name}".`, 'success');
    } else {
      state.groups.push({ id: uid('grp'), name });
      showToast(`Grup "${name}" berhasil dibuat.`, 'success');
    }

    saveState();
    closeGroupModal();
    renderApp(false);
  }

  // ---------- Event Delegation ----------
  function bindEvents() {
    // Theme toggles
    document.getElementById('theme-toggle-desktop')?.addEventListener('click', toggleTheme);
    document.getElementById('theme-toggle-mobile')?.addEventListener('click', toggleTheme);

    // Sidebar controls
    document.getElementById('sidebar-collapse-btn')?.addEventListener('click', toggleDesktopSidebar);
    document.getElementById('mobile-sidebar-open')?.addEventListener('click', openMobileSidebar);
    document.getElementById('mobile-sidebar-close')?.addEventListener('click', () => closeMobileSidebar(true));
    document.getElementById('mobile-sidebar-backdrop')?.addEventListener('click', () => closeMobileSidebar(true));
    document.getElementById('sidebar-quick-generate')?.addEventListener('click', openGenerateMissionModal);
    document.getElementById('mobile-quick-generate')?.addEventListener('click', openGenerateMissionModal);

    // Modal controls
    document.getElementById('close-mission-modal')?.addEventListener('click', closeGenerateMissionModal);
    document.getElementById('cancel-mission-modal')?.addEventListener('click', closeGenerateMissionModal);
    document.getElementById('form-generate-mission')?.addEventListener('submit', handleGenerateMissionSubmit);

    document.getElementById('close-group-modal')?.addEventListener('click', closeGroupModal);
    document.getElementById('cancel-group-modal')?.addEventListener('click', closeGroupModal);
    document.getElementById('form-create-group')?.addEventListener('submit', handleGroupFormSubmit);

    document.getElementById('confirm-cancel-btn')?.addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-ok-btn')?.addEventListener('click', () => {
      const fn = confirmCallback;
      closeConfirmModal();
      if (typeof fn === 'function') fn();
    });

    // Escape key closes open dialogs/drawer
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!document.getElementById('modal-confirm')?.classList.contains('hidden')) {
        closeConfirmModal();
      } else if (!document.getElementById('modal-group')?.classList.contains('hidden')) {
        closeGroupModal();
      } else if (!document.getElementById('modal-generate-mission')?.classList.contains('hidden')) {
        closeGenerateMissionModal();
      } else if (!document.getElementById('mobile-sidebar-drawer')?.classList.contains('hidden')) {
        closeMobileSidebar(true);
      }
    });

    // Global delegated clicks
    document.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        const dest = navBtn.getAttribute('data-nav');
        navigateTo(dest);
        return;
      }

      const filterBtn = e.target.closest('[data-filter-group]');
      if (filterBtn) {
        state.selectedGroupId = filterBtn.getAttribute('data-filter-group');
        renderApp(false);
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.getAttribute('data-action');

      if (action === 'open-generate-modal') {
        openGenerateMissionModal();
      } else if (action === 'load-demo-and-open') {
        loadDemoAndOpen();
      } else if (action === 'scroll-to-anatomy') {
        window.AST_ANIM.smoothScrollTo('#anatomi-lesson', -20);
      } else if (action === 'open-create-group') {
        openGroupModal(null);
      } else if (action === 'rename-group') {
        openGroupModal(actionBtn.getAttribute('data-group-id'));
      } else if (action === 'delete-group') {
        const gId = actionBtn.getAttribute('data-group-id');
        const grp = state.groups.find((g) => g.id === gId);
        if (!grp) return;
        openConfirmModal(
          'Hapus Grup?',
          `Grup "${grp.name}" akan dihapus. Mission di dalamnya tetap aman dan dipindahkan ke "Tanpa Grup".`,
          () => {
            state.groups = state.groups.filter((g) => g.id !== gId);
            state.missions.forEach((m) => {
              if (m.group_id === gId) m.group_id = '';
            });
            if (state.selectedGroupId === gId) state.selectedGroupId = 'all';
            saveState();
            renderApp(false);
            showToast(`Grup "${grp.name}" dihapus.`, 'info');
          }
        );
      } else if (action === 'open-mission') {
        const mId = actionBtn.getAttribute('data-mission-id');
        state.activeMissionId = mId;
        state.activeLessonIndex = 0;
        state.view = 'workspace';
        state.mobileLessonListOpen = false;
        renderApp(true);
      } else if (action === 'delete-mission') {
        const mId = actionBtn.getAttribute('data-mission-id');
        const mission = state.missions.find((m) => m.id === mId);
        if (!mission) return;
        openConfirmModal(
          'Hapus Mission?',
          `Mission "${mission.title}" beserta seluruh progres kuisnya akan dihapus permanen dari browser ini.`,
          () => {
            state.missions = state.missions.filter((m) => m.id !== mId);
            saveState();
            renderApp(false);
            showToast('Mission berhasil dihapus.', 'info');
          }
        );
      } else if (action === 'toggle-mobile-lesson-list') {
        state.mobileLessonListOpen = !state.mobileLessonListOpen;
        renderApp(false);
      } else if (action === 'select-lesson') {
        const idx = Number(actionBtn.getAttribute('data-lesson-index'));
        const mission = state.missions.find((m) => m.id === state.activeMissionId);
        if (!mission || !isLessonUnlocked(mission, idx)) {
          showToast('Selesaikan kuis lesson sebelumnya (minimal 2/3 benar) terlebih dahulu.', 'error');
          return;
        }
        state.activeLessonIndex = idx;
        state.mobileLessonListOpen = false;
        renderApp(true);
      } else if (action === 'generate-more-lessons') {
        handleGenerateMoreLessons();
      } else if (action === 'pick-quiz-option') {
        const mission = state.missions.find((m) => m.id === state.activeMissionId);
        const lesson = mission && mission.lessons[state.activeLessonIndex];
        if (!mission || !lesson) return;
        const qIdx = Number(actionBtn.getAttribute('data-q-index'));
        const optIdx = Number(actionBtn.getAttribute('data-opt-index'));
        const key = `${mission.id}:${lesson.id}`;
        if (!pendingQuizSelections[key]) {
          pendingQuizSelections[key] = { ...(lesson.last_answers || {}) };
        }
        pendingQuizSelections[key][qIdx] = optIdx;
        lesson.quiz_submitted = false;
        renderApp(false);
      } else if (action === 'submit-quiz') {
        const mission = state.missions.find((m) => m.id === state.activeMissionId);
        const lesson = mission && mission.lessons[state.activeLessonIndex];
        if (!mission || !lesson) return;
        const key = `${mission.id}:${lesson.id}`;
        const answers = pendingQuizSelections[key] || lesson.last_answers || {};
        const answeredCount = lesson.quiz.filter((_, idx) => answers[idx] !== undefined).length;
        if (answeredCount < lesson.quiz.length) {
          showToast(`Jawab semua ${lesson.quiz.length} soal dulu sebelum memeriksa jawaban.`, 'error');
          return;
        }

        let correct = 0;
        lesson.quiz.forEach((q, idx) => {
          if (Number(answers[idx]) === q.correct_index) correct += 1;
        });

        lesson.last_answers = { ...answers };
        lesson.last_score = correct;
        lesson.quiz_submitted = true;

        if (correct >= QUIZ_PASS_SCORE) {
          lesson.is_completed = true;
          showToast(`Lulus! Skor kamu ${correct}/${lesson.quiz.length}. Lesson berikutnya terbuka!`, 'success');
        } else {
          showToast(`Skor ${correct}/${lesson.quiz.length}. Minimal ${QUIZ_PASS_SCORE}/3 benar — pelajari pembahasan dan coba lagi.`, 'error');
        }

        saveState();
        renderApp(false);
      } else if (action === 'reset-quiz') {
        const mission = state.missions.find((m) => m.id === state.activeMissionId);
        const lesson = mission && mission.lessons[state.activeLessonIndex];
        if (!mission || !lesson) return;
        const key = `${mission.id}:${lesson.id}`;
        delete pendingQuizSelections[key];
        lesson.last_answers = null;
        lesson.quiz_submitted = false;
        saveState();
        renderApp(false);
      }
    });

    // Reassign grup dari dalam workspace
    document.addEventListener('change', (e) => {
      if (e.target.id === 'workspace-group-select') {
        const mId = e.target.getAttribute('data-mission-id');
        const mission = state.missions.find((m) => m.id === mId);
        if (mission) {
          mission.group_id = e.target.value;
          saveState();
          showToast('Grup mission diperbarui.', 'success');
        }
      }
    });

    // Re-init Motion engine saat modul ESM selesai dimuat
    window.addEventListener('motion-engine-ready', () => {
      const main = document.getElementById('app-main');
      if (main && window.MotionEngine) window.MotionEngine.init(main);
    });
  }

  // ---------- Pull-to-Refresh ----------
  async function performRefresh() {
    const main = document.getElementById('app-main');
    if (!main) return;
    main.innerHTML = window.AST_VIEWS.renderSkeletonView(
      state.view === 'beranda' ? 'beranda' : 'mission'
    );
    await new Promise((r) => setTimeout(r, 650));
    loadState();
    renderApp(false);
    showToast('Tampilan diperbarui.', 'info');
  }

  // ---------- Bootstrap ----------
  function bootstrap() {
    loadState();
    initTheme();
    state.sidebarCollapsed = localStorage.getItem(SIDEBAR_KEY) === 'true';
    applyDesktopSidebarState();
    bindEvents();

    window.AST_ANIM.initLenisSmoothScroll();
    window.AST_ANIM.initBackToTop();
    window.AST_ANIM.initPullToRefresh(performRefresh);

    renderApp(true);

    // Preloader 4 detik, lalu segarkan animasi ScrollTrigger + Motion
    window.AST_ANIM.runPreloader(() => {
      const main = document.getElementById('app-main');
      if (main) window.AST_ANIM.initViewAnimations(main);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
