/* ==========================================================================
   ASTvibe Study AI — Server API Client
   Gemini keys and answer grading remain on the server.
   ========================================================================== */
window.AST_GEMINI = (function () {
  async function callApi(path, body) {
    if (!window.AST_AUTH?.request) {
      await window.AST_AUTH_READY;
    }
    if (!window.AST_AUTH?.request) {
      throw new Error('Sesi masuk belum siap. Silakan masuk kembali.');
    }
    return window.AST_AUTH.request(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async function generateInitialMission({ title, description, goals, groupId }) {
    const response = await callApi('/api/generate-mission', {
      title,
      description,
      goals: goals || '',
      group_id: groupId || null,
    });
    return response;
  }

  async function generateNextLessons({ mission, startIndex }) {
    if (!mission?.id) throw new Error('Mission tidak memiliki ID database yang valid.');
    return callApi('/api/generate-lessons', {
      mission_id: mission.id,
      start_index: startIndex,
    });
  }

  async function submitLessonQuiz({ missionId, lessonId, answers }) {
    const response = await callApi('/api/submit-quiz', {
      mission_id: missionId,
      lesson_id: lessonId,
      answers,
    });
    return response.result;
  }

  return {
    generateInitialMission,
    generateNextLessons,
    submitLessonQuiz,
    hasApiKey: () => true,
  };
})();
