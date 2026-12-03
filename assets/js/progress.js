/* progress.js - Persistencia de dominio por tema en localStorage */
const PROGRESS_KEY = 'daf-portal-progress-v2';

function getProgressMap() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveTopicScore(topicId, score, total) {
  const map = getProgressMap();
  const prev = map[topicId];
  if (!prev || score >= prev.score) {
    map[topicId] = { score, total, updatedAt: new Date().toISOString() };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  }
  refreshProgressUI();
}

function refreshProgressUI() {
  const map = getProgressMap();

  // Badges en TOC lateral
  document.querySelectorAll('[data-toc-topic]').forEach((badge) => {
    const id = badge.getAttribute('data-toc-topic');
    if (map[id]) {
      badge.textContent = `${map[id].score}/${map[id].total}`;
      if (map[id].score >= 8) badge.classList.add('done');
    }
  });

  // Barras globales en index.html
  document.querySelectorAll('[data-level-topics]').forEach((card) => {
    const ids = card.getAttribute('data-level-topics').split(',').filter(Boolean);
    const completed = ids.filter((id) => map[id] && map[id].score >= 8).length;
    const pct = ids.length ? Math.round((completed / ids.length) * 100) : 0;
    const fill = card.querySelector('.progress-bar-fill');
    const label = card.querySelector('.progress-label');
    if (fill) fill.style.width = `${pct}%`;
    if (label) label.textContent = `${completed}/${ids.length} temas dominados (${pct}%)`;
  });

  const globalFill = document.getElementById('global-progress-fill');
  const globalLabel = document.getElementById('global-progress-label');
  if (globalFill && globalLabel) {
    const totalTopics = 92;
    const mastered = Object.values(map).filter((v) => v.score >= 8).length;
    const pct = Math.round((mastered / totalTopics) * 100);
    globalFill.style.width = `${pct}%`;
    globalLabel.textContent = `${mastered} de ${totalTopics} temas dominados (${pct}%)`;
  }
}

document.addEventListener('DOMContentLoaded', refreshProgressUI);
