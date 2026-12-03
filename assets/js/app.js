/* app.js - Controlador principal del buscador unificado y sincronización entre módulos */

function normalizeLexicalEntry(entry) {
  if (!entry || entry.pos !== "Verb") return entry;
  if (entry.stems || entry.customConj || (entry.baseEntry && entry.separablePrefix)) {
    return entry;
  }
  const fallback = analyzeDynamicVerb(entry.lemma);
  return {
    ...fallback,
    ...entry,
    stammformen:
      entry.stammformen && entry.stammformen.praeteritum !== "—"
        ? entry.stammformen
        : fallback.stammformen,
    stems: fallback.stems
  };
}

function resolveWordQuery(rawQuery) {
  if (!rawQuery) return null;
  const cleaned = rawQuery
    .trim()
    .replace(/^(der|die|das|sich)\s+/i, "")
    .trim();
  if (!cleaned) return null;

  // 1. Coincidencia exacta en GERMAN_LEXICON
  const exact = GERMAN_LEXICON.find((e) => e.lemma.toLowerCase() === cleaned.toLowerCase());
  if (exact) return normalizeLexicalEntry(exact);

  // 2. Coincidencia parcial en GERMAN_LEXICON
  const partial = GERMAN_LEXICON.find((e) => e.lemma.toLowerCase().startsWith(cleaned.toLowerCase()));
  if (partial) return normalizeLexicalEntry(partial);

  // 3. Si parece un verbo en infinitivo (-en, -eln, -ern), conjugarlo dinámicamente
  if (/^[a-zäöüß]+(en|eln|ern)$/i.test(cleaned) && cleaned[0] === cleaned[0].toLowerCase()) {
    return analyzeDynamicVerb(cleaned);
  }

  return null;
}

function selectWordInPortal(rawWord, scrollToId = null) {
  const input = document.getElementById("unified-word-input");
  const entry = resolveWordQuery(rawWord);

  if (input) {
    input.value = entry ? `${entry.article ? entry.article + " " : ""}${entry.lemma}` : rawWord;
  }

  const summaryBox = document.getElementById("unified-word-summary");
  const flexionContainer = document.getElementById("flexion-module-body");
  const wortfeldContainer = document.getElementById("wortfeld-module-body");

  if (!entry) {
    if (summaryBox) {
      summaryBox.innerHTML = `<p style="color:var(--warning);font-size:0.9rem;margin-top:0.65rem;">No se encontró «${rawWord}» en el lexicón. Prueba con un verbo en infinitivo (ej. <em>sehen, gehen, einkaufen</em>), un sustantivo (ej. <em>Kunde, Freiheit, Mädchen</em>) o un adjetivo (ej. <em>erfolgreich, gut</em>).</p>`;
    }
    return;
  }

  if (summaryBox) {
    const genderBadge = entry.article ? `<span class="g-${entry.article}">${entry.article}</span>` : "";
    const extraInfo = entry.pos === "Nomen"
      ? `Plural: <strong>${entry.plural}</strong> · Genitiv: <strong>${entry.genitive}</strong>`
      : entry.pos === "Verb"
        ? `Stammformen: <strong>${entry.stammformen.infinitiv} – ${entry.stammformen.praeteritum} – ${entry.stammformen.partizip2}</strong> (${entry.aux})`
        : `Comparación: <strong>${entry.lemma} – ${entry.komparativ} – ${entry.superlativPred}</strong>`;

    summaryBox.innerHTML = `
      <div class="jump-bar">
        <div style="flex:1 1 260px;">
          ${genderBadge}
          <strong style="font-size:1.1rem;margin-left:0.3rem;">${entry.lemma}</strong>
          <span style="color:var(--text-secondary);font-size:0.9rem;"> (${entry.meaning})</span>
          <div style="font-size:0.83rem;color:var(--text-muted);margin-top:0.2rem;">${extraInfo}</div>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          ${entry.pos === "Nomen" ? `<a href="#entrenador-genero" class="jump-link">Artículo / Género</a>` : ""}
          <a href="#tablas-flexion" class="jump-link">Flexión completa</a>
          <a href="#explorador-wortfeld" class="jump-link">Wortfeld / Wortfamilie</a>
        </div>
      </div>
    `;
  }

  renderFlexionModule(flexionContainer, entry);
  renderWortfeldModule(wortfeldContainer, entry, (nextWord) => {
    selectWordInPortal(nextWord, "tablas-flexion");
  });

  // Si es sustantivo, sincronizar también el buscador del entrenador de género
  if (entry.pos === "Nomen") {
    const gInput = document.getElementById("gender-lookup-input");
    if (gInput) {
      gInput.value = entry.lemma;
      gInput.dispatchEvent(new Event("input"));
    }
  }

  if (scrollToId) {
    const targetEl = document.getElementById(scrollToId);
    if (targetEl) targetEl.scrollIntoView({ behavior: "smooth" });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof LexiconStore !== "undefined") {
    await LexiconStore.loadAll();
  }
  const input = document.getElementById("unified-word-input");
  const searchBtn = document.getElementById("unified-word-btn");
  const autoList = document.getElementById("unified-autocomplete");

  if (!input) return;
  input.value = "";

  const renderSuggestions = (q) => {
    const clean = q.trim().replace(/^(der|die|das|sich)\s+/i, "").toLowerCase();
    if (!clean) {
      autoList.classList.remove("open");
      autoList.innerHTML = "";
      return;
    }
    const matches = GERMAN_LEXICON.filter(
      (e) =>
        e.lemma.toLowerCase().includes(clean) ||
        e.meaning.toLowerCase().includes(clean)
    ).slice(0, 10);

    if (!matches.length) {
      autoList.classList.remove("open");
      return;
    }

    autoList.innerHTML = matches
      .map((m) => {
        const badge = m.article
          ? `<span class="g-${m.article}">${m.article}</span>`
          : `<span class="topic-tag">${m.pos}</span>`;
        return `
          <button type="button" class="autocomplete-item" data-pick-lemma="${m.lemma}">
            <span>${badge} <strong style="margin-left:0.35rem;">${m.lemma}</strong> <span style="color:var(--text-secondary);">— ${m.meaning}</span></span>
            <span style="font-size:0.78rem;color:var(--text-muted);">${m.level}</span>
          </button>
        `;
      })
      .join("");
    autoList.classList.add("open");

    autoList.querySelectorAll("[data-pick-lemma]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lemma = btn.getAttribute("data-pick-lemma");
        autoList.classList.remove("open");
        selectWordInPortal(lemma);
      });
    });
  };

  input.addEventListener("input", () => renderSuggestions(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      autoList.classList.remove("open");
      selectWordInPortal(input.value);
    }
  });

  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      autoList.classList.remove("open");
      selectWordInPortal(input.value);
    });
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".unified-input-wrap")) {
      autoList.classList.remove("open");
    }
  });

  document.querySelectorAll("[data-quick-word]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectWordInPortal(btn.getAttribute("data-quick-word"));
    });
  });

  const randomBtn = document.getElementById("random-lexicon-btn");
  const heroCountEl = document.getElementById("hero-lexicon-count");
  if (heroCountEl && GERMAN_LEXICON.length > 0) {
    heroCountEl.textContent = GERMAN_LEXICON.length.toLocaleString("es-CO");
  }
  if (randomBtn && GERMAN_LEXICON.length > 0) {
    randomBtn.textContent = `Palabra aleatoria (${GERMAN_LEXICON.length.toLocaleString("es-CO")} entradas)`;
    randomBtn.addEventListener("click", () => {
      const pool = GERMAN_LEXICON.filter((e) => e.lemma && e.lemma.length >= 4);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) selectWordInPortal(pick.lemma);
    });
  }

  // Inicializar entrenador de género
  initGenderTrainer(document.getElementById("gender-trainer-body"), (nounLemma) => {
    selectWordInPortal(nounLemma, "tablas-flexion");
  });

  // Iniciar con el buscador vacío y listo para consultar
  renderFlexionModule(document.getElementById("flexion-module-body"), null);
  renderWortfeldModule(document.getElementById("wortfeld-module-body"), null, (nextWord) => {
    selectWordInPortal(nextWord, "tablas-flexion");
  });
});
