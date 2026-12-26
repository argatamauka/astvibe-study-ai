/* ==========================================================================
   Konstanta Aplikasi & Konfigurasi API
   PENTING: JANGAN pernah mengisi Gemini API key asli di file frontend publik!
   Saat produksi, pindahkan pemanggilan Gemini ke Route Handler server (/api/*)
   dan simpan API key di environment variable server.
   ========================================================================== */
window.AST_CONFIG = {
  STORAGE_KEY: 'astvibe_study_ai_data_v2',
  THEME_KEY: 'astvibe_study_ai_theme',
  SIDEBAR_KEY: 'astvibe_study_ai_sidebar_collapsed',
  QUIZ_PASS_SCORE: 2, // Minimal benar 2 dari 3 soal untuk lanjut lesson berikutnya
  PRELOADER_DURATION_MS: 4000,
  // Kosongkan untuk deployment statis publik. Mode Contoh Demo berjalan penuh tanpa API key.
  GEMINI_API_KEY: '',
  GEMINI_MODEL: 'gemini-3-flash-preview',
};
