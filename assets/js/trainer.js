/* trainer.js - Entrenador interactivo de género gramatical (der, die, das) */

const TrainerState = {
  nouns: [],
  currentIndex: 0,
  answered: false,
  correct: 0,
  total: 0,
  streak: 0,
  levelFilter: "ALL"
};

function initGenderTrainer(container, onInspectNounCallback) {
  if (!container) return;
  TrainerState.nouns = GERMAN_LEXICON.filter((item) => item.pos === "Nomen");

  container.innerHTML = `
    <div class="legend-bar">
      <span><strong>Código cromático de género:</strong></span>
      <span class="g-der">der (Maskulinum)</span>
      <span class="g-die">die (Femininum)</span>
      <span class="g-das">das (Neutrum)</span>
    </div>

    <div class="trainer-layout">
      <!-- Columna 1: Consulta rápida de género y reglas -->
      <div class="trainer-box">
        <h3 style="font-size:1.1rem;margin-bottom:0.5rem;">Consulta de artículo y pista nemotécnica</h3>
        <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:0.75rem;">Escribe un sustantivo alemán para ver su artículo, plural y la regla morfológica o semántica que lo explica.</p>
        <div style="display:flex;gap:0.5rem;margin-bottom:0.85rem;">
          <input type="search" id="gender-lookup-input" class="unified-search-input" style="padding:0.55rem 0.8rem;font-size:0.92rem;" placeholder="Ej. Freiheit, Mädchen, Montag, Kunde, Museum...">
        </div>
        <div id="gender-lookup-result"></div>

        <details style="margin-top:1rem;background:var(--bg-card);border:1px solid var(--border);border-radius:8px;padding:0.75rem 0.95rem;">
          <summary style="cursor:pointer;font-weight:700;font-size:0.9rem;color:var(--accent);">Ver guía rápida de terminaciones y reglas (der / die / das)</summary>
          <div style="margin-top:0.75rem;display:flex;flex-direction:column;gap:0.65rem;">
            ${GENDER_RULES.map((r) => `
              <div style="border-bottom:1px solid var(--border);padding-bottom:0.55rem;font-size:0.85rem;">
                <div><span class="g-${r.article}">${r.article}</span> <strong>${r.category}</strong></div>
                <p style="margin:0.25rem 0;color:var(--text-primary);">${r.rule}</p>
                <div style="color:var(--text-muted);"><em>Ejemplos:</em> ${r.examples}</div>
              </div>
            `).join("")}
          </div>
        </details>
      </div>

      <!-- Columna 2: Quiz rápido -->
      <div class="trainer-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
          <h3 style="font-size:1.1rem;margin:0;">Quiz rápido: ¿der, die o das?</h3>
          <select id="trainer-level-filter" class="btn-secondary" style="padding:0.35rem 0.65rem;font-size:0.82rem;" aria-label="Filtrar por nivel">
            <option value="ALL">Todos los niveles</option>
            <option value="A1">Nivel A1</option>
            <option value="A2">Nivel A2</option>
            <option value="B1">Nivel B1–B2</option>
          </select>
        </div>

        <div class="stats-pill-row">
          <span class="stat-pill" id="trainer-score-pill">Aciertos: 0 / 0</span>
          <span class="stat-pill" id="trainer-streak-pill">Racha: 0 🔥</span>
        </div>

        <div class="quiz-noun-display">
          <div style="font-size:0.78rem;text-transform:uppercase;color:var(--text-muted);font-weight:700;" id="quiz-noun-level">Nivel A1</div>
          <div class="quiz-noun-word" id="quiz-noun-word">Zeitung</div>
          <div class="quiz-noun-meaning" id="quiz-noun-meaning">periódico</div>
        </div>

        <div class="gender-btn-group">
          <button type="button" class="gender-choice-btn btn-der" data-guess="der">der</button>
          <button type="button" class="gender-choice-btn btn-die" data-guess="die">die</button>
          <button type="button" class="gender-choice-btn btn-das" data-guess="das">das</button>
        </div>

        <div id="quiz-feedback-box" class="quiz-feedback"></div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.85rem;gap:0.5rem;">
          <button type="button" class="btn-secondary" id="quiz-inspect-btn">Ver flexión completa →</button>
          <button type="button" class="btn-primary" id="quiz-next-btn">Siguiente sustantivo →</button>
        </div>
      </div>
    </div>
  `;

  const lookupInput = document.getElementById("gender-lookup-input");
  const lookupResult = document.getElementById("gender-lookup-result");

  const renderNounCard = (nounObj) => {
    if (!nounObj) {
      lookupResult.innerHTML = `<p style="font-size:0.86rem;color:var(--text-muted);">No se encontró ese sustantivo en el catálogo.</p>`;
      return;
    }
    lookupResult.innerHTML = `
      <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:8px;padding:0.85rem 1rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.4rem;">
          <div>
            <span class="g-${nounObj.article}">${nounObj.article}</span>
            <strong style="font-size:1.15rem;margin-left:0.35rem;">${nounObj.lemma}</strong>
            <span style="color:var(--text-secondary);font-size:0.88rem;"> · Plural: <strong>${nounObj.plural}</strong></span>
          </div>
          <span class="topic-tag">${nounObj.level}</span>
        </div>
        <p style="font-size:0.88rem;margin:0.55rem 0 0.4rem;"><strong>Regla / Pista:</strong> ${nounObj.rule}</p>
        <p style="font-size:0.85rem;color:var(--text-secondary);"><em>«${nounObj.example}»</em> — ${nounObj.translation}</p>
      </div>
    `;
  };

  renderNounCard(TrainerState.nouns[0]);

  lookupInput.addEventListener("input", () => {
    const q = lookupInput.value.trim().replace(/^(der|die|das)\s+/i, "").toLowerCase();
    if (!q) {
      renderNounCard(TrainerState.nouns[0]);
      return;
    }
    const found = TrainerState.nouns.find((n) => n.lemma.toLowerCase().includes(q));
    renderNounCard(found);
  });

  const getFilteredPool = () => {
    if (TrainerState.levelFilter === "ALL") return TrainerState.nouns;
    if (TrainerState.levelFilter === "B1") {
      return TrainerState.nouns.filter((n) => n.level === "B1" || n.level === "B2");
    }
    return TrainerState.nouns.filter((n) => n.level === TrainerState.levelFilter);
  };

  const loadNextQuestion = () => {
    const pool = getFilteredPool();
    if (!pool.length) return;
    TrainerState.currentIndex = Math.floor(Math.random() * pool.length);
    TrainerState.currentNoun = pool[TrainerState.currentIndex];
    TrainerState.answered = false;

    const n = TrainerState.currentNoun;
    document.getElementById("quiz-noun-level").textContent = `Nivel ${n.level}`;
    document.getElementById("quiz-noun-word").textContent = n.lemma;
    document.getElementById("quiz-noun-meaning").textContent = `${n.meaning} (Plural: ${n.plural})`;
    const fb = document.getElementById("quiz-feedback-box");
    fb.classList.remove("visible", "ok", "bad");
    fb.innerHTML = "";
  };

  loadNextQuestion();

  document.getElementById("trainer-level-filter").addEventListener("change", (e) => {
    TrainerState.levelFilter = e.target.value;
    loadNextQuestion();
  });

  container.querySelectorAll("[data-guess]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (TrainerState.answered) return;
      TrainerState.answered = true;
      const guess = btn.getAttribute("data-guess");
      const n = TrainerState.currentNoun;
      const isRight = guess === n.article;

      TrainerState.total++;
      if (isRight) {
        TrainerState.correct++;
        TrainerState.streak++;
      } else {
        TrainerState.streak = 0;
      }

      document.getElementById("trainer-score-pill").textContent = `Aciertos: ${TrainerState.correct} / ${TrainerState.total}`;
      document.getElementById("trainer-streak-pill").textContent = `Racha: ${TrainerState.streak} 🔥`;

      const fb = document.getElementById("quiz-feedback-box");
      fb.classList.add("visible", isRight ? "ok" : "bad");
      fb.innerHTML = `
        <div style="font-weight:700;margin-bottom:0.3rem;">
          ${isRight ? "¡Correcto!" : "Incorrecto."} La forma correcta es <span class="g-${n.article}">${n.article} ${n.lemma}</span> (Plural: <strong>${n.plural}</strong>).
        </div>
        <div style="margin-bottom:0.35rem;"><strong>Explicación:</strong> ${n.rule}</div>
        <div><strong>En contexto:</strong> <em>«${n.example}»</em> (${n.translation})</div>
      `;
    });
  });

  document.getElementById("quiz-next-btn").addEventListener("click", loadNextQuestion);

  document.getElementById("quiz-inspect-btn").addEventListener("click", () => {
    if (TrainerState.currentNoun && onInspectNounCallback) {
      onInspectNounCallback(TrainerState.currentNoun.lemma);
    }
  });
}
