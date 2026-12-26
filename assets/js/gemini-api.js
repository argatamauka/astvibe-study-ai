/* ==========================================================================
   Integrasi Gemini API (Structured JSON Output)
   Catatan Keamanan:
   Saat deploy publik, API key TIDAK BOLEH ditaruh di frontend!
   Gunakan API Route server (Next.js /api/generate-mission & /api/generate-lessons).
   ========================================================================== */
window.AST_GEMINI = (function () {
  function getApiKey() {
    return (window.AST_CONFIG && window.AST_CONFIG.GEMINI_API_KEY) || '';
  }

  function getEndpoint() {
    const model = (window.AST_CONFIG && window.AST_CONFIG.GEMINI_MODEL) || 'gemini-3-flash-preview';
    return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${getApiKey()}`;
  }

  function missingKeyError() {
    return new Error(
      'API key Gemini sengaja dikosongkan demi keamanan versi HTML statis publik. Silakan coba fitur "Muat Contoh Mission (Demo)" (lengkap 12 lesson & kuis interaktif), atau hubungkan ke endpoint server Next.js saat produksi.'
    );
  }

  const lessonSchema = {
    type: 'OBJECT',
    properties: {
      title: { type: 'STRING' },
      read_time: { type: 'STRING' },
      key_terms: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            term: { type: 'STRING' },
            definition: { type: 'STRING' },
          },
          required: ['term', 'definition'],
        },
      },
      content_markdown: { type: 'STRING' },
      practical_example: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          scenario: { type: 'STRING' },
          code_or_steps: { type: 'STRING' },
          takeaway: { type: 'STRING' },
        },
        required: ['title', 'scenario', 'code_or_steps', 'takeaway'],
      },
      quiz: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            question: { type: 'STRING' },
            options: { type: 'ARRAY', items: { type: 'STRING' } },
            correct_index: { type: 'INTEGER' },
            explanation: { type: 'STRING' },
          },
          required: ['question', 'options', 'correct_index', 'explanation'],
        },
      },
    },
    required: ['title', 'read_time', 'key_terms', 'content_markdown', 'practical_example', 'quiz'],
  };

  async function callGemini(prompt, responseSchema) {
    if (!getApiKey()) {
      throw missingKeyError();
    }

    const res = await fetch(getEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.65,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Permintaan Gemini gagal (status ${res.status}). Periksa kuota atau konfigurasi API key.`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Respons AI kosong atau tidak sesuai format JSON.');
    }
    return JSON.parse(text);
  }

  async function generateInitialMission({ title, description, goals }) {
    const prompt = `Kamu adalah perancang kurikulum kuliah di Indonesia untuk platform ASTvibe Study AI.
Buat rencana belajar "curi start" untuk mahasiswa dalam Bahasa Indonesia yang santai, jelas, dan akademis.

Judul Mission: ${title}
Deskripsi Topik: ${description}
Goals Belajar: ${goals || 'Paham konsep dasar dan prasyarat sebelum kelas dimulai.'}

Aturan Wajib:
1. outline_titles berisi TEPAT 12 sampai 15 judul lesson berurutan dari prasyarat paling dasar hingga penerapan lanjut.
2. lessons berisi TEPAT 3 lesson pertama (sesuai outline_titles[0..2]).
3. Di dalam content_markdown, tandai istilah kunci menggunakan sintaks ==Istilah Kunci== agar menonjol.
4. Sertakan key_terms (3 istilah), practical_example nyata, dan tepat 3 soal quiz pilihan ganda (4 opsi, correct_index 0-3) beserta explanation.`;

    const schema = {
      type: 'OBJECT',
      properties: {
        outline_titles: { type: 'ARRAY', items: { type: 'STRING' } },
        lessons: { type: 'ARRAY', items: lessonSchema },
      },
      required: ['outline_titles', 'lessons'],
    };

    return callGemini(prompt, schema);
  }

  async function generateNextLessons({ mission, startIndex, count = 2 }) {
    const targetTitles = mission.outline_titles.slice(startIndex, startIndex + count);
    const prompt = `Lanjutkan mission ASTvibe Study AI berikut dalam Bahasa Indonesia:
Judul Mission: ${mission.title}
Deskripsi: ${mission.description}
Lesson yang harus dibuat sekarang (buat lengkap sesuai urutan judul):
${targetTitles.map((t, i) => `${startIndex + i + 1}. ${t}`).join('\n')}

Aturan Wajib:
- Tandai istilah penting di content_markdown dengan sintaks ==Istilah==.
- Sertakan 3 key_terms, practical_example nyata, dan tepat 3 soal pilihan ganda (4 opsi) beserta explanation.`;

    const schema = {
      type: 'OBJECT',
      properties: {
        lessons: { type: 'ARRAY', items: lessonSchema },
      },
      required: ['lessons'],
    };

    return callGemini(prompt, schema);
  }

  return {
    generateInitialMission,
    generateNextLessons,
    hasApiKey: () => Boolean(getApiKey()),
  };
})();
