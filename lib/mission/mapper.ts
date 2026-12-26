type RecordValue = Record<string, unknown>;

function asRecord(value: unknown): RecordValue {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as RecordValue
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function mapAttemptAnswers(value: unknown): Record<string, number> | null {
  if (!Array.isArray(value)) return null;
  return Object.fromEntries(
    value.map((answer, index) => [String(index), Number(answer)]),
  );
}

export function mapMissionBundle(bundleValue: unknown) {
  const bundle = asRecord(bundleValue);
  const mission = asRecord(bundle.mission);
  const lessons = asArray(bundle.lessons);

  return {
    id: String(mission.id || ""),
    is_demo: false,
    title: String(mission.title || ""),
    description: String(mission.description || ""),
    goals: String(mission.goal || ""),
    group_id: typeof mission.group_id === "string" ? mission.group_id : "",
    status: String(mission.status || "active"),
    outline_titles: asArray(mission.outline_titles).map(String),
    created_at: String(mission.created_at || new Date().toISOString()),
    updated_at: String(mission.updated_at || new Date().toISOString()),
    lessons: lessons.map((lessonValue) => {
      const lesson = asRecord(lessonValue);
      const attempt = asRecord(lesson.last_attempt);
      const hasAttempt = Boolean(attempt.attempted_at);

      return {
        id: String(lesson.id || ""),
        order_index: Math.max(0, Number(lesson.order_index || 1) - 1),
        title: String(lesson.title || ""),
        read_time: String(lesson.read_time || ""),
        key_terms: asArray(lesson.key_terms),
        content_markdown: String(lesson.content_markdown || ""),
        practical_example: asRecord(lesson.practical_example),
        quiz: asArray(lesson.quizzes).map((questionValue) => {
          const question = asRecord(questionValue);
          return {
            question: String(question.question || ""),
            options: asArray(question.options).map(String),
            ...(Number.isInteger(question.correct_index)
              ? { correct_index: Number(question.correct_index) }
              : {}),
            ...(typeof question.explanation === "string"
              ? { explanation: question.explanation }
              : {}),
          };
        }),
        status: String(lesson.status || "locked"),
        is_locked: lesson.status === "locked",
        is_completed: lesson.status === "completed",
        last_score: hasAttempt && Number.isFinite(Number(attempt.correct_answers))
          ? Number(attempt.correct_answers)
          : null,
        last_answers: hasAttempt ? mapAttemptAnswers(attempt.answers) : null,
        quiz_submitted: hasAttempt,
        last_attempt_passed: hasAttempt ? Boolean(attempt.passed) : null,
      };
    }),
  };
}

export function mapMissionBundles(value: unknown) {
  return asArray(value).map(mapMissionBundle);
}
