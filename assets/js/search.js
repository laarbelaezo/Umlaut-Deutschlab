/* search.js - Filtro instantáneo del currículo de 92 temas en index.html */
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('curriculum-search');
  const resultsBox = document.getElementById('search-results');
  if (!input || !resultsBox || typeof CURRICULUM_INDEX === 'undefined') return;

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      resultsBox.innerHTML = '';
      return;
    }
    const matches = CURRICULUM_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.level.toLowerCase().includes(q)
    );
    if (!matches.length) {
      resultsBox.innerHTML = '<p style="margin-top:0.8rem;color:var(--text-muted);">No se encontraron temas con ese término.</p>';
      return;
    }
    resultsBox.innerHTML = matches
      .slice(0, 18)
      .map(
        (m) => `
        <a href="${m.url}" style="display:flex;justify-content:space-between;align-items:center;padding:0.65rem 0.9rem;margin-top:0.45rem;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;text-decoration:none;color:var(--text-primary);">
          <span><strong>[${m.level}]</strong> ${m.title}</span>
          <span style="color:var(--accent);font-weight:600;font-size:0.85rem;">Ir al tema →</span>
        </a>`
      )
      .join('');
  });
});
