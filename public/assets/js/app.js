/* ==========================================================================
   Controller Utama ASTvibe Study AI
   Menangani state, localStorage, sidebar desktop & mobile drawer, tema,
   modal (Generate Mission, Grup, Konfirmasi), event delegation, dan kuis.
   ========================================================================== */
(function () {
  const { STORAGE_KEY, THEME_KEY, SIDEBAR_KEY, QUIZ_PASS_SCORE } = window.AST_CONFIG;
  const { uid, showToast, isLessonUnlocked } = window.AST_UTILS;

  const state = {
    view: 'dashboard', // 'dashboard' | 'mission' | 'workspace' | 'quiz' | 'limit'
    groups: [],
    missions: [],
    selectedGroupId: 'all',
    activeMissionId: null,
    activeLessonIndex: 0,
    sidebarCollapsed: true,
    mobileLessonListOpen: false,
    isGeneratingMission: false,
    isGeneratingMoreLessons: false,
    editingGroupId: null,
    isSubmittingQuiz: false,
    cachedCloudMissionIds: [],
    dashboard: null,
    aiQuota: null,
    quizArena: { selectedMissionId: null, sessionId: null, batches: [], batchesGenerated: 0, generating: false },
    missionSearch: '',
    editingMissionId: null,
    notesByLesson: {},
    flashcardProgress: [],
    flashcards: { missionId: null, cards: [], index: 0, flipped: false, filterUnmastered: false },
    readingFontSize: localStorage.getItem('astvibe-reading-size') || 'md',
  };

  const pendingQuizSelections = {};
  let confirmCallback = null;
  let noteSaveTimer = null;
  let quotaCountdownTimer = null;

  window.AST_APP_REF = {
    isGeneratingMore: () => state.isGeneratingMoreLessons,
  };

  // ---------- Persistensi ----------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      state.groups = [];
      state.missions = [];
      state.cachedCloudMissionIds = Array.isArray(parsed.cloudMissionIds)
        ? parsed.cloudMissionIds.filter((id) => typeof id === 'string')
        : [];
      if (parsed.quizSession && typeof parsed.quizSession.missionId === 'string' && typeof parsed.quizSession.sessionId === 'string') {
        state.quizArena = {
          selectedMissionId: parsed.quizSession.missionId,
          sessionId: parsed.quizSession.sessionId,
          batches: [],
          batchesGenerated: 0,
          generating: false,
        };
      }
    } catch {
      state.groups = [];
      state.missions = [];
      state.cachedCloudMissionIds = [];
      state.quizArena = { selectedMissionId: null, sessionId: null, batches: [], batchesGenerated: 0, generating: false };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        cloudMissionIds: state.missions.map((mission) => mission.id).filter(Boolean),
        quizSession: state.quizArena?.sessionId && state.quizArena?.selectedMissionId
          ? { missionId: state.quizArena.selectedMissionId, sessionId: state.quizArena.sessionId }
          : null,
        cachedAt: new Date().toISOString(),
      }));
    } catch {
      showToast('Preferensi cache lokal tidak dapat disimpan.', 'error');
    }
  }

  async function syncCloudState() {
    if (!window.AST_AUTH?.request) throw new Error('Sesi autentikasi belum siap.');
    const cloud = await window.AST_AUTH.request('/api/missions', { method: 'GET' });
    state.missions = Array.isArray(cloud.missions) ? cloud.missions : [];
    state.groups = Array.isArray(cloud.groups) ? cloud.groups : [];
    state.cachedCloudMissionIds = state.missions.map((mission) => mission.id).filter(Boolean);
    if (state.activeMissionId && !state.missions.some((mission) => mission.id === state.activeMissionId)) {
      state.activeMissionId = null;
      state.activeLessonIndex = 0;
      state.view = 'dashboard';
    }
    saveState();
  }

async function loadDashboardSummary() {
    const summary = await window.AST_AUTH.request('/api/dashboard', { method: 'GET' });
    state.dashboard = summary;
    updateSidebarProfile();
  }

  async function loadAiQuotaSummary() {
    const summary = await window.AST_AUTH.request('/api/ai-usage', { method: 'GET' });
    state.aiQuota = summary;
    updateSidebarProfile();
  }

  function updateSidebarProfile() {
    const profile = state.dashboard?.profile || {};
    const xpTotal = Number(state.dashboard?.xp_total || 0);
    let level = 1, remaining = xpTotal, required = 100;
    while (remaining >= required) {
      remaining -= required;
      level += 1;
      required = 100 + (level - 1) * 50;
    }
    const ranks = [[1,'Pemula Curi Start'],[2,'Pembelajar Aktif'],[3,'Penakluk Silabus'],[5,'Strategis Kuliah'],[7,'Master Curi Start'],[10,'Grandmaster Akademik']];
    let rank = ranks[0][1];
    for (const [min,label] of ranks) if (level >= min) rank = label;
    const name = String(profile.full_name || profile.email || 'Mahasiswa');
    const email = String(profile.email || '');
    const avatarUrl = String(profile.avatar_url || '');
    ['sidebar-profile-name','mobile-profile-name'].forEach((id) => {
      const el = document.getElementById(id); if (el) el.textContent = name;
    });
    ['sidebar-profile-email','mobile-profile-email'].forEach((id) => {
      const el = document.getElementById(id); if (el) el.textContent = email;
    });
    ['sidebar-profile-avatar','mobile-profile-avatar'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = avatarUrl
        ? '<img src="' + window.AST_UTILS.escapeHtml(avatarUrl) + '" alt="" class="w-full h-full rounded-full object-cover">'
        : window.AST_UTILS.escapeHtml((name[0] || 'A').toUpperCase());
    });
    const levelEl = document.getElementById('sidebar-profile-level');
    if (levelEl) levelEl.textContent = 'Lv.' + level + ' · ' + rank;
    const expEl = document.getElementById('sidebar-profile-exp');
    if (expEl) expEl.style.width = Math.round(remaining / required * 100) + '%';
    const remainingQuota = state.aiQuota?.total_remaining;
    ['sidebar-ai-quota','mobile-ai-quota'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && Number.isFinite(Number(remainingQuota))) el.textContent = remainingQuota + '/20';
    });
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
    document.querySelectorAll('.sidebar-nav-btn[data-nav], .mobile-nav-btn[data-nav]').forEach((btn) => {
      const nav = btn.getAttribute('data-nav');
      const active = nav === state.view || (state.view === 'workspace' && nav === 'mission');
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
    if (state.view === 'dashboard') {
      main.innerHTML = window.AST_VIEWS.renderDashboard(state);
    } else if (state.view === 'beranda') {
      main.innerHTML = window.AST_VIEWS.renderBeranda(state);
    } else if (state.view === 'workspace') {
      main.innerHTML = window.AST_VIEWS.renderMissionWorkspace(state, pendingQuizSelections);
    } else if (state.view === 'quiz') {
      main.innerHTML = window.AST_VIEWS.renderQuizArena(state);
    } else if (state.view === 'limit') {
      main.innerHTML = window.AST_VIEWS.renderAiLimit(state);
    } else {
      main.innerHTML = window.AST_VIEWS.renderMissionList(state);
    }
    if (scrollTop) window.AST_ANIM.jumpToTopInstant();
    requestAnimationFrame(() => { window.AST_ANIM.initViewAnimations(main); updateReadingProgress(); updateQuotaCountdown(); });
  }

  function navigateTo(view) {
    closeMobileSidebar(false);
    state.view = view;
    state.mobileLessonListOpen = false;
    if (view !== 'workspace') state.activeMissionId = null;
    if (view === 'workspace' && state.activeMissionId) void loadWorkspaceSupport(state.activeMissionId);
    if (view === 'quiz' && state.quizArena?.sessionId) void loadHardQuizSession();
    if (view === 'dashboard' || view === 'limit') void Promise.all([loadDashboardSummary(), loadAiQuotaSummary()]).catch((error) => {
      showToast(error.message || 'Gagal memuat ringkasan dashboard.', 'error');
    });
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
      const result = await window.AST_GEMINI.generateInitialMission({
        title,
        description,
        goals,
        groupId,
      });
      const newMission = result.mission;
      if (!newMission?.id) throw new Error('Database tidak mengembalikan mission yang valid.');
      state.missions.unshift(newMission);
      state.cachedCloudMissionIds = state.missions
        .filter(Boolean)
        .map((mission) => mission.id);
      saveState();
      document.getElementById('form-generate-mission').reset();
      state.isGeneratingMission = false;
      closeGenerateMissionModal();
      state.activeMissionId = newMission.id;
      state.activeLessonIndex = 0;
      state.view = 'workspace';
      await Promise.all([loadDashboardSummary(), loadAiQuotaSummary()]);
      renderApp(true);
      void loadWorkspaceSupport(newMission.id);
      showToast('Mission baru dan 3 lesson awal berhasil dibuat! +25 EXP', 'success');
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
    const mission = state.missions.find((item) => item.id === state.activeMissionId);
    if (!mission?.id || !Array.isArray(mission.outline_titles)) return;
    const startIndex = Array.isArray(mission.lessons) ? mission.lessons.length : 0;
    if (startIndex >= mission.outline_titles.length) return;
    state.isGeneratingMoreLessons = true;
    renderApp(false);
    try {
      const result = await window.AST_GEMINI.generateNextLessons({ mission, startIndex, count: 2 });
      if (!result.mission?.id) throw new Error('Mission terbaru tidak berhasil dimuat dari database.');
      const index = state.missions.findIndex((item) => item.id === mission.id);
      if (index < 0) throw new Error('Mission tidak ditemukan pada sesi cloud saat ini.');
      state.missions[index] = result.mission;
      state.cachedCloudMissionIds = state.missions.map((item) => item.id).filter(Boolean);
      saveState();
      await Promise.all([loadDashboardSummary(), loadAiQuotaSummary()]);
      await loadWorkspaceSupport(mission.id);
      showToast(`${(result.lessons || []).length} lesson berikutnya berhasil ditambahkan! +15 EXP`, 'success');
    } catch (error) {
      showToast(error.message || 'Gagal menambah lesson baru.', 'error');
    } finally {
      state.isGeneratingMoreLessons = false;
      renderApp(false);
    }
  }

  async function handleGroupFormSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('input-group-name');
    const err = document.getElementById('group-error-msg');
    const submit = document.getElementById('submit-group-btn');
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

    if (submit) submit.disabled = true;
    try {
      const result = await window.AST_AUTH.request('/api/groups', {
        method: 'POST',
        body: JSON.stringify({
          name,
          group_id: state.editingGroupId || null,
        }),
      });
      const savedGroup = result.group;
      if (!savedGroup?.id) throw new Error('Server tidak mengembalikan grup yang valid.');

      if (state.editingGroupId) {
        const index = state.groups.findIndex((group) => group.id === state.editingGroupId);
        if (index >= 0) state.groups[index] = savedGroup;
        showToast(`Nama grup diubah menjadi "${name}".`, 'success');
      } else {
        state.groups.push(savedGroup);
        showToast(`Grup "${name}" berhasil dibuat.`, 'success');
      }

      saveState();
      closeGroupModal();
      renderApp(false);
    } catch (error) {
      err.textContent = error.message || 'Gagal menyimpan grup.';
      err.classList.remove('hidden');
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  // ---------- Event Delegation ----------
  async function submitActiveQuiz() {
    if (state.isSubmittingQuiz) return;
    const mission = state.missions.find((item) => item.id === state.activeMissionId);
    const lesson = mission && mission.lessons[state.activeLessonIndex];
    if (!mission?.id || !lesson?.id || !Array.isArray(lesson.quiz)) return;
    const key = `${mission.id}:${lesson.id}`;
    const selected = pendingQuizSelections[key] || lesson.last_answers || {};
    const answeredCount = lesson.quiz.filter((_, index) => selected[index] !== undefined).length;
    if (answeredCount !== 3) {
      showToast('Jawab semua 3 soal sebelum memeriksa jawaban.', 'error');
      return;
    }
    const answers = lesson.quiz.map((_, index) => Number(selected[index]));
    if (answers.some((answer) => !Number.isInteger(answer) || answer < 0 || answer > 3)) {
      showToast('Pilihan jawaban tidak valid. Silakan pilih ulang.', 'error');
      return;
    }
    state.isSubmittingQuiz = true;
    renderApp(false);
    try {
      const result = await window.AST_GEMINI.submitLessonQuiz({ missionId: mission.id, lessonId: lesson.id, answers });
      const latest = await window.AST_AUTH.request('/api/missions', { method: 'GET' });
      state.missions = Array.isArray(latest.missions) ? latest.missions : [];
      state.groups = Array.isArray(latest.groups) ? latest.groups : state.groups;
      state.cachedCloudMissionIds = state.missions.map((item) => item.id).filter(Boolean);
      const refreshed = state.missions.find((item) => item.id === mission.id);
      const freshLesson = refreshed?.lessons?.find((item) => item.id === lesson.id);
      if (freshLesson) {
        freshLesson.last_answers = { ...selected };
        freshLesson.last_score = Number(result.correct_answers || 0);
        freshLesson.quiz_submitted = true;
        freshLesson.last_attempt_passed = Boolean(result.passed);
      }
      saveState();
      await loadDashboardSummary();
      showToast(result.passed
        ? `Lulus! Skor kamu ${Number(result.correct_answers || 0)}/3 · +${Number(result.xp_awarded || 0)} EXP. Lesson berikutnya terbuka!`
        : `Skor ${Number(result.correct_answers || 0)}/3. Minimal 2/3 benar — coba lagi.`,
        result.passed ? 'success' : 'error');
    } catch (error) {
      showToast(error.message || 'Gagal menyimpan hasil kuis.', 'error');
    } finally {
      state.isSubmittingQuiz = false;
      renderApp(false);
    }
  }

async function generateHardQuizBatch() {
    const quiz = state.quizArena;
    const missionId = document.getElementById('hard-quiz-mission-select')?.value
      || quiz.selectedMissionId
      || state.missions[0]?.id;
    if (!missionId) {
      showToast('Pilih Mission terlebih dahulu.', 'error');
      return;
    }
    const batches = Array.isArray(quiz.batches) ? quiz.batches : [];
    const previousBatch = batches[batches.length - 1];
    if (previousBatch && !previousBatch.submitted) {
      showToast('Periksa jawaban batch sebelumnya sebelum menambah soal.', 'info');
      return;
    }
    const sessionId = quiz.sessionId || crypto.randomUUID();
    quiz.sessionId = sessionId;
    quiz.selectedMissionId = missionId;
    saveState();
    const batchNumber = batches.length + 1;
    if (batchNumber > 4) {
      showToast('Sesi ini sudah mencapai 4 batch Quiz Sulit.', 'info');
      return;
    }
    quiz.generating = true;
    quiz.selectedMissionId = missionId;
    renderApp(false);
    try {
      const response = await window.AST_AUTH.request('/api/generate-quiz-batch', {
        method: 'POST',
        body: JSON.stringify({ mission_id: missionId, session_id: sessionId, batch_number: batchNumber }),
      });
      const batch = response.batch || {};
      quiz.sessionId = sessionId;
      quiz.batches.push({
        batchId: batch.batch_id,
        batchNumber: Number(batch.batch_number || batchNumber),
        questions: Array.isArray(batch.questions) ? batch.questions : [],
        answers: {},
        submitted: false,
        submitting: false,
        result: null,
      });
      quiz.batchesGenerated = quiz.batches.length;
      saveState();
      await loadAiQuotaSummary();
      showToast('3 soal Quiz Sulit berhasil dibuat.', 'success');
    } catch (error) {
      showToast(error.message || 'Gagal membuat Quiz Sulit.', 'error');
    } finally {
      quiz.generating = false;
      renderApp(false);
    }
  }

  async function submitHardQuizBatch(batchIndex) {
    const quiz = state.quizArena;
    const batch = quiz.batches?.[batchIndex];
    if (!batch || !batch.batchId || batch.submitted || batch.submitting) return;
    const questions = Array.isArray(batch.questions) ? batch.questions : [];
    if (questions.length !== 3 || questions.some((_, index) => batch.answers[index] === undefined)) {
      showToast('Jawab semua 3 soal sebelum memeriksa hasil.', 'error');
      return;
    }
    batch.submitting = true;
    renderApp(false);
    try {
      const answers = questions.map((question, index) => ({
        question_id: question.id,
        selected_index: Number(batch.answers[index]),
      }));
      const response = await window.AST_AUTH.request('/api/submit-hard-quiz', {
        method: 'POST',
        body: JSON.stringify({ batch_id: batch.batchId, answers }),
      });
      const result = response.result || {};
      const feedback = Array.isArray(result.feedback) ? result.feedback : [];
      const feedbackById = new Map(feedback.map((item) => [item.question_id, item]));
      batch.questions = questions.map((question) => ({ ...question, ...(feedbackById.get(question.id) || {}) }));
      batch.result = result;
      batch.submitted = true;
      saveState();
      await Promise.all([loadDashboardSummary(), loadAiQuotaSummary()]);
      showToast(
        'Skor ' + Number(result.correct_answers || 0) + '/3 · +' + Number(result.xp_awarded || 0) + ' EXP',
        Number(result.correct_answers || 0) >= 2 ? 'success' : 'info',
      );
    } catch (error) {
      showToast(error.message || 'Gagal memeriksa Quiz Sulit.', 'error');
    } finally {
      batch.submitting = false;
      renderApp(false);
    }
  }

  
  async function loadWorkspaceSupport(missionId) {
    if (!missionId) return;
    try {
      const [notesResponse, progressResponse] = await Promise.all([
        window.AST_AUTH.request('/api/notes?mission_id=' + encodeURIComponent(missionId), { method: 'GET' }),
        window.AST_AUTH.request('/api/flashcards/progress?mission_id=' + encodeURIComponent(missionId), { method: 'GET' }),
      ]);
      state.notesByLesson = {};
      (notesResponse.notes || []).forEach((note) => { state.notesByLesson[note.lesson_id] = note.content || ''; });
      state.flashcardProgress = Array.isArray(progressResponse.progress) ? progressResponse.progress : [];
      renderApp(false);
    } catch (error) {
      showToast(error.message || 'Catatan dan progres flashcard gagal dimuat.', 'error');
    }
  }

  async function saveLessonNote(input) {
    const missionId = state.activeMissionId;
    const lessonId = input?.dataset?.lessonId;
    if (!missionId || !lessonId) return;
    const status = document.getElementById('lesson-note-status');
    if (status) status.textContent = 'Menyimpan...';
    try {
      const response = await window.AST_AUTH.request('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ mission_id: missionId, lesson_id: lessonId, content: input.value }),
      });
      state.notesByLesson[lessonId] = input.value;
      if (status) status.textContent = 'Tersimpan';
      if (response.note?.xp_awarded) {
        await loadDashboardSummary();
        showToast('+10 EXP · Catatan pertama untuk lesson ini!', 'success');
      }
    } catch (error) {
      if (status) status.textContent = 'Belum tersimpan';
      showToast(error.message || 'Catatan gagal disimpan.', 'error');
    }
  }

  function scheduleLessonNoteSave(input, immediate = false) {
    const lessonId = input?.dataset?.lessonId;
    if (!lessonId) return;
    state.notesByLesson[lessonId] = input.value;
    if (noteSaveTimer) clearTimeout(noteSaveTimer);
    if (immediate) {
      void saveLessonNote(input);
      return;
    }
    const status = document.getElementById('lesson-note-status');
    if (status) status.textContent = 'Perubahan belum disimpan';
    noteSaveTimer = setTimeout(() => void saveLessonNote(input), 700);
  }

  function getVisibleFlashcards() {
    const cards = state.flashcards.cards || [];
    return state.flashcards.filterUnmastered ? cards.filter((card) => !card.is_mastered) : cards;
  }

  function renderFlashcardModal() {
    const cards = getVisibleFlashcards();
    const card = cards[state.flashcards.index] || null;
    const stage = document.getElementById('flashcard-stage');
    const inner = document.getElementById('flashcard-inner');
    const front = document.getElementById('flashcard-front-text');
    const back = document.getElementById('flashcard-back-text');
    const counter = document.getElementById('flashcard-counter');
    const masterButton = document.querySelector('[data-action="master-flashcard"]');
    const filterButton = document.querySelector('[data-action="toggle-unmastered-flashcards"]');
    if (filterButton) filterButton.textContent = state.flashcards.filterUnmastered ? 'Tampilkan Semua' : 'Belum Paham';
    if (!card) {
      if (front) front.textContent = state.flashcards.filterUnmastered ? 'Semua kartu sudah Paham!' : 'Belum ada kartu untuk ditampilkan';
      if (back) back.textContent = 'Buka lesson dan pastikan istilah kunci tersedia.';
      if (counter) counter.textContent = '0 kartu';
      if (inner) inner.classList.remove('is-flipped');
      if (masterButton) masterButton.disabled = true;
      return;
    }
    if (front) front.textContent = card.term;
    if (back) back.textContent = card.definition;
    if (counter) counter.textContent = 'Kartu ' + (state.flashcards.index + 1) + ' dari ' + cards.length + (card.is_mastered ? ' · Paham ✓' : '');
    if (inner) inner.classList.toggle('is-flipped', Boolean(state.flashcards.flipped));
    if (stage) stage.setAttribute('aria-label', 'Flashcard ' + card.term);
    if (masterButton) {
      masterButton.disabled = Boolean(card.is_mastered);
      masterButton.textContent = card.is_mastered ? '✓ Sudah Paham' : '✓ Tandai Paham';
    }
  }

  function openFlashcardsModal(missionIdOverride) {
    const targetMissionId = missionIdOverride || state.activeMissionId;
    const mission = state.missions.find((item) => item.id === targetMissionId);
    if (!mission) return;
    const progressMap = new Map((state.flashcardProgress || []).map((item) => [item.lesson_id + ':' + item.term_index, Boolean(item.is_mastered)]));
    const cards = [];
    (mission.lessons || []).forEach((lesson, lessonIndex) => {
      if (!isLessonUnlocked(mission, lessonIndex)) return;
      (lesson.key_terms || []).forEach((term, termIndex) => {
        cards.push({
          lesson_id: lesson.id,
          term_index: termIndex,
          lesson_title: lesson.title,
          term: term.term,
          definition: term.definition,
          is_mastered: progressMap.get(lesson.id + ':' + termIndex) || false,
        });
      });
    });
    state.flashcards = { missionId: mission.id, cards, index: 0, flipped: false, filterUnmastered: false };
    document.getElementById('modal-flashcards')?.classList.remove('hidden');
    renderFlashcardModal();
  }

  function openCheatSheetModal(missionIdOverride) {
    const targetMissionId = missionIdOverride || state.activeMissionId;
    const mission = state.missions.find((item) => item.id === targetMissionId);
    if (!mission) return;
    const lessons = (mission.lessons || []).filter((lesson, index) => isLessonUnlocked(mission, index));
    const content = lessons.map((lesson, index) => {
      const terms = (lesson.key_terms || []).map((term) => '<li class="mb-2"><strong>' + window.AST_UTILS.escapeHtml(term.term) + ':</strong> ' + window.AST_UTILS.escapeHtml(term.definition) + '</li>').join('');
      const note = state.notesByLesson?.[lesson.id] || '';
      return '<section class="border-b border-hairline dark:border-darkborder pb-4"><h3 class="font-display-tight text-lg text-ink dark:text-darktext">Lesson ' + (index + 1) + ' · ' + window.AST_UTILS.escapeHtml(lesson.title) + '</h3><ul class="mt-3 list-disc pl-5 text-sm text-ink-body dark:text-darkmuted">' + terms + '</ul>' + (note.trim() ? '<div class="mt-3 rounded-xl bg-brand-wash/60 dark:bg-darkraised p-3"><p class="text-xs font-bold text-brand mb-1">Catatan Pribadi</p><p class="text-sm whitespace-pre-wrap">' + window.AST_UTILS.escapeHtml(note) + '</p></div>' : '') + '</section>';
    }).join('');
    const container = document.getElementById('cheat-sheet-content');
    if (container) container.innerHTML = '<h2 class="font-display-tight text-2xl text-ink dark:text-darktext">' + window.AST_UTILS.escapeHtml(mission.title) + '</h2><p class="text-xs text-ink-muted dark:text-darkmuted">Ringkasan istilah kunci dan catatan pribadi dari lesson yang sudah terbuka.</p>' + (content || '<p>Belum ada lesson yang terbuka.</p>');
    document.getElementById('modal-cheat-sheet')?.classList.remove('hidden');
  }

function updateQuotaCountdown() {
    const element = document.getElementById('quota-reset-countdown');
    if (!element) return;
    const resetAt = state.aiQuota?.reset_at ? new Date(state.aiQuota.reset_at).getTime() : 0;
    if (!resetAt || Number.isNaN(resetAt)) {
      element.textContent = 'Belum tersedia';
      return;
    }
    const remaining = Math.max(0, resetAt - Date.now());
    const hours = Math.floor(remaining / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);
    const seconds = Math.floor((remaining % 60_000) / 1_000);
    element.textContent = hours + 'j ' + minutes + 'm ' + seconds + 'd';
    if (!quotaCountdownTimer) quotaCountdownTimer = setInterval(updateQuotaCountdown, 1000);
  }

  function updateReadingProgress() {
    const fill = document.getElementById('reading-progress-fill');
    const prose = document.querySelector('.lesson-prose');
    if (!fill || !prose) return;
    const rect = prose.getBoundingClientRect();
    const total = Math.max(1, prose.scrollHeight - window.innerHeight);
    const scrolled = Math.max(0, Math.min(total, -rect.top));
    fill.style.width = Math.round(scrolled / total * 100) + '%';
  }

    function bindEvents() {
    // Theme toggles
    document.getElementById('theme-toggle-desktop')?.addEventListener('click', toggleTheme);
    document.getElementById('theme-toggle-mobile')?.addEventListener('click', toggleTheme);

    // Sidebar controls
    document.getElementById('desktop-logo-toggle')?.addEventListener('click', toggleDesktopSidebar);
    document.getElementById('mobile-sidebar-open')?.addEventListener('click', openMobileSidebar);
    document.getElementById('mobile-sidebar-close')?.addEventListener('click', () => closeMobileSidebar(true));
    document.getElementById('mobile-sidebar-backdrop')?.addEventListener('click', () => closeMobileSidebar(true));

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

      if (action === 'generate-hard-quiz') {
        void generateHardQuizBatch();
      } else if (action === 'hard-quiz-answer') {
        const batchIndex = Number(actionBtn.getAttribute('data-batch-index'));
        const questionIndex = Number(actionBtn.getAttribute('data-question-index'));
        const optionIndex = Number(actionBtn.getAttribute('data-option-index'));
        const batch = state.quizArena.batches?.[batchIndex];
        if (batch && !batch.submitted && Number.isInteger(questionIndex) && Number.isInteger(optionIndex) && optionIndex >= 0 && optionIndex <= 3) {
          batch.answers[questionIndex] = optionIndex;
          renderApp(false);
        }
      } else if (action === 'submit-hard-quiz') {
        void submitHardQuizBatch(Number(actionBtn.getAttribute('data-batch-index')));
      } else if (action === 'open-flashcards') {
        const targetMissionId = actionBtn.getAttribute('data-mission-id');
        if (targetMissionId) void loadWorkspaceSupport(targetMissionId).then(() => openFlashcardsModal(targetMissionId));
        else openFlashcardsModal();
      } else if (action === 'close-flashcards') {
        document.getElementById('modal-flashcards')?.classList.add('hidden');
      } else if (action === 'flip-flashcard') {
        state.flashcards.flipped = !state.flashcards.flipped;
        renderFlashcardModal();
      } else if (action === 'shuffle-flashcards') {
        for (let i = state.flashcards.cards.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [state.flashcards.cards[i], state.flashcards.cards[j]] = [state.flashcards.cards[j], state.flashcards.cards[i]];
        }
        state.flashcards.index = 0; state.flashcards.flipped = false; renderFlashcardModal();
      } else if (action === 'toggle-unmastered-flashcards') {
        state.flashcards.filterUnmastered = !state.flashcards.filterUnmastered;
        state.flashcards.index = 0; state.flashcards.flipped = false; renderFlashcardModal();
      } else if (action === 'next-flashcard') {
        const visibleCards = getVisibleFlashcards();
        state.flashcards.index = visibleCards.length ? (state.flashcards.index + 1) % visibleCards.length : 0;
        state.flashcards.flipped = false; renderFlashcardModal();
      } else if (action === 'master-flashcard') {
        const card = getVisibleFlashcards()[state.flashcards.index];
        if (card && !card.is_mastered) {
          void window.AST_AUTH.request('/api/flashcards/progress', { method: 'POST', body: JSON.stringify({ mission_id: state.flashcards.missionId, lesson_id: card.lesson_id, term_index: card.term_index, is_mastered: true }) }).then(async (response) => {
            card.is_mastered = true;
            if (response.progress?.xp_awarded) { await loadDashboardSummary(); showToast('+5 EXP · Istilah berhasil dikuasai!', 'success'); }
            else showToast('Flashcard ditandai Paham.', 'success');
            renderFlashcardModal();
          }).catch((error) => showToast(error.message || 'Progres flashcard gagal disimpan.', 'error'));
        }
      } else if (action === 'open-cheat-sheet') {
        const targetMissionId = actionBtn.getAttribute('data-mission-id');
        if (targetMissionId) void loadWorkspaceSupport(targetMissionId).then(() => openCheatSheetModal(targetMissionId));
        else openCheatSheetModal();
      } else if (action === 'edit-mission') {
        openEditMissionModal(actionBtn.getAttribute('data-mission-id'));
      } else if (action === 'close-edit-mission') {
        document.getElementById('modal-edit-mission')?.classList.add('hidden');
        state.editingMissionId = null;
      } else if (action === 'close-cheat-sheet') {
        document.getElementById('modal-cheat-sheet')?.classList.add('hidden');
      } else if (action === 'copy-cheat-sheet') {
        const text = document.getElementById('cheat-sheet-content')?.innerText || '';
        navigator.clipboard?.writeText(text).then(() => showToast('Ringkasan berhasil disalin.', 'success')).catch(() => showToast('Clipboard tidak tersedia di browser ini.', 'error'));
      } else if (action === 'print-cheat-sheet') {
        window.print();
      } else if (action === 'scroll-to-note') {
        document.getElementById('lesson-quick-note')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.getElementById('lesson-quick-note-input')?.focus({ preventScroll: true });
      } else if (action === 'set-reading-size') {
        const size = actionBtn.getAttribute('data-size');
        if (!['sm','md','lg'].includes(size)) return;
        state.readingFontSize = size;
        localStorage.setItem('astvibe-reading-size', size);
        const prose = document.querySelector('.lesson-prose');
        if (prose) prose.classList.remove('reading-size-sm','reading-size-md','reading-size-lg'), prose.classList.add('reading-size-' + size);
        document.querySelectorAll('[data-action="set-reading-size"]').forEach((button) => button.classList.toggle('border-brand', button.getAttribute('data-size') === size));
      } else if (action === 'copy-example-code') {
        const code = document.getElementById('lesson-example-code')?.innerText || '';
        navigator.clipboard?.writeText(code).then(() => showToast('Contoh berhasil disalin.', 'success')).catch(() => showToast('Clipboard tidak tersedia di browser ini.', 'error'));
      } else if (action === 'sign-out') {
        void window.AST_AUTH.signOut();
      } else if (action === 'apply-mission-preset') {
        const preset = actionBtn.getAttribute('data-preset');
        const presets = {
          database: { title: 'Basis Data Relasional', description: 'Pelajari konsep basis data relasional, pemodelan data, ERD, normalisasi, SQL, relasi tabel, dan integritas data.', goals: 'Mampu merancang skema relasional dan menulis query SQL dasar dengan benar.' },
          accounting: { title: 'Pengantar Akuntansi', description: 'Pelajari prinsip dasar akuntansi, persamaan akuntansi, jurnal umum, buku besar, neraca saldo, dan laporan keuangan.', goals: 'Mampu memahami siklus akuntansi dan membaca laporan keuangan dasar.' },
          calculus: { title: 'Kalkulus Diferensial', description: 'Pelajari fungsi, limit, kontinuitas, turunan, aturan diferensiasi, aplikasi turunan, dan optimasi.', goals: 'Mampu menyelesaikan turunan dan menerapkannya pada masalah nyata.' },
        };
        const value = presets[preset];
        if (value) {
          document.getElementById('input-mission-title').value = value.title;
          document.getElementById('input-mission-desc').value = value.description;
          document.getElementById('input-mission-goals').value = value.goals;
        }
      } else if (action === 'open-generate-modal') {
        openGenerateMissionModal();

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
          async () => {
            try {
              await window.AST_AUTH.request('/api/groups', {
                method: 'DELETE',
                body: JSON.stringify({ group_id: gId }),
              });
              state.groups = state.groups.filter((g) => g.id !== gId);
              state.missions.forEach((m) => {
                if (m.group_id === gId) m.group_id = '';
              });
              if (state.selectedGroupId === gId) state.selectedGroupId = 'all';
              saveState();
              renderApp(false);
              showToast(`Grup "${grp.name}" dihapus.`, 'info');
            } catch (error) {
              showToast(error.message || 'Gagal menghapus grup.', 'error');
            }
          }
        );
      } else if (action === 'open-mission') {
        const mId = actionBtn.getAttribute('data-mission-id');
        state.activeMissionId = mId;
        state.activeLessonIndex = 0;
        state.view = 'workspace';
        state.mobileLessonListOpen = false;
        renderApp(true);
        void loadWorkspaceSupport(mId);
      } else if (action === 'delete-mission') {
        const mId = actionBtn.getAttribute('data-mission-id');
        const mission = state.missions.find((m) => m.id === mId);
        if (!mission) return;
        openConfirmModal(
          'Hapus Mission?',
          `Mission "${mission.title}" beserta seluruh progres kuisnya akan dihapus permanen dari akunmu.`,
          async () => {
            try {
              await window.AST_AUTH.request(`/api/missions/${encodeURIComponent(mId)}`, { method: 'DELETE' });
              state.missions = state.missions.filter((m) => m.id !== mId);
              state.cachedCloudMissionIds = state.missions
                .filter(Boolean)
                .map((item) => item.id);
              saveState();
              renderApp(false);
              showToast('Mission berhasil dihapus.', 'info');
            } catch (error) {
              showToast(error.message || 'Gagal menghapus mission.', 'error');
            }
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
        void submitActiveQuiz();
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

    document.addEventListener('input', (e) => {
      if (e.target?.id === 'lesson-quick-note-input') scheduleLessonNoteSave(e.target);
      if (e.target?.id === 'mission-search') {
        const cursor = e.target.selectionStart;
        state.missionSearch = e.target.value;
        renderApp(false);
        const nextInput = document.getElementById('mission-search');
        if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(cursor, cursor); }
      }
    });
    document.addEventListener('submit', (e) => {
      if (e.target?.id === 'edit-mission-form') void handleEditMissionSubmit(e);
    });
    document.addEventListener('focusout', (e) => {
      if (e.target?.id === 'lesson-quick-note-input' && noteSaveTimer) {
        clearTimeout(noteSaveTimer);
        noteSaveTimer = null;
        void saveLessonNote(e.target);
      }
    });
    window.addEventListener('scroll', updateReadingProgress, { passive: true });

    // Reassign grup dari dalam workspace
    document.addEventListener('change', (e) => {
      if (e.target.id === 'hard-quiz-mission-select') {
        state.quizArena = { selectedMissionId: e.target.value || null, sessionId: null, batches: [], batchesGenerated: 0, generating: false }; saveState();
        renderApp(false);
        return;
      }
      if (e.target.id !== 'workspace-group-select') return;
      const missionId = e.target.getAttribute('data-mission-id');
      const mission = state.missions.find((item) => item.id === missionId);
      if (!mission) return;
      const previousGroupId = mission.group_id || '';
      const nextGroupId = e.target.value || '';
      window.AST_AUTH.request('/api/mission-group', {
        method: 'POST',
        body: JSON.stringify({
          mission_id: missionId,
          group_id: nextGroupId || null,
        }),
      }).then(() => {
        mission.group_id = nextGroupId;
        saveState();
        showToast('Grup mission diperbarui.', 'success');
      }).catch((error) => {
        e.target.value = previousGroupId;
        showToast(error.message || 'Gagal memperbarui grup mission.', 'error');
      });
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
    await new Promise((r) => setTimeout(r, 350));
    loadState();
    try {
      await syncCloudState();
      await loadDashboardSummary();
      await loadAiQuotaSummary();
    } catch (error) {
      showToast(error.message || 'Gagal memperbarui data dari cloud.', 'error');
    }
    renderApp(false);
    showToast('Tampilan diperbarui.', 'info');
  }

  // ---------- Bootstrap ----------
  async function bootstrap() {
    loadState();
    initTheme();
    state.sidebarCollapsed = localStorage.getItem(SIDEBAR_KEY) !== 'false';
    applyDesktopSidebarState();
    bindEvents();

    window.AST_ANIM.initLenisSmoothScroll();
    window.AST_ANIM.initBackToTop();
    window.AST_ANIM.initPullToRefresh(performRefresh);

    const authenticated = await window.AST_AUTH_READY;
    if (!authenticated) return;

    try {
      await syncCloudState();
      await loadDashboardSummary();
      await loadAiQuotaSummary();
    } catch (error) {
      showToast(error.message || 'Gagal memuat data cloud. Periksa koneksi lalu muat ulang.', 'error');
    }

    state.view = 'dashboard';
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
