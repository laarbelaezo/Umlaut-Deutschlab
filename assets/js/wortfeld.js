/* wortfeld.js - Motor universal de Wortfeld y Wortbildung / Wortfamilie para todo el lexicón */

const LEXICON_BY_LOWER = new Map();
let LEXICON_INDEX_READY = false;

function ensureLexiconIndex() {
  if (LEXICON_INDEX_READY && LEXICON_BY_LOWER.size === GERMAN_LEXICON.length) return;
  LEXICON_BY_LOWER.clear();
  for (const item of GERMAN_LEXICON) {
    if (item && item.lemma) {
      const k = item.lemma.trim().toLowerCase();
      if (!LEXICON_BY_LOWER.has(k)) {
        LEXICON_BY_LOWER.set(k, item);
      }
    }
  }
  LEXICON_INDEX_READY = true;
}

function findRelatedLexicalEntry(queryWord) {
  ensureLexiconIndex();
  const clean = queryWord
    .trim()
    .replace(/^(der|die|das|sich)\s+/i, "")
    .toLowerCase();
  return LEXICON_BY_LOWER.get(clean) || null;
}

function escapeHtmlWf(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Construye dinámicamente un Wortfeld (campo semántico) cuando el lema no tiene grupo explícito en JSON
 */
function buildDynamicWortfeld(entry) {
  ensureLexiconIndex();
  const lemma = entry.lemma.trim();
  const lower = lemma.toLowerCase();
  const meaningRaw = String(entry.meaning || "").toLowerCase();

  const stopWords = new Set([
    "para", "como", "algo", "alguien", "hacer", "estar", "tener", "sobre",
    "entre", "desde", "hasta", "verbo", "sustantivo", "adjetivo", "banco",
    "léxico", "ampliado", "regular", "conjugado", "automáticamente"
  ]);

  const tokens = meaningRaw
    .replace(/\(.*?\)/g, " ")
    .split(/[,;/\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 4 && !stopWords.has(t));

  const items = [
    {
      word: entry.article ? `${entry.article} ${lemma}` : lemma,
      pos: entry.pos,
      register: "Lema consultado",
      nuance: entry.meaning || "Término base de consulta.",
      example: entry.example || "",
      translation: ""
    }
  ];

  const seen = new Set([lower]);

  // 1. Buscar en WORTFELDER_BANK si alguna acepción en español coincide con el título o matiz
  if (tokens.length > 0 && Array.isArray(WORTFELDER_BANK)) {
    for (const wf of WORTFELDER_BANK) {
      const hay = `${wf.title || ""} ${wf.description || ""}`.toLowerCase();
      if (tokens.some((tok) => hay.includes(tok))) {
        for (const it of wf.items || []) {
          const cleanIt = String(it.word || "").replace(/^(der|die|das|sich)\s+/i, "").toLowerCase();
          if (cleanIt && !seen.has(cleanIt)) {
            seen.add(cleanIt);
            items.push(it);
            if (items.length >= 10) break;
          }
        }
      }
      if (items.length >= 10) break;
    }
  }

  // 2. Completar con palabras de GERMAN_LEXICON de la misma categoría gramatical y significado afín
  if (items.length < 8 && tokens.length > 0) {
    for (const cand of GERMAN_LEXICON) {
      if (cand.pos !== entry.pos) continue;
      const cLower = cand.lemma.trim().toLowerCase();
      if (seen.has(cLower)) continue;
      const cMeaning = String(cand.meaning || "").toLowerCase();
      if (tokens.some((tok) => cMeaning.includes(tok))) {
        seen.add(cLower);
        items.push({
          word: cand.article ? `${cand.article} ${cand.lemma}` : cand.lemma,
          pos: cand.pos,
          register: `Nivel ${cand.level || "Estándar"}`,
          nuance: cand.meaning || "Término semánticamente afín",
          example: cand.example || "",
          translation: ""
        });
        if (items.length >= 10) break;
      }
    }
  }

  return {
    id: `dyn_wf_${lower}`,
    headword: lemma,
    pos: entry.pos,
    title: `Wortfeld «${lemma}» (Afinidad semántica)`,
    type: "offenes Wortfeld",
    posLabel: entry.pos,
    description:
      items.length > 1
        ? `Términos de la misma categoría gramatical (${entry.pos}) con rasgos semánticos compartidos en torno a «${entry.meaning}».`
        : `Unidad léxica de categoría ${entry.pos} («${entry.meaning}»).`,
    items
  };
}

/**
 * Busca en todo GERMAN_LEXICON derivados y compuestos de un lema cuando no hay entrada explícita en wortfamilien.json
 */
function buildDynamicWortfamilie(entry) {
  ensureLexiconIndex();
  const lemma = entry.lemma.trim();
  const lower = lemma.toLowerCase();

  let stem = lower;
  if (entry.pos === "Verb" && lower.endsWith("en") && lower.length > 4) {
    stem = lower.slice(0, -2);
  } else if (entry.pos === "Verb" && (lower.endsWith("eln") || lower.endsWith("ern")) && lower.length > 4) {
    stem = lower.slice(0, -1);
  } else if (lower.endsWith("e") && lower.length > 4) {
    stem = lower.slice(0, -1);
  }

  const related = [];
  const seen = new Set([lower]);

  if (stem.length >= 3) {
    for (const cand of GERMAN_LEXICON) {
      const cLemma = cand.lemma.trim();
      const cLower = cLemma.toLowerCase();
      if (seen.has(cLower)) continue;

      const isPrefixOrSuffixMatch =
        cLower.startsWith(lower) ||
        cLower.endsWith(lower) ||
        (stem.length >= 4 && (cLower.startsWith(stem) || cLower.endsWith(stem)));

      if (isPrefixOrSuffixMatch && cLemma.length <= lemma.length + 16) {
        seen.add(cLower);
        let formation = `Relacionado con ${lemma}`;
        if (cLower.endsWith(lower) && cLower.length > lower.length) {
          const leftPart = cLemma.slice(0, cLemma.length - lemma.length);
          formation = `Komposition: ${leftPart}- + ${lemma}`;
        } else if (cLower.startsWith(lower) && cLower.length > lower.length) {
          const rightPart = cLemma.slice(lemma.length);
          formation = `Derivation / Komposition: ${lemma} + -${rightPart}`;
        } else if (cLower.startsWith(stem)) {
          formation = `Wortstamm ${stem}- (${cand.pos})`;
        }

        related.push({
          word: cLemma,
          pos: cand.pos,
          formation,
          meaning: cand.meaning || "",
          example: cand.example || ""
        });

        if (related.length >= 14) break;
      }
    }
  }

  const parts = detectMorphologicalComponents(lemma, entry.pos);
  if (parts) {
    for (const p of parts.components) {
      const pClean = p.replace(/^-+|-+$/g, "").toLowerCase();
      if (pClean.length >= 3 && !seen.has(pClean)) {
        const foundBase = LEXICON_BY_LOWER.get(pClean);
        if (foundBase) {
          seen.add(pClean);
          related.unshift({
            word: foundBase.lemma,
            pos: foundBase.pos,
            formation: `Componente base (${parts.process})`,
            meaning: foundBase.meaning || "",
            example: foundBase.example || ""
          });
        }
      }
    }
  }

  return {
    id: `dyn_fam_${lower}`,
    headword: lemma,
    pos: entry.pos,
    root: `${stem}- (Wortstamm)`,
    process: parts ? parts.process : "Basislexem / Wortfamilie",
    description: `Análisis morfológico y red léxica para «${lemma}» a partir del banco del portal.`,
    items: related.slice(0, 14)
  };
}

function detectMorphologicalComponents(headword, pos) {
  ensureLexiconIndex();
  const lower = headword.toLowerCase();

  const suffixes = [
    { suf: "ung", label: "Derivation (Verb → Nomen con -ung)", verbSuffix: "en" },
    { suf: "heit", label: "Derivation (Adjektiv → Nomen con -heit)" },
    { suf: "keit", label: "Derivation (Adjektiv → Nomen con -keit)" },
    { suf: "schaft", label: "Derivation (Nomen/Adj. → Nomen con -schaft)" },
    { suf: "chen", label: "Diminutiv (Derivation con -chen)" },
    { suf: "lein", label: "Diminutiv (Derivation con -lein)" },
    { suf: "in", label: "Movierung (Femininum con -in)" },
    { suf: "lich", label: "Derivation (Adjektiv con -lich)" },
    { suf: "ig", label: "Derivation (Adjektiv con -ig)" },
    { suf: "isch", label: "Derivation (Adjektiv con -isch)" },
    { suf: "bar", label: "Derivation (Verb → Adjektiv con -bar)", verbSuffix: "en" },
    { suf: "los", label: "Derivation (Nomen → Adjektiv con -los)" },
    { suf: "frei", label: "Komposition / Derivation con -frei" },
    { suf: "voll", label: "Derivation (Nomen → Adjektiv con -voll)" },
    { suf: "reich", label: "Komposition / Derivation con -reich" }
  ];

  for (const s of suffixes) {
    if (lower.endsWith(s.suf) && lower.length - s.suf.length >= 3) {
      const baseRaw = headword.slice(0, headword.length - s.suf.length);
      const candBase = s.verbSuffix ? baseRaw.toLowerCase() + s.verbSuffix : baseRaw;
      const inLex = LEXICON_BY_LOWER.get(candBase.toLowerCase()) || LEXICON_BY_LOWER.get(baseRaw.toLowerCase());
      if (inLex) {
        return {
          inputs: [inLex.lemma, `-${s.suf}`],
          components: [inLex.lemma],
          result: headword,
          process: s.label
        };
      }
    }
  }

  const prefixes = [
    "zusammen", "zurück", "entgegen", "weiter", "wieder", "unter", "über",
    "durch", "gegen", "heraus", "herein", "hinauf", "hinaus", "nach",
    "vor", "aus", "ein", "auf", "bei", "mit", "weg", "los", "um", "ab",
    "an", "zu", "be", "emp", "ent", "er", "ge", "miss", "ver", "zer", "un"
  ];

  for (const p of prefixes) {
    if (lower.startsWith(p) && lower.length - p.length >= 3) {
      const rest = headword.slice(p.length);
      const restCap = rest.charAt(0).toUpperCase() + rest.slice(1);
      const baseVerb = LEXICON_BY_LOWER.get(rest.toLowerCase());
      const baseNoun = LEXICON_BY_LOWER.get(restCap.toLowerCase());
      const matched = pos === "Verb" ? baseVerb : (baseNoun || baseVerb);

      if (matched) {
        return {
          inputs: [`${p}-`, matched.lemma],
          components: [matched.lemma],
          result: headword,
          process: pos === "Verb" ? "Präfigierung (Verb)" : "Präfigierung / Derivation"
        };
      }
    }
  }

  if (lower.length >= 7) {
    for (let split = 3; split <= lower.length - 3; split++) {
      const left = lower.slice(0, split);
      const right = lower.slice(split);

      const leftEntry = LEXICON_BY_LOWER.get(left);
      const rightEntry = LEXICON_BY_LOWER.get(right);
      if (leftEntry && rightEntry) {
        return {
          inputs: [leftEntry.lemma, rightEntry.lemma],
          components: [leftEntry.lemma, rightEntry.lemma],
          result: headword,
          process: "Komposition (Determinativkompositum)"
        };
      }

      if ((left.endsWith("s") || left.endsWith("n")) && left.length >= 4) {
        const leftTrim = left.slice(0, -1);
        const leftTrimEntry = LEXICON_BY_LOWER.get(leftTrim);
        if (leftTrimEntry && rightEntry) {
          return {
            inputs: [leftTrimEntry.lemma, rightEntry.lemma],
            components: [leftTrimEntry.lemma, rightEntry.lemma],
            result: headword,
            process: `Komposition (con Fugenelement -${left.slice(-1)}-)`
          };
        }
      }
    }
  }

  return null;
}

function buildWortbildungSteps(headword, fam, entry) {
  if (Array.isArray(fam.analysis) && fam.analysis.length) {
    return fam.analysis;
  }

  const detected = detectMorphologicalComponents(headword, entry ? entry.pos : fam.pos);
  if (detected) {
    return [detected];
  }

  const cleanRoot = (fam.root || headword)
    .replace(/\(.*?\)/g, "")
    .replace(/^-+|-+$/g, "")
    .trim();

  const lower = headword.toLowerCase();
  if (cleanRoot && cleanRoot.toLowerCase() !== lower && cleanRoot.length >= 3) {
    return [
      {
        inputs: [cleanRoot],
        result: headword,
        process: fam.process || "Derivation / Wortbildung"
      }
    ];
  }

  return [
    {
      inputs: [headword],
      result: `${cleanRoot || lower}- (Wortstamm)`,
      process: "Basislexem / Ausgangsform"
    }
  ];
}

function groupAbleitungenTree(items) {
  const list = (items || []).slice(0, 14);
  const usedChildIdx = new Set();
  const nodes = [];

  for (let i = 0; i < list.length; i++) {
    if (usedChildIdx.has(i)) continue;
    const current = list[i];
    const w = (current.word || "").trim();
    const children = [];

    for (let j = 0; j < list.length; j++) {
      if (i === j || usedChildIdx.has(j)) continue;
      const cand = (list[j].word || "").trim();
      const baseNoVowel = w.replace(/e$/i, "");
      if (
        cand.length > w.length &&
        (cand.toLowerCase().startsWith(w.toLowerCase()) ||
          (baseNoVowel.length >= 4 &&
            cand.toLowerCase().startsWith(baseNoVowel.toLowerCase()))) &&
        /(in|innen|ung|heit|keit|schaft|lich|ig|isch)$/i.test(cand)
      ) {
        children.push(list[j]);
        usedChildIdx.add(j);
      }
    }

    nodes.push({ item: current, children });
  }

  return nodes;
}

function renderCanoonetDiagram(headword, fam, entry) {
  const steps = buildWortbildungSteps(headword, fam, entry);
  const treeNodes = groupAbleitungenTree(fam.items || []);

  const analysisSvgBlocks = steps
    .map((step) => {
      const inputs = step.inputs || [headword];
      const hasMulti = inputs.length >= 2;
      const hasInter = Boolean(step.intermediate);
      const svgW = hasInter ? 680 : 540;
      const svgH = hasMulti ? 104 : 68;
      const midY = svgH / 2;

      const xIn = 115;
      const xArrow1Start = 135;
      const xArrow1End = 210;
      const xMid = 265;
      const xArrow2Start = 320;
      const xArrow2End = 400;
      const xRes = hasInter ? 540 : 350;

      const renderLeftText = (txt, x, y) => {
        const cleanTxt = txt.replace(/^-+|-+$/g, "");
        const clickable = LEXICON_BY_LOWER.has(cleanTxt.toLowerCase());
        return `<text x="${x}" y="${y}" text-anchor="end" class="wb-svg-link ${clickable ? "wb-clickable" : ""}" ${clickable ? `data-jump-word="${escapeHtmlWf(cleanTxt)}"` : ""}>${escapeHtmlWf(txt)}</text>`;
      };

      let leftNodesSvg = "";
      if (hasMulti) {
        const y1 = 24;
        const y2 = 80;
        leftNodesSvg = `
          ${renderLeftText(inputs[0], xIn, y1)}
          <line x1="${xArrow1Start}" y1="${y1 - 4}" x2="${xArrow1End}" y2="${midY - 6}" class="wb-svg-line" marker-end="url(#wb-arrowhead)" />
          ${renderLeftText(inputs[1], xIn, y2)}
          <line x1="${xArrow1Start}" y1="${y2 - 4}" x2="${xArrow1End}" y2="${midY + 6}" class="wb-svg-line" marker-end="url(#wb-arrowhead)" />
        `;
      } else {
        leftNodesSvg = `
          ${renderLeftText(inputs[0], xIn, midY + 4)}
          <line x1="${xArrow1Start}" y1="${midY}" x2="${xArrow1End}" y2="${midY}" class="wb-svg-line" marker-end="url(#wb-arrowhead)" />
        `;
      }

      let midAndRightSvg = "";
      if (hasInter) {
        midAndRightSvg = `
          <text x="${xMid}" y="${midY + 4}" text-anchor="middle" class="wb-svg-link wb-clickable" data-jump-word="${escapeHtmlWf(step.intermediate)}">${escapeHtmlWf(step.intermediate)}</text>
          <line x1="${xArrow2Start}" y1="${midY}" x2="${xArrow2End}" y2="${midY}" class="wb-svg-line" marker-end="url(#wb-arrowhead)" />
          <text x="${xRes}" y="${midY - 4}" text-anchor="middle" class="wb-svg-res">${escapeHtmlWf(step.result)}</text>
          <text x="${xRes}" y="${midY + 15}" text-anchor="middle" class="wb-svg-proc">${escapeHtmlWf(step.process)}</text>
        `;
      } else {
        midAndRightSvg = `
          <text x="${xRes}" y="${midY - 4}" text-anchor="middle" class="wb-svg-res">${escapeHtmlWf(step.result)}</text>
          <text x="${xRes}" y="${midY + 15}" text-anchor="middle" class="wb-svg-proc">${escapeHtmlWf(step.process)}</text>
        `;
      }

      return `
        <svg viewBox="0 0 ${svgW} ${svgH}" class="wb-svg-canvas" role="img" aria-label="Análisis de formación de ${escapeHtmlWf(headword)}">
          <defs>
            <marker id="wb-arrowhead" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
              <polygon points="0 0, 9 3.5, 0 7" class="wb-svg-arrow-fill" />
            </marker>
          </defs>
          ${leftNodesSvg}
          ${midAndRightSvg}
        </svg>
      `;
    })
    .join("");

  let ableitungenHtml = "";
  if (treeNodes.length > 0) {
    const rowStep = 42;
    const topPad = 28;
    const count = treeNodes.length;
    const treeH = topPad * 2 + (count - 1) * rowStep;
    const treeW = 720;
    const rootX = 115;
    const rootY = treeH / 2;
    const startCurveX = 130;
    const targetX = 250;

    const branchesSvg = treeNodes
      .map((node, idx) => {
        const y = topPad + idx * rowStep;
        const w = node.item.word;
        const formationTip = [node.item.pos, node.item.formation, node.item.meaning]
          .filter(Boolean)
          .join(" · ");

        const cp1x = startCurveX + 26;
        const cp1y = rootY + (y - rootY) * 0.65;
        const cp2x = targetX - 48;
        const cp2y = y;

        let childBranch = "";
        if (node.children.length > 0) {
          const subWord = node.children[0].word;
          const subTip = [
            node.children[0].pos,
            node.children[0].formation,
            node.children[0].meaning
          ]
            .filter(Boolean)
            .join(" · ");
          const wordEstWidth = Math.min(165, Math.max(75, w.length * 8.5));
          const subArrowStart = targetX + wordEstWidth + 14;
          const subArrowEnd = subArrowStart + 72;
          const subTextX = subArrowEnd + 12;

          childBranch = `
            <line x1="${subArrowStart}" y1="${y - 4}" x2="${subArrowEnd}" y2="${y - 4}" class="wb-svg-line" marker-end="url(#wb-tree-arrow)" />
            <g class="wb-clickable" data-jump-word="${escapeHtmlWf(subWord)}">
              <title>${escapeHtmlWf(subTip || subWord)}</title>
              <text x="${subTextX}" y="${y}" class="wb-svg-link">${escapeHtmlWf(subWord)}</text>
            </g>
          `;
        }

        return `
          <path d="M ${startCurveX} ${rootY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${targetX - 10} ${y - 4}" fill="none" class="wb-svg-line" marker-end="url(#wb-tree-arrow)" />
          <g class="wb-clickable" data-jump-word="${escapeHtmlWf(w)}">
            <title>${escapeHtmlWf(formationTip || w)}</title>
            <text x="${targetX}" y="${y}" class="wb-svg-link">${escapeHtmlWf(w)}</text>
          </g>
          ${childBranch}
        `;
      })
      .join("");

    ableitungenHtml = `
      <div class="wb-diagram-scroll">
        <svg viewBox="0 0 ${treeW} ${treeH}" class="wb-svg-canvas" role="img" aria-label="Árbol de derivaciones de ${escapeHtmlWf(headword)}">
          <defs>
            <marker id="wb-tree-arrow" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
              <polygon points="0 0, 9 3.5, 0 7" class="wb-svg-arrow-fill" />
            </marker>
          </defs>
          <text x="${rootX}" y="${rootY + 4}" text-anchor="end" class="wb-svg-root">${escapeHtmlWf(headword)}</text>
          ${branchesSvg}
        </svg>
      </div>
      <p class="wb-diagram-hint">Haz clic sobre cualquier derivado o compuesto para abrir su ficha gramatical y su flexión.</p>
    `;
  } else {
    ableitungenHtml = `
      <p style="font-size:0.88rem;color:var(--text-secondary);">Este lema actúa como unidad léxica independiente sin compuestos adicionales registrados en el subconjunto actual.</p>
    `;
  }

  return `
    <div class="wb-canoonet-sheet">
      <div class="wb-sheet-topbar">
        <div>
          <h3 class="wb-sheet-title">Wortbildung von <em>${escapeHtmlWf(headword)}</em></h3>
          <p class="wb-sheet-sub">${escapeHtmlWf(fam.description || "Análisis morfológico, derivaciones y compuestos")}</p>
        </div>
        <div class="wb-sheet-nav">
          <a href="#tablas-flexion" class="wb-nav-crumb">Flexion</a>
          <span class="wb-nav-sep">|</span>
          <span class="wb-nav-crumb active">Wortbildung</span>
          <span class="wb-nav-sep">|</span>
          <span class="wb-nav-crumb">Morphologie</span>
        </div>
      </div>

      <div class="wb-section-block">
        <h4 class="wb-section-heading">Wortbildungsanalyse</h4>
        <div class="wb-diagram-scroll">
          ${analysisSvgBlocks}
        </div>
      </div>

      <div class="wb-section-block">
        <h4 class="wb-section-heading">Ableitungen &amp; Komposita</h4>
        ${ableitungenHtml}
      </div>
    </div>
  `;
}

function renderWortfeldSectionHtml(wf, currentLemma) {
  ensureLexiconIndex();
  const currentLower = String(currentLemma || "").trim().toLowerCase();
  const items = Array.isArray(wf.items) ? wf.items : [];

  return `
    <div id="seccion-wortfeld-activa" style="margin-bottom:1.5rem;">
      <div class="wf-meta-banner">
        <div>
          <strong style="font-size:1.05rem;">${escapeHtmlWf(wf.title)}</strong>
          <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">${escapeHtmlWf(wf.description)}</p>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <span class="topic-tag">${escapeHtmlWf(wf.type || "offenes Wortfeld")}</span>
          <span class="register-badge">${escapeHtmlWf(wf.posLabel || wf.pos || "")}</span>
          <span class="topic-tag">${items.length} términos</span>
        </div>
      </div>
      <div class="wf-grid">
        ${items.map((it) => {
          const cleanIt = String(it.word || "").replace(/^(der|die|das|sich)\s+/i, "").trim();
          const isCurrent = cleanIt.toLowerCase() === currentLower;
          const lexMatch = LEXICON_BY_LOWER.get(cleanIt.toLowerCase());
          const nuanceText = it.nuance || (lexMatch ? lexMatch.meaning : "Término del campo semántico");
          return `
            <div class="wf-item-card" style="${isCurrent ? "border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);" : ""}">
              <div>
                <div class="wf-item-top">
                  <button type="button" class="wf-word-link" data-jump-word="${escapeHtmlWf(cleanIt)}">${escapeHtmlWf(it.word)}</button>
                  <span class="register-badge">${escapeHtmlWf(it.register || "Estándar")}</span>
                </div>
                <p style="font-size:0.88rem;margin:0.45rem 0;color:var(--text-primary);"><strong>Matiz / Significado:</strong> ${escapeHtmlWf(nuanceText)}</p>
              </div>
              ${it.example ? `
              <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:6px;padding:0.55rem 0.7rem;font-size:0.85rem;">
                <div><em>«${escapeHtmlWf(it.example)}»</em></div>
                ${it.translation ? `<div style="color:var(--text-muted);margin-top:0.2rem;">${escapeHtmlWf(it.translation)}</div>` : ""}
              </div>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function renderWortfeldModule(container, entry, onSelectWordCallback) {
  if (!container) return;

  if (!entry) {
    const featured = GERMAN_LEXICON.filter((e) => (e.wortfeld || e.wortfamilie) && e.lemma.toLowerCase() !== "sagen").slice(0, 24);
    container.innerHTML = `
      <p style="margin-bottom:0.85rem;color:var(--text-secondary);">Busca cualquier palabra de la base de datos para ver su <strong>Wortfeld</strong> (campo semántico) y su <strong>Wortfamilie / Wortbildung</strong> (familia léxica):</p>
      <div class="quick-chips">
        ${featured.map((f) => `<button type="button" class="chip-btn" data-wf-pick="${escapeHtmlWf(f.lemma)}">${f.article ? escapeHtmlWf(f.article) + " " : ""}${escapeHtmlWf(f.lemma)}</button>`).join("")}
      </div>
    `;
    container.querySelectorAll("[data-wf-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (onSelectWordCallback) onSelectWordCallback(btn.getAttribute("data-wf-pick"));
      });
    });
    return;
  }

  const activeWf = entry.wortfeld || buildDynamicWortfeld(entry);
  const activeFam = entry.wortfamilie || buildDynamicWortfamilie(entry);
  let displayFilter = "both"; // "both" | "wortfeld" | "wortfamilie"
  let famViewMode = "diagram"; // "diagram" | "cards"

  const bindJumpHandlers = (scope) => {
    scope.querySelectorAll("[data-jump-word]").forEach((el) => {
      el.addEventListener("click", () => {
        const raw = el.getAttribute("data-jump-word");
        if (onSelectWordCallback && raw) onSelectWordCallback(raw);
      });
    });
  };

  const renderAll = () => {
    const headword = activeFam.headword || entry.lemma;

    const filterBar = `
      <div class="tab-bar" id="wf-mode-tabs">
        <button type="button" class="tab-btn ${displayFilter === "both" ? "active" : ""}" data-wf-filter="both">
          Ver Wortfeld y Wortfamilie (${activeWf.items.length} + ${activeFam.items.length})
        </button>
        <button type="button" class="tab-btn ${displayFilter === "wortfeld" ? "active" : ""}" data-wf-filter="wortfeld">
          Solo Wortfeld (${activeWf.items.length})
        </button>
        <button type="button" class="tab-btn ${displayFilter === "wortfamilie" ? "active" : ""}" data-wf-filter="wortfamilie">
          Solo Wortfamilie (${activeFam.items.length})
        </button>
      </div>
    `;

    const wortfeldBlock =
      displayFilter === "both" || displayFilter === "wortfeld"
        ? renderWortfeldSectionHtml(activeWf, entry.lemma)
        : "";

    let wortfamilieBlock = "";
    if (displayFilter === "both" || displayFilter === "wortfamilie") {
      const toggleBar = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.75rem;flex-wrap:wrap;">
          <strong style="font-size:1rem;">Wortfamilie y Derivación Morfológica</strong>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
            <button type="button" class="chip-btn ${famViewMode === "diagram" ? "active" : ""}" data-fam-view="diagram">Diagrama morfológico (flechas)</button>
            <button type="button" class="chip-btn ${famViewMode === "cards" ? "active" : ""}" data-fam-view="cards">Tarjetas con detalles (${activeFam.items.length})</button>
          </div>
        </div>
      `;

      const famContent =
        famViewMode === "diagram"
          ? renderCanoonetDiagram(headword, activeFam, entry)
          : `
            <div class="wf-meta-banner">
              <div>
                <strong style="font-size:1.05rem;">Wortfamilie · Raíz: <code>${escapeHtmlWf(activeFam.root)}</code></strong>
                <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">${escapeHtmlWf(activeFam.description)}</p>
              </div>
              <span class="topic-tag">Derivación y composición</span>
            </div>
            <div class="wf-grid">
              ${activeFam.items.map((it) => `
                <div class="wf-item-card">
                  <div>
                    <div class="wf-item-top">
                      <button type="button" class="wf-word-link" data-jump-word="${escapeHtmlWf(it.word)}">${escapeHtmlWf(it.word)}</button>
                      <span class="register-badge">${escapeHtmlWf(it.pos)}</span>
                    </div>
                    <p style="font-size:0.82rem;color:var(--accent);font-weight:600;margin-top:0.3rem;">Formación: ${escapeHtmlWf(it.formation)}</p>
                    ${it.meaning ? `<p style="font-size:0.88rem;margin:0.35rem 0;"><strong>Significado:</strong> ${escapeHtmlWf(it.meaning)}</p>` : ""}
                  </div>
                  ${it.example ? `
                  <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:6px;padding:0.55rem 0.7rem;font-size:0.85rem;">
                    <em>«${escapeHtmlWf(it.example)}»</em>
                  </div>` : ""}
                </div>
              `).join("")}
            </div>
          `;

      wortfamilieBlock = `<div id="seccion-wortfamilie-activa">${toggleBar}${famContent}</div>`;
    }

    container.innerHTML = `${filterBar}${wortfeldBlock}${wortfamilieBlock}`;

    container.querySelectorAll("[data-wf-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        displayFilter = btn.getAttribute("data-wf-filter");
        renderAll();
      });
    });

    container.querySelectorAll("[data-fam-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        famViewMode = btn.getAttribute("data-fam-view");
        renderAll();
      });
    });

    bindJumpHandlers(container);
  };

  renderAll();
}
