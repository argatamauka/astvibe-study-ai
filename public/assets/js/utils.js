/* ==========================================================================
   Fungsi Utilitas: ID, Escape HTML, Markdown + Sorotan Istilah, Toast, Statistik
   ========================================================================== */
window.AST_UTILS = (function () {
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineMarkdown(text) {
    let html = escapeHtml(text);
    html = html.replace(/==([^=]+)==/g, '<mark class="term-highlight">$1</mark>');
    html = html.replace(
      /\*\*([^*]+)\*\*/g,
      '<strong class="font-semibold text-ink dark:text-darktext">$1</strong>'
    );
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    return html;
  }

  function renderLessonMarkdown(md) {
    const lines = String(md || '').split('\n');
    let html = '';
    let inList = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        continue;
      }
      if (line.startsWith('### ') || line.startsWith('## ')) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        const headingText = line.replace(/^#{2,3}\s+/, '');
        html += `<h3>${formatInlineMarkdown(headingText)}</h3>`;
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        html += `<li>${formatInlineMarkdown(line.slice(2))}</li>`;
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        html += `<p>${formatInlineMarkdown(line)}</p>`;
      }
    }
    if (inList) html += '</ul>';
    return html;
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const el = document.createElement('div');
    const palette =
      type === 'success'
        ? 'bg-emerald-600 text-white'
        : type === 'error'
        ? 'bg-red-600 text-white'
        : 'bg-ink dark:bg-darkraised text-white';

    el.className = `pointer-events-auto px-4 py-3 rounded-2xl shadow-lg text-sm font-medium ${palette}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 250ms ease';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function getMissionStats(mission) {
    const total = Math.max((mission.outline_titles || []).length, (mission.lessons || []).length, 1);
    const completed = (mission.lessons || []).filter((l) => l.is_completed).length;
    const generated = (mission.lessons || []).length;
    const percent = Math.round((completed / total) * 100);
    return { total, completed, generated, percent };
  }

  function isLessonUnlocked(mission, idx) {
    if (idx === 0) return true;
    const prev = mission.lessons[idx - 1];
    return Boolean(prev && prev.is_completed);
  }

  return {
    uid,
    escapeHtml,
    formatInlineMarkdown,
    renderLessonMarkdown,
    showToast,
    getMissionStats,
    isLessonUnlocked,
  };
})();
