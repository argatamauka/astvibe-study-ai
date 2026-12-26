import { HttpError } from "@/lib/api/http";
import {
  initialMissionResponseSchema,
  nextLessonsResponseSchema,
  type InitialMissionOutput,
} from "@/lib/gemini/schema";

const DEFAULT_MODEL = "gemini-3-flash-preview";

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
): Promise<GeminiResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(503, "Gemini belum dikonfigurasi di server.", "GEMINI_NOT_CONFIGURED");
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const response = await fetch(buildEndpoint(model), {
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

  if (!response.ok) {
    if (response.status === 429) {
      throw new HttpError(429, "Kuota Gemini sedang penuh. Silakan coba lagi nanti.", "GEMINI_RATE_LIMITED");
    }
    if (response.status >= 500) {
      throw new HttpError(503, "Layanan Gemini sedang bermasalah. Silakan coba lagi.", "GEMINI_UNAVAILABLE");
    }
    throw new HttpError(502, `Gemini menolak permintaan (HTTP ${response.status}).`, "GEMINI_REQUEST_FAILED");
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
    throw new HttpError(502, "Gemini tidak mengembalikan konten lesson.", "EMPTY_GEMINI_RESPONSE");
  }

  let data: T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    throw new HttpError(502, "Gemini mengembalikan JSON yang tidak dapat dibaca.", "INVALID_GEMINI_JSON");
  }

  const usage = payload.usageMetadata as Record<string, unknown> | undefined;
  return {
    data,
    model,
    inputTokens: Number.isInteger(usage?.promptTokenCount) ? Number(usage?.promptTokenCount) : null,
    outputTokens: Number.isInteger(usage?.candidatesTokenCount) ? Number(usage?.candidatesTokenCount) : null,
  };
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

  return generateJson<InitialMissionOutput>(prompt, initialMissionResponseSchema);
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

  return generateJson(prompt, nextLessonsResponseSchema);
}
