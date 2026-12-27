import { HttpError } from "@/lib/api/http";
import {
  hardQuizResponseSchema,
  initialMissionResponseSchema,
  nextLessonsResponseSchema,
  type HardQuizOutput,
  type InitialMissionOutput,
} from "@/lib/gemini/schema";

type GeminiResult<T> = {
  data: T;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
};

function buildEndpoint(model: string): string {
  if (!/^[a-zA-Z0-9._-]{1,100}$/.test(model)) {
    throw new HttpError(500, "Nama model Gemini pada konfigurasi server tidak valid.");
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

async function generateJson<T>(
  prompt: string,
  responseSchema: Record<string, unknown>,
  modelCandidates: string[],
): Promise<GeminiResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(503, "Gemini belum dikonfigurasi di server.", "GEMINI_NOT_CONFIGURED");
  }

  const models = [...new Set(modelCandidates.filter(Boolean))];
  if (!models.length) {
    throw new HttpError(503, "Tidak ada model Gemini yang dikonfigurasi.", "GEMINI_MODEL_MISSING");
  }

  let lastError: HttpError | null = null;
  for (const model of models) {
    let response: Response;
    try {
      response = await fetch(buildEndpoint(model), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(55_000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.65,
          },
        }),
      });
    } catch {
      lastError = new HttpError(503, `Model ${model} tidak dapat dijangkau. Mencoba fallback berikutnya.`, "GEMINI_UNAVAILABLE");
      continue;
    }

    if (!response.ok) {
      if (response.status === 429) {
        lastError = new HttpError(429, `Model ${model} sedang terkena rate limit. Mencoba fallback berikutnya.`, "GEMINI_RATE_LIMITED");
        continue;
      }
      if (response.status === 503 || response.status >= 500) {
        lastError = new HttpError(503, `Model ${model} sedang tidak tersedia. Mencoba fallback berikutnya.`, "GEMINI_UNAVAILABLE");
        continue;
      }

      // A 404 is fallback-eligible only when Google explicitly says that this
      // model is missing or does not support generateContent. Other 404s may
      // indicate an endpoint/project problem and must remain visible.
      if (response.status === 404) {
        let providerMessage = "";
        try {
          const errorPayload = await response.clone().json() as {
            error?: { message?: unknown };
          };
          providerMessage = typeof errorPayload.error?.message === "string"
            ? errorPayload.error.message
            : "";
        } catch {
          // Keep the original HTTP failure when Google returns a non-JSON body.
        }
        const modelUnavailable =
          /model .* (is not found|not found)|not supported for generatecontent|unknown model/i.test(providerMessage);
        if (modelUnavailable) {
          lastError = new HttpError(503, `Model ${model} tidak tersedia untuk generateContent. Mencoba fallback berikutnya.`, "GEMINI_MODEL_UNAVAILABLE");
          continue;
        }
      }

      throw new HttpError(502, `Gemini menolak permintaan (HTTP ${response.status}) pada model ${model}.`, "GEMINI_REQUEST_FAILED");
    }

    let payload: Record<string, unknown>;
    try {
      payload = await response.json() as Record<string, unknown>;
    } catch {
      throw new HttpError(502, "Respons Gemini bukan JSON yang valid.", "INVALID_GEMINI_RESPONSE");
    }

    const candidates = payload.candidates;
    const first = Array.isArray(candidates) ? candidates[0] as Record<string, unknown> | undefined : undefined;
    const content = first && typeof first === "object" ? first.content as Record<string, unknown> | undefined : undefined;
    const parts = content && Array.isArray(content.parts) ? content.parts as Array<Record<string, unknown>> : [];
    const text = parts.map((part) => part.text).find((item) => typeof item === "string");

    if (typeof text !== "string" || !text.trim()) {
      throw new HttpError(502, "Gemini tidak mengembalikan konten yang dapat dibaca.", "EMPTY_GEMINI_RESPONSE");
    }

    let data: T;
    try {
      data = JSON.parse(text) as T;
    } catch {
      throw new HttpError(502, "Gemini mengembalikan JSON yang tidak dapat dibaca.", "INVALID_GEMINI_JSON");
    }

    const usage = payload.usageMetadata as Record<string, unknown> | undefined;
    const servedModel = typeof payload.modelVersion === "string" && payload.modelVersion.trim()
      ? payload.modelVersion.trim()
      : model;

    return {
      data,
      // Store Google's reported model version when available, not only the
      // configured candidate alias.
      model: servedModel,
      inputTokens: Number.isInteger(usage?.promptTokenCount) ? Number(usage?.promptTokenCount) : null,
      outputTokens: Number.isInteger(usage?.candidatesTokenCount) ? Number(usage?.candidatesTokenCount) : null,
    };
  }

  throw lastError || new HttpError(503, "Semua model Gemini fallback sedang tidak tersedia.", "GEMINI_UNAVAILABLE");
}

export async function generateInitialMission(input: {
  title: string;
  description: string;
  goals: string;
}): Promise<GeminiResult<InitialMissionOutput>> {
  const prompt = `Kamu adalah perancang kurikulum kuliah di Indonesia untuk platform ASTvibe Study AI.
Buat rencana belajar "curi start" untuk mahasiswa dalam Bahasa Indonesia yang santai, jelas, dan akademis.

Judul Mission: ${input.title}
Deskripsi Topik: ${input.description}
Goals Belajar: ${input.goals || "Paham konsep dasar dan prasyarat sebelum kelas dimulai."}

Aturan Wajib:
1. outline_titles berisi TEPAT 12 sampai 15 judul lesson berurutan dari prasyarat paling dasar hingga penerapan lanjut.
2. lessons berisi TEPAT 3 lesson pertama (sesuai outline_titles[0..2]).
3. Di dalam content_markdown, tandai istilah kunci menggunakan sintaks ==Istilah Kunci== agar menonjol.
4. Sertakan tepat 3 key_terms, practical_example nyata, dan tepat 3 soal quiz pilihan ganda (4 opsi, correct_index 0-3) beserta explanation.
5. Hindari pertanyaan definisi yang dangkal. Utamakan pemahaman dan penerapan bertahap.`;

  return generateJson<InitialMissionOutput>(
    prompt,
    initialMissionResponseSchema,
    [process.env.GEMINI_MISSION_MODEL || "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],
  );
}

export async function generateNextLessons(input: {
  title: string;
  description: string;
  expectedTitles: string[];
}): Promise<GeminiResult<{ lessons: InitialMissionOutput["lessons"] }>> {
  const prompt = `Lanjutkan mission ASTvibe Study AI berikut dalam Bahasa Indonesia.
Judul Mission: ${input.title}
Deskripsi: ${input.description}
Lesson yang harus dibuat sekarang (buat lengkap sesuai urutan judul):
${input.expectedTitles.map((title, index) => `${index + 1}. ${title}`).join("\n")}

Aturan Wajib:
- Tandai istilah penting di content_markdown dengan sintaks ==Istilah==.
- Sertakan tepat 3 key_terms, practical_example nyata, dan tepat 3 soal pilihan ganda (4 opsi) beserta explanation.
- Materi harus berkembang dari lesson sebelumnya, tidak mengulang seluruh penjelasan.
- Pastikan judul lesson sama persis dengan judul yang diminta.`;

  return generateJson(
    prompt,
    nextLessonsResponseSchema,
    [process.env.GEMINI_LESSON_MODEL || "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],
  );
}

export async function generateHardQuizBatch(input: {
  title: string;
  description: string;
  outlineTitles: string[];
  lessons: Array<{ title: string; content: string; keyTerms: string[] }>;
}): Promise<GeminiResult<HardQuizOutput>> {
  const lessonContext = input.lessons.map((lesson, index) =>
    `Lesson ${index + 1}: ${lesson.title}\nIstilah: ${lesson.keyTerms.join(", ")}\nMateri: ${lesson.content.slice(0, 4_000)}`
  ).join("\n\n");
  const prompt = `Kamu adalah penguji akademik ASTvibe Study AI. Buat tepat 3 soal Quiz Sulit untuk mahasiswa berdasarkan Mission berikut.

Mission: ${input.title}
Deskripsi: ${input.description}
Master Outline:
${input.outlineTitles.map((title, index) => `${index + 1}. ${title}`).join("\n")}

Materi yang telah dipelajari:
${lessonContext || "Gunakan outline dan deskripsi mission sebagai konteks."}

Ketentuan wajib:
1. Buat tepat 3 soal pilihan ganda dengan 4 opsi yang sama-sama masuk akal.
2. Semua soal harus HOTS: analisis kasus, evaluasi keputusan, edge case, debugging konseptual, atau penerapan lintas konsep.
3. Dilarang membuat soal hafalan definisi atau pertanyaan yang jawabannya langsung tersurat pada judul.
4. Setiap soal harus punya konteks kasus yang cukup, satu jawaban paling tepat, dan pembahasan mendalam yang menjelaskan alasan jawaban benar serta kelemahan opsi lain.
5. Variasikan bentuk soal; jangan mengulang pola pertanyaan yang sama.
6. Gunakan Bahasa Indonesia yang jelas dan tingkat kesulitan tinggi tetapi tetap adil.
7. Kembalikan JSON sesuai schema dengan correct_index 0 sampai 3.`;

  return generateJson(
    prompt,
    hardQuizResponseSchema,
    [process.env.GEMINI_QUIZ_MODEL || "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],
  );
}
