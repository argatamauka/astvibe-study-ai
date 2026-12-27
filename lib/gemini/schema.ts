import { HttpError } from "@/lib/api/http";

export type GeminiQuizQuestion = {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

export type GeminiLesson = {
  title: string;
  read_time: string;
  key_terms: Array<{ term: string; definition: string }>;
  content_markdown: string;
  practical_example: {
    title: string;
    scenario: string;
    code_or_steps: string;
    takeaway: string;
  };
  quiz: GeminiQuizQuestion[];
};

export type InitialMissionOutput = {
  outline_titles: string[];
  lessons: GeminiLesson[];
};

export const lessonResponseSchema = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    read_time: { type: "STRING" },
    key_terms: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          term: { type: "STRING" },
          definition: { type: "STRING" },
        },
        required: ["term", "definition"],
      },
    },
    content_markdown: { type: "STRING" },
    practical_example: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        scenario: { type: "STRING" },
        code_or_steps: { type: "STRING" },
        takeaway: { type: "STRING" },
      },
      required: ["title", "scenario", "code_or_steps", "takeaway"],
    },
    quiz: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correct_index: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "options", "correct_index", "explanation"],
      },
    },
  },
  required: [
    "title",
    "read_time",
    "key_terms",
    "content_markdown",
    "practical_example",
    "quiz",
  ],
} as const;

export const initialMissionResponseSchema = {
  type: "OBJECT",
  properties: {
    outline_titles: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    lessons: {
      type: "ARRAY",
      items: lessonResponseSchema,
    },
  },
  required: ["outline_titles", "lessons"],
} as const;

export const nextLessonsResponseSchema = {
  type: "OBJECT",
  properties: {
    lessons: {
      type: "ARRAY",
      items: lessonResponseSchema,
    },
  },
  required: ["lessons"],
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requireString(value: unknown, field: string, max = 20_000): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new HttpError(502, `Respons Gemini memiliki ${field} yang tidak valid.`, "INVALID_GEMINI_OUTPUT");
  }
  return value;
}

export function validateGeminiLesson(value: unknown): GeminiLesson {
  if (!isRecord(value)) {
    throw new HttpError(502, "Format lesson dari Gemini tidak valid.", "INVALID_GEMINI_OUTPUT");
  }

  const title = requireString(value.title, "title", 160);
  const read_time = requireString(value.read_time, "read_time", 40);
  const content_markdown = requireString(value.content_markdown, "content_markdown");

  if (!Array.isArray(value.key_terms) || value.key_terms.length !== 3) {
    throw new HttpError(502, "Setiap lesson harus memiliki tepat 3 istilah kunci.", "INVALID_GEMINI_OUTPUT");
  }

  const key_terms = value.key_terms.map((item) => {
    if (!isRecord(item)) {
      throw new HttpError(502, "Format istilah kunci Gemini tidak valid.", "INVALID_GEMINI_OUTPUT");
    }
    return {
      term: requireString(item.term, "key_terms.term", 120),
      definition: requireString(item.definition, "key_terms.definition", 600),
    };
  });

  if (!isRecord(value.practical_example)) {
    throw new HttpError(502, "Contoh praktik Gemini tidak valid.", "INVALID_GEMINI_OUTPUT");
  }

  const practical_example = {
    title: requireString(value.practical_example.title, "practical_example.title", 160),
    scenario: requireString(value.practical_example.scenario, "practical_example.scenario", 2_000),
    code_or_steps: requireString(value.practical_example.code_or_steps, "practical_example.code_or_steps", 4_000),
    takeaway: requireString(value.practical_example.takeaway, "practical_example.takeaway", 1_000),
  };

  if (!Array.isArray(value.quiz) || value.quiz.length !== 3) {
    throw new HttpError(502, "Setiap lesson harus memiliki tepat 3 soal kuis.", "INVALID_GEMINI_OUTPUT");
  }

  const quiz = value.quiz.map((item) => {
    if (!isRecord(item)) {
      throw new HttpError(502, "Format soal kuis Gemini tidak valid.", "INVALID_GEMINI_OUTPUT");
    }
    if (!Array.isArray(item.options) || item.options.length !== 4 ||
        item.options.some((option) => typeof option !== "string" || !option.trim())) {
      throw new HttpError(502, "Setiap soal harus memiliki tepat 4 opsi.", "INVALID_GEMINI_OUTPUT");
    }
    if (!Number.isInteger(item.correct_index) ||
        Number(item.correct_index) < 0 || Number(item.correct_index) > 3) {
      throw new HttpError(502, "Kunci jawaban Gemini tidak valid.", "INVALID_GEMINI_OUTPUT");
    }
    return {
      question: requireString(item.question, "quiz.question", 2_000),
      options: item.options as string[],
      correct_index: Number(item.correct_index),
      explanation: typeof item.explanation === "string" ? item.explanation : "",
    };
  });

  return {
    title,
    read_time,
    key_terms,
    content_markdown,
    practical_example,
    quiz,
  };
}

export function validateInitialMission(value: unknown): InitialMissionOutput {
  if (!isRecord(value) ||
      !Array.isArray(value.outline_titles) ||
      value.outline_titles.length < 12 ||
      value.outline_titles.length > 15 ||
      value.outline_titles.some((item) => typeof item !== "string" || !item.trim() || item.length > 160)) {
    throw new HttpError(502, "Outline mission dari Gemini harus berisi 12–15 judul valid.", "INVALID_GEMINI_OUTPUT");
  }

  const outline_titles = value.outline_titles as string[];
  if (new Set(outline_titles.map((item) => item.trim().toLocaleLowerCase("id"))).size !== outline_titles.length) {
    throw new HttpError(502, "Judul lesson dari Gemini harus unik.", "INVALID_GEMINI_OUTPUT");
  }

  if (!Array.isArray(value.lessons) || value.lessons.length !== 3) {
    throw new HttpError(502, "Gemini harus menghasilkan tepat 3 lesson awal.", "INVALID_GEMINI_OUTPUT");
  }

  const lessons = value.lessons.map(validateGeminiLesson);
  for (let index = 0; index < lessons.length; index += 1) {
    if (lessons[index].title.trim() !== outline_titles[index].trim()) {
      throw new HttpError(502, `Judul lesson ke-${index + 1} tidak sesuai outline.`, "INVALID_GEMINI_OUTPUT");
    }
  }

  return { outline_titles, lessons };
}

export function validateNextLessons(value: unknown, expectedTitles: string[]): GeminiLesson[] {
  if (!isRecord(value) || !Array.isArray(value.lessons) || value.lessons.length !== expectedTitles.length) {
    throw new HttpError(502, "Jumlah lesson dari Gemini tidak sesuai permintaan.", "INVALID_GEMINI_OUTPUT");
  }

  const lessons = value.lessons.map(validateGeminiLesson);
  for (let index = 0; index < lessons.length; index += 1) {
    if (lessons[index].title.trim() !== expectedTitles[index].trim()) {
      throw new HttpError(502, `Judul lesson ke-${index + 1} tidak sesuai outline.`, "INVALID_GEMINI_OUTPUT");
    }
  }
  return lessons;
}


export type HardQuizOutput = {
  questions: GeminiQuizQuestion[];
};

export const hardQuizResponseSchema = {
  type: "OBJECT",
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correct_index: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "options", "correct_index", "explanation"],
      },
    },
  },
  required: ["questions"],
} as const;

export function validateHardQuizBatch(value: unknown): HardQuizOutput {
  if (!isRecord(value) || !Array.isArray(value.questions) || value.questions.length !== 3) {
    throw new HttpError(502, "Quiz Sulit harus berisi tepat 3 soal.", "INVALID_GEMINI_OUTPUT");
  }
  const questions = value.questions.map((item) => {
    if (!isRecord(item) || !Array.isArray(item.options) || item.options.length !== 4 ||
        item.options.some((option) => typeof option !== "string" || !option.trim())) {
      throw new HttpError(502, "Setiap soal Quiz Sulit harus memiliki 4 opsi valid.", "INVALID_GEMINI_OUTPUT");
    }
    if (!Number.isInteger(item.correct_index) || Number(item.correct_index) < 0 || Number(item.correct_index) > 3) {
      throw new HttpError(502, "Kunci jawaban Quiz Sulit tidak valid.", "INVALID_GEMINI_OUTPUT");
    }
    return {
      question: requireString(item.question, "hard_quiz.question", 2_000),
      options: item.options as string[],
      correct_index: Number(item.correct_index),
      explanation: requireString(item.explanation, "hard_quiz.explanation", 4_000),
    };
  });
  if (new Set(questions.map((item) => item.question.trim().toLocaleLowerCase("id"))).size !== 3) {
    throw new HttpError(502, "Soal Quiz Sulit harus berbeda satu sama lain.", "INVALID_GEMINI_OUTPUT");
  }
  return { questions };
}
