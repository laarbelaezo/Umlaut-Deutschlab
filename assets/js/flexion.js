/* flexion.js - Motor y renderizador de flexión completa para Nomen, Verb y Adjektiv */

const PRONOUNS = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"];

const AUX_HABEN = {
  indPres: ["habe", "hast", "hat", "haben", "habt", "haben"],
  indPrat: ["hatte", "hattest", "hatte", "hatten", "hattet", "hatten"],
  konj1Pres: ["habe", "habest", "habe", "haben", "habet", "haben"],
  konj2Prat: ["hätte", "hättest", "hätte", "hätten", "hättet", "hätten"]
};

const AUX_SEIN = {
  indPres: ["bin", "bist", "ist", "sind", "seid", "sind"],
  indPrat: ["war", "warst", "war", "waren", "wart", "waren"],
  konj1Pres: ["sei", "seiest", "sei", "seien", "seiet", "seien"],
  konj2Prat: ["wäre", "wärest", "wäre", "wären", "wäret", "wären"]
};

const AUX_WERDEN = {
  indPres: ["werde", "wirst", "wird", "werden", "werdet", "werden"],
  indPrat: ["wurde", "wurdest", "wurde", "wurden", "wurdet", "wurden"],
  konj1Pres: ["werde", "werdest", "werde", "werden", "werdet", "werden"],
  konj2Prat: ["würde", "würdest", "würde", "würden", "würdet", "würden"]
};

const SEPARABLE_PREFIXES = [
  "zurück", "zusammen", "weiter", "vorbei", "heraus", "herein", "hinaus", "hinein",
  "ab", "an", "auf", "aus", "bei", "ein", "fern", "fest", "fort", "her", "hin",
  "los", "mit", "nach", "teil", "vor", "weg", "zu"
];

const INSEPARABLE_PREFIXES = ["be", "emp", "ent", "er", "ge", "miss", "ver", "zer"];

function analyzeDynamicVerb(rawInf) {
  const inf = rawInf.trim().toLowerCase();
  let prefix = "";
  let base = inf;
  let isSeparable = false;
  let isInseparable = false;

  for (const p of SEPARABLE_PREFIXES) {
    if (inf.startsWith(p) && inf.length > p.length + 3) {
      prefix = p;
      base = inf.slice(p.length);
      isSeparable = true;
      break;
    }
  }
  if (!isSeparable) {
    for (const p of INSEPARABLE_PREFIXES) {
      if (inf.startsWith(p) && inf.length > p.length + 3) {
        isInseparable = true;
        break;
      }
    }
  }

  // Buscar si el verbo base existe en el lexicón
  const baseEntry = GERMAN_LEXICON.find((e) => e.pos === "Verb" && e.lemma.toLowerCase() === base);
  if (baseEntry && isSeparable) {
    const sf = baseEntry.stammformen;
    const p2 = sf.partizip2.startsWith("ge") ? prefix + sf.partizip2 : prefix + sf.partizip2;
    return {
      lemma: inf,
      pos: "Verb",
      level: baseEntry.level,
      meaning: `verbo derivado de «${base}» (${baseEntry.meaning})`,
      aux: baseEntry.aux,
      verbType: `separable (${prefix}- + ${base})`,
      transitive: baseEntry.transitive,
      valency: baseEntry.valency,
      separablePrefix: prefix,
      baseEntry,
      stammformen: {
        infinitiv: inf,
        praeteritum: `${sf.praeteritum} ${prefix}`,
        partizip2: p2
      }
    };
  }

  // Fallback regular (-en / -eln / -ern)
  let stem = inf.endsWith("en") ? inf.slice(0, -2) : inf.endsWith("n") ? inf.slice(0, -1) : inf;
  const needsEpenthesis = /[td]$/.test(stem) || /[bdfghkpt][mn]$/.test(stem);
  const p2 = isInseparable || inf.endsWith("ieren")
    ? `${stem}t`
    : isSeparable
      ? `${prefix}ge${stem.slice(prefix.length)}t`
      : `ge${stem}t`;

  return {
    lemma: inf,
    pos: "Verb",
    level: "—",
    meaning: "verbo regular conjugado automáticamente",
    aux: "haben",
    verbType: isSeparable ? `débil separable (${prefix}-)` : "débil (conjugación regular)",
    transitive: true,
    valency: "etwas (Akk.)",
    separablePrefix: isSeparable ? prefix : "",
    stammformen: {
      infinitiv: inf,
      praeteritum: isSeparable ? `${stem.slice(prefix.length)}te ${prefix}` : `${stem}${needsEpenthesis ? "e" : ""}te`,
      partizip2: p2
    },
    stems: {
      pres: isSeparable ? stem.slice(prefix.length) : stem,
      epenthesis: needsEpenthesis,
      prat: isSeparable ? stem.slice(prefix.length) : stem,
      konj1: isSeparable ? stem.slice(prefix.length) : stem,
      konj2: isSeparable ? `${stem.slice(prefix.length)}t` : `${stem}${needsEpenthesis ? "e" : ""}t`,
      impSg: isSeparable ? stem.slice(prefix.length) : stem
    }
  };
}

function buildActiveSimple(entry) {
  if (entry.baseEntry && entry.separablePrefix) {
    const sub = buildActiveSimple(entry.baseEntry);
    const p = entry.separablePrefix;
    const attach = (arr) => arr.map((f) => `${f} ${p}`);
    return {
      indPres: attach(sub.indPres),
      indPrat: attach(sub.indPrat),
      konj1Pres: attach(sub.konj1Pres),
      konj2Prat: attach(sub.konj2Prat),
      imp: {
        du: `${sub.imp.du} ${p}`,
        ihr: `${sub.imp.ihr} ${p}`,
        Sie: `${sub.imp.Sie.replace(" Sie", "")} Sie ${p}`,
        wir: `${sub.imp.wir.replace(" wir", "")} wir ${p}`
      }
    };
  }

  if (entry.customConj) return entry.customConj;

  const s = entry.stems;
  const ep = s.epenthesis ? "e" : "";
  const s1 = s.pres1 || s.pres;
  const s2 = s.pres2 || s.pres;
  const s3 = s.pres3 || s.pres;
  const isEln = entry.lemma.endsWith("eln");
  const isErn = entry.lemma.endsWith("ern");
  const sibilant = /[sßxz]$/.test(s2);

  const indPres = [
    `${s1}e`,
    sibilant ? `${s2}t` : `${s2}${ep}st`,
    `${s3}${ep}t`,
    isEln || isErn ? entry.lemma : `${s.pres}en`,
    `${s.pres}${ep}t`,
    isEln || isErn ? entry.lemma : `${s.pres}en`
  ];

  const isWeak = entry.verbType.startsWith("débil");
  const indPrat = isWeak
    ? [
        `${s.prat}${ep}te`,
        `${s.prat}${ep}test`,
        `${s.prat}${ep}te`,
        `${s.prat}${ep}ten`,
        `${s.prat}${ep}tet`,
        `${s.prat}${ep}ten`
      ]
    : [
        `${s.prat}`,
        `${s.prat}${/[sßxz]$/.test(s.prat) ? "est" : "st"}`,
        `${s.prat}`,
        `${s.prat}en`,
        `${s.prat}${/[td]$/.test(s.prat) ? "et" : "t"}`,
        `${s.prat}en`
      ];

  const konj1Pres = [
    `${s.konj1}e`,
    `${s.konj1}est`,
    `${s.konj1}e`,
    isEln || isErn ? entry.lemma : `${s.konj1}en`,
    `${s.konj1}et`,
    isEln || isErn ? entry.lemma : `${s.konj1}en`
  ];

  const konj2Prat = isWeak
    ? [...indPrat]
    : [
        `${s.konj2}e`,
        `${s.konj2}est`,
        `${s.konj2}e`,
        `${s.konj2}en`,
        `${s.konj2}et`,
        `${s.konj2}en`
      ];

  const imp = {
    du: `${s.impSg}${isEln ? "" : ""}`,
    ihr: `${s.pres}${ep}t`,
    Sie: `${isEln || isErn ? entry.lemma : s.pres + "en"} Sie`,
    wir: `${isEln || isErn ? entry.lemma : s.pres + "en"} wir`
  };

  return { indPres, indPrat, konj1Pres, konj2Prat, imp };
}

function generateVerbConjugation(entry) {
  const simple = buildActiveSimple(entry);
  const p2 = entry.stammformen.partizip2;
  const inf = entry.stammformen.infinitiv;
  const auxObj = entry.aux === "sein" ? AUX_SEIN : AUX_HABEN;

  const aktiv = {
    indikativ: {
      "Präsens": simple.indPres,
      "Präteritum": simple.indPrat,
      "Perfekt": auxObj.indPres.map((a) => `${a} ${p2}`),
      "Plusquamperfekt": auxObj.indPrat.map((a) => `${a} ${p2}`),
      "Futur I": AUX_WERDEN.indPres.map((w) => `${w} ${inf}`),
      "Futur II": AUX_WERDEN.indPres.map((w) => `${w} ${p2} ${entry.aux}`)
    },
    konjunktiv1: {
      "Präsens (Indirekte Rede)": simple.konj1Pres.map((f, i) => ({
        form: f,
        sameAsInd: f === simple.indPres[i],
        alt: simple.konj2Prat[i] !== simple.indPrat[i] ? simple.konj2Prat[i] : `würde ${inf}`
      })),
      "Perfekt (Indirekte Rede)": auxObj.konj1Pres.map((a, i) => {
        const f = `${a} ${p2}`;
        const indF = `${auxObj.indPres[i]} ${p2}`;
        return {
          form: f,
          sameAsInd: f === indF,
          alt: `${auxObj.konj2Prat[i]} ${p2}`
        };
      }),
      "Futur I (Indirekte Rede)": AUX_WERDEN.konj1Pres.map((w, i) => {
        const f = `${w} ${inf}`;
        const indF = `${AUX_WERDEN.indPres[i]} ${inf}`;
        return {
          form: f,
          sameAsInd: f === indF,
          alt: `${AUX_WERDEN.konj2Prat[i]} ${inf}`
        };
      }),
      "Futur II (Indirekte Rede)": AUX_WERDEN.konj1Pres.map((w, i) => {
        const f = `${w} ${p2} ${entry.aux}`;
        const indF = `${AUX_WERDEN.indPres[i]} ${p2} ${entry.aux}`;
        return {
          form: f,
          sameAsInd: f === indF,
          alt: `${AUX_WERDEN.konj2Prat[i]} ${p2} ${entry.aux}`
        };
      })
    },
    konjunktiv2: {
      "Präteritum (forma sintética)": simple.konj2Prat,
      "Präteritum (perífrasis con würde)": AUX_WERDEN.konj2Prat.map((w) => `${w} ${inf}`),
      "Plusquamperfekt": auxObj.konj2Prat.map((a) => `${a} ${p2}`)
    },
    imperativ: simple.imp
  };

  const vorgangspassiv = {
    indikativ: {
      "Präsens": AUX_WERDEN.indPres.map((w) => `${w} ${p2}`),
      "Präteritum": AUX_WERDEN.indPrat.map((w) => `${w} ${p2}`),
      "Perfekt": AUX_SEIN.indPres.map((s) => `${s} ${p2} worden`),
      "Plusquamperfekt": AUX_SEIN.indPrat.map((s) => `${s} ${p2} worden`),
      "Futur I": AUX_WERDEN.indPres.map((w) => `${w} ${p2} werden`),
      "Futur II": AUX_WERDEN.indPres.map((w) => `${w} ${p2} worden sein`)
    },
    konjunktiv1: {
      "Präsens (Indirekte Rede)": AUX_WERDEN.konj1Pres.map((w, i) => {
        const f = `${w} ${p2}`;
        return { form: f, sameAsInd: f === `${AUX_WERDEN.indPres[i]} ${p2}`, alt: `${AUX_WERDEN.konj2Prat[i]} ${p2}` };
      }),
      "Perfekt (Indirekte Rede)": AUX_SEIN.konj1Pres.map((s, i) => {
        const f = `${s} ${p2} worden`;
        return { form: f, sameAsInd: f === `${AUX_SEIN.indPres[i]} ${p2} worden`, alt: `${AUX_SEIN.konj2Prat[i]} ${p2} worden` };
      }),
      "Futur I (Indirekte Rede)": AUX_WERDEN.konj1Pres.map((w, i) => {
        const f = `${w} ${p2} werden`;
        return { form: f, sameAsInd: f === `${AUX_WERDEN.indPres[i]} ${p2} werden`, alt: `${AUX_WERDEN.konj2Prat[i]} ${p2} werden` };
      })
    },
    konjunktiv2: {
      "Präteritum": AUX_WERDEN.konj2Prat.map((w) => `${w} ${p2}`),
      "Plusquamperfekt": AUX_SEIN.konj2Prat.map((s) => `${s} ${p2} worden`)
    }
  };

  const zustandspassiv = {
    indikativ: {
      "Präsens": AUX_SEIN.indPres.map((s) => `${s} ${p2}`),
      "Präteritum": AUX_SEIN.indPrat.map((s) => `${s} ${p2}`),
      "Perfekt": AUX_SEIN.indPres.map((s) => `${s} ${p2} gewesen`),
      "Plusquamperfekt": AUX_SEIN.indPrat.map((s) => `${s} ${p2} gewesen`),
      "Futur I": AUX_WERDEN.indPres.map((w) => `${w} ${p2} sein`)
    },
    konjunktiv: {
      "Konjunktiv I Präsens (Indirekte Rede)": AUX_SEIN.konj1Pres.map((s, i) => {
        const f = `${s} ${p2}`;
        return { form: f, sameAsInd: f === `${AUX_SEIN.indPres[i]} ${p2}`, alt: `${AUX_SEIN.konj2Prat[i]} ${p2}` };
      }),
      "Konjunktiv II Präteritum": AUX_SEIN.konj2Prat.map((s) => `${s} ${p2}`)
    }
  };

  const zuInf = entry.separablePrefix
    ? `${entry.separablePrefix}zu${inf.slice(entry.separablePrefix.length)}`
    : `zu ${inf}`;

  const infinite = [
    { label: "Infinitiv Präsens Aktiv", value: inf },
    { label: "Infinitiv Perfekt Aktiv", value: `${p2} ${entry.aux}` },
    { label: "zu-Infinitiv Aktiv", value: zuInf },
    { label: "Infinitiv Präsens Vorgangspassiv", value: `${p2} werden` },
    { label: "Infinitiv Perfekt Vorgangspassiv", value: `${p2} worden sein` },
    { label: "Infinitiv Präsens Zustandspassiv", value: `${p2} sein` },
    { label: "Partizip I (Präsens)", value: `${inf}d` },
    { label: "Partizip II (Perfekt)", value: p2 }
  ];

  return { aktiv, vorgangspassiv, zustandspassiv, infinite };
}

function inferFallbackArticle(lemma) {
  const l = String(lemma || "").trim().toLowerCase();
  if (/(ung|heit|keit|schaft|tion|sion|tät|ik|ei|ie|ur|anz|enz)$/.test(l)) return "die";
  if (/(chen|lein|ment|um|tum|ma|nis)$/.test(l)) return "das";
  if (/(ling|ig|ich|ismus|or|ant|ent)$/.test(l)) return "der";
  return "";
}

function buildNounDeclensionTable(entry) {
  const art = ["der", "die", "das"].includes(entry.article)
    ? entry.article
    : inferFallbackArticle(entry.lemma);
  const sg = entry.lemma;
  const rawGen = entry.genitive && !entry.genitive.startsWith("—") ? entry.genitive : "";
  const genParts = rawGen.split(" ").slice(1).join(" ");
  const genForm = genParts || (art === "die" ? sg : `${sg}s`);
  const hasPlural = entry.plural && !entry.plural.startsWith("—");
  const plRaw = hasPlural ? entry.plural.replace(/^die\s+/, "") : "—";
  const datPl = !hasPlural
    ? "—"
    : /[ns]$/.test(plRaw)
      ? plRaw
      : `${plRaw}n`;

  const isNDekl = entry.declensionType && entry.declensionType.toLowerCase().includes("n-deklination");

  const sgAkkForm = isNDekl ? genForm.replace(/ns$/, "n") : sg;
  const sgDatForm = isNDekl ? genForm.replace(/ns$/, "n") : sg;

  const defArtSg = {
    der: ["der", "den", "dem", "des"],
    die: ["die", "die", "der", "der"],
    das: ["das", "das", "dem", "des"]
  }[art] || ["der/die/das", "den/die/das", "dem/der/dem", "des/der/des"];

  const indefArtSg = {
    der: ["ein / kein", "einen / keinen", "einem / keinem", "eines / keines"],
    die: ["eine / keine", "eine / keine", "einer / keiner", "einer / keiner"],
    das: ["ein / kein", "ein / kein", "einem / keinem", "eines / keines"]
  }[art] || ["ein(e)", "ein(e/n)", "einem/r", "eines/r"];

  const cases = [
    { name: "Nominativ", badge: "badge-nom", defSg: `${defArtSg[0]} ${sg}`, indefSg: `${indefArtSg[0]} ${sg}`, defPl: hasPlural ? `die ${plRaw}` : "—", indefPl: hasPlural ? `keine ${plRaw}` : "—" },
    { name: "Akkusativ", badge: "badge-akk", defSg: `${defArtSg[1]} ${sgAkkForm}`, indefSg: `${indefArtSg[1]} ${sgAkkForm}`, defPl: hasPlural ? `die ${plRaw}` : "—", indefPl: hasPlural ? `keine ${plRaw}` : "—" },
    { name: "Dativ", badge: "badge-dat", defSg: `${defArtSg[2]} ${sgDatForm}`, indefSg: `${indefArtSg[2]} ${sgDatForm}`, defPl: hasPlural ? `den ${datPl}` : "—", indefPl: hasPlural ? `keinen ${datPl}` : "—" },
    { name: "Genitiv", badge: "badge-gen", defSg: `${defArtSg[3]} ${genForm}`, indefSg: `${indefArtSg[3]} ${genForm}`, defPl: hasPlural ? `der ${plRaw}` : "—", indefPl: hasPlural ? `keiner ${plRaw}` : "—" }
  ];

  return { cases, isNDekl };
}

function renderFlexionModule(container, entry) {
  if (!container) return;

  if (!entry) {
    container.innerHTML = `<p style="color:var(--text-muted);">Busca una palabra en el buscador unificado superior (por ejemplo: <strong>sehen</strong>, <strong>verhandeln</strong>, <strong>gehen</strong>, <strong>Kunde</strong>, <strong>Freiheit</strong>, <strong>Mädchen</strong> o <strong>erfolgreich</strong>) para desplegar su tabla completa de flexión.</p>`;
    return;
  }

  /* -------- 1. SUSTANTIVO -------- */
  if (entry.pos === "Nomen") {
    const { cases, isNDekl } = buildNounDeclensionTable(entry);
    const artLabel = entry.article || inferFallbackArticle(entry.lemma) || "Nomen";
    const gClass = ["der", "die", "das"].includes(artLabel) ? `g-${artLabel}` : "topic-tag";
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.75rem;">
        <div>
          <span class="${gClass}">${artLabel}</span>
          <strong style="font-size:1.35rem;margin-left:0.4rem;">${entry.lemma}</strong>
          <span style="color:var(--text-secondary);margin-left:0.5rem;">(${entry.meaning})</span>
        </div>
        <span class="topic-tag">Nomen · Nivel ${entry.level}</span>
      </div>
      <div class="stammformen-grid">
        <div class="stamm-box"><span class="label">Nominativ Singular</span><span class="val text-${entry.article}">${entry.article} ${entry.lemma}</span></div>
        <div class="stamm-box"><span class="label">Genitiv Singular</span><span class="val">${entry.genitive}</span></div>
        <div class="stamm-box"><span class="label">Nominativ Plural</span><span class="val">${entry.plural}</span></div>
        <div class="stamm-box"><span class="label">Clase flexiva</span><span class="val">${entry.declensionType}</span></div>
      </div>
      ${isNDekl ? `<div class="philology-note"><strong>Atención (n-Deklination):</strong> Este sustantivo masculino añade la desinencia <strong>-n / -en</strong> en Akkusativ, Dativ y Genitiv singular además de todo el plural.</div>` : ""}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Caso gramatical</th>
              <th>Singular (Art. determinado)</th>
              <th>Singular (Art. indeterminado / kein)</th>
              <th>Plural (Art. determinado)</th>
              <th>Plural (kein / sin artículo)</th>
            </tr>
          </thead>
          <tbody>
            ${cases.map((c) => `
              <tr>
                <td><span class="${c.badge}">${c.name}</span></td>
                <td><strong>${c.defSg}</strong></td>
                <td>${c.indefSg}</td>
                <td><strong>${c.defPl}</strong></td>
                <td>${c.indefPl}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
    return;
  }

  /* -------- 2. ADJETIVO -------- */
  if (entry.pos === "Adjektiv") {
    const { stem, rows } = buildAdjectiveDeclension(entry);
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.75rem;">
        <div>
          <strong style="font-size:1.35rem;">${entry.lemma}</strong>
          <span style="color:var(--text-secondary);margin-left:0.5rem;">(${entry.meaning})</span>
        </div>
        <span class="topic-tag">Adjektiv · Nivel ${entry.level}</span>
      </div>
      <div class="stammformen-grid">
        <div class="stamm-box"><span class="label">Positiv (Grado positivo)</span><span class="val">${entry.lemma}</span></div>
        <div class="stamm-box"><span class="label">Komparativ</span><span class="val">${entry.komparativ}</span></div>
        <div class="stamm-box"><span class="label">Superlativ (predicativo)</span><span class="val">${entry.superlativPred}</span></div>
        <div class="stamm-box"><span class="label">Superlativ (atributivo)</span><span class="val">${entry.superlativAttr}</span></div>
      </div>
      <div class="subtab-bar" id="adj-decl-tabs">
        <button type="button" class="subtab-btn active" data-adj-tab="weak">Declinación débil (tras der / die / das)</button>
        <button type="button" class="subtab-btn" data-adj-tab="mixed">Declinación mixta (tras ein / kein / mein)</button>
        <button type="button" class="subtab-btn" data-adj-tab="strong">Declinación fuerte (sin artículo)</button>
      </div>
      <div id="adj-decl-body"></div>
    `;

    const renderAdjTab = (mode) => {
      const prefixes = {
        weak: ["der", "die", "das", "die"],
        mixed: ["ein", "eine", "ein", "keine"],
        strong: ["—", "—", "—", "—"]
      }[mode];
      const genPrefixes = {
        weak: ["des", "der", "des", "der"],
        mixed: ["eines", "einer", "eines", "keiner"],
        strong: ["—", "—", "—", "—"]
      }[mode];
      const datPrefixes = {
        weak: ["dem", "der", "dem", "den"],
        mixed: ["einem", "einer", "einem", "keinen"],
        strong: ["—", "—", "—", "—"]
      }[mode];
      const akkPrefixes = {
        weak: ["den", "die", "das", "die"],
        mixed: ["einen", "eine", "ein", "keine"],
        strong: ["—", "—", "—", "—"]
      }[mode];

      const artByRow = [prefixes, akkPrefixes, datPrefixes, genPrefixes];
      const body = document.getElementById("adj-decl-body");
      body.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Caso</th>
                <th>Maskulinum (<span class="text-der">der</span>)</th>
                <th>Femininum (<span class="text-die">die</span>)</th>
                <th>Neutrum (<span class="text-das">das</span>)</th>
                <th>Plural</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, rIdx) => `
                <tr>
                  <td><span class="${r.badge}">${r.kase}</span></td>
                  ${r[mode].map((end, cIdx) => {
                    const p = artByRow[rIdx][cIdx];
                    return `<td>${p !== "—" ? `<span style="color:var(--text-muted);">${p}</span> ` : ""}<strong>${stem}<u>${end}</u></strong></td>`;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    };

    renderAdjTab("weak");
    container.querySelectorAll("[data-adj-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        container.querySelectorAll("[data-adj-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderAdjTab(btn.getAttribute("data-adj-tab"));
      });
    });
    return;
  }

  /* -------- 3. VERBO -------- */
  const conj = generateVerbConjugation(entry);
  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.75rem;">
      <div>
        <strong style="font-size:1.35rem;">${entry.stammformen.infinitiv}</strong>
        <span style="color:var(--text-secondary);margin-left:0.5rem;">(${entry.meaning})</span>
      </div>
      <span class="topic-tag">Verb · ${entry.verbType} · Nivel ${entry.level}</span>
    </div>
    <div class="stammformen-grid">
      <div class="stamm-box"><span class="label">Infinitiv</span><span class="val">${entry.stammformen.infinitiv}</span></div>
      <div class="stamm-box"><span class="label">Präteritum (3.ª sg.)</span><span class="val">${entry.stammformen.praeteritum}</span></div>
      <div class="stamm-box"><span class="label">Partizip II</span><span class="val">${entry.stammformen.partizip2}</span></div>
      <div class="stamm-box"><span class="label">Auxiliar / Valencia</span><span class="val">${entry.aux} · <span style="font-size:0.86rem;font-weight:600;">${entry.valency}</span></span></div>
    </div>

    <div class="tab-bar" id="verb-voice-tabs">
      <button type="button" class="tab-btn active" data-voice="aktiv">1. Aktiv (Voz activa)</button>
      <button type="button" class="tab-btn" data-voice="vorgangspassiv">2. Vorgangspassiv (werden + P. II)</button>
      <button type="button" class="tab-btn" data-voice="zustandspassiv">3. Zustandspassiv (sein + P. II)</button>
      <button type="button" class="tab-btn" data-voice="infinite">4. Formas no personales (Infinite Formen)</button>
    </div>
    <div id="verb-voice-body"></div>
  `;

  const renderTenseCards = (tenseDict, isKonj1 = false) => {
    return `
      ${isKonj1 ? `<div class="philology-note"><strong>Regla del discurso indirecto (Indirekte Rede):</strong> Cuando la forma del <em>Konjunktiv I</em> coincide con el <em>Indikativ</em> (marcada con <span class="konj-alt-tag">→ Sustitución</span>), en alemán estándar se sustituye por el <em>Konjunktiv II</em> o la perífrasis con <em>würde</em>.</div>` : ""}
      <div class="tense-grid">
        ${Object.entries(tenseDict).map(([tenseName, forms]) => `
          <div class="tense-card">
            <div class="tense-card-header"><span>${tenseName}</span></div>
            <table class="tense-table">
              <tbody>
                ${forms.map((item, idx) => {
                  if (typeof item === "object") {
                    return `
                      <tr>
                        <td class="pron">${PRONOUNS[idx]}</td>
                        <td>
                          <strong>${item.form}</strong>
                          ${item.sameAsInd ? `<span class="konj-alt-tag" title="Coincide con Indikativ; usar forma sustituta">→ ${item.alt}</span>` : ""}
                        </td>
                      </tr>
                    `;
                  }
                  return `<tr><td class="pron">${PRONOUNS[idx]}</td><td><strong>${item}</strong></td></tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        `).join("")}
      </div>
    `;
  };

  const renderVoice = (voice) => {
    const body = document.getElementById("verb-voice-body");
    if (voice === "infinite") {
      body.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Forma no personal</th><th>Construcción en alemán</th></tr></thead>
            <tbody>
              ${conj.infinite.map((row) => `<tr><td><strong>${row.label}</strong></td><td>${row.value}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (voice === "aktiv") {
      body.innerHTML = `
        <div class="subtab-bar" id="aktiv-mood-tabs">
          <button type="button" class="subtab-btn active" data-mood="indikativ">Indikativ (6 tiempos)</button>
          <button type="button" class="subtab-btn" data-mood="konjunktiv1">Konjunktiv I (Discurso indirecto)</button>
          <button type="button" class="subtab-btn" data-mood="konjunktiv2">Konjunktiv II (Irrealis / Cortesía)</button>
          <button type="button" class="subtab-btn" data-mood="imperativ">Imperativ</button>
        </div>
        <div id="aktiv-mood-body"></div>
      `;
      const renderAktivMood = (mood) => {
        const mBody = document.getElementById("aktiv-mood-body");
        if (mood === "imperativ") {
          const imp = conj.aktiv.imperativ;
          mBody.innerHTML = `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Persona</th><th>Forma de Imperativ</th></tr></thead>
                <tbody>
                  <tr><td><strong>2.ª persona singular (du)</strong></td><td><strong>${imp.du}!</strong></td></tr>
                  <tr><td><strong>2.ª persona plural (ihr)</strong></td><td><strong>${imp.ihr}!</strong></td></tr>
                  <tr><td><strong>Tratamiento formal (Sie)</strong></td><td><strong>${imp.Sie}!</strong></td></tr>
                  <tr><td><strong>1.ª persona plural exhortativa (wir)</strong></td><td><strong>${imp.wir}!</strong></td></tr>
                </tbody>
              </table>
            </div>
          `;
        } else {
          mBody.innerHTML = renderTenseCards(conj.aktiv[mood], mood === "konjunktiv1");
        }
      };
      renderAktivMood("indikativ");
      body.querySelectorAll("[data-mood]").forEach((btn) => {
        btn.addEventListener("click", () => {
          body.querySelectorAll("[data-mood]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          renderAktivMood(btn.getAttribute("data-mood"));
        });
      });
      return;
    }

    if (voice === "vorgangspassiv") {
      const intransNote = entry.transitive === false
        ? `<div class="philology-note"><strong>Nota sintáctica:</strong> <em>${entry.lemma}</em> es un verbo intransitivo. En alemán solo admite pasiva impersonal en 3.ª persona del singular (ej. <em>Es wird gearbeitet / Es wird gegangen</em>).</div>`
        : "";
      body.innerHTML = `
        ${intransNote}
        <div class="subtab-bar" id="vp-mood-tabs">
          <button type="button" class="subtab-btn active" data-vp="indikativ">Indikativ (6 tiempos)</button>
          <button type="button" class="subtab-btn" data-vp="konjunktiv1">Konjunktiv I (Discurso indirecto)</button>
          <button type="button" class="subtab-btn" data-vp="konjunktiv2">Konjunktiv II</button>
        </div>
        <div id="vp-mood-body"></div>
      `;
      const renderVp = (m) => {
        document.getElementById("vp-mood-body").innerHTML = renderTenseCards(conj.vorgangspassiv[m], m === "konjunktiv1");
      };
      renderVp("indikativ");
      body.querySelectorAll("[data-vp]").forEach((btn) => {
        btn.addEventListener("click", () => {
          body.querySelectorAll("[data-vp]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          renderVp(btn.getAttribute("data-vp"));
        });
      });
      return;
    }

    if (voice === "zustandspassiv") {
      body.innerHTML = `
        <div class="subtab-bar" id="zp-mood-tabs">
          <button type="button" class="subtab-btn active" data-zp="indikativ">Indikativ (5 tiempos)</button>
          <button type="button" class="subtab-btn" data-zp="konjunktiv">Konjunktiv I y II</button>
        </div>
        <div id="zp-mood-body"></div>
      `;
      const renderZp = (m) => {
        document.getElementById("zp-mood-body").innerHTML = renderTenseCards(conj.zustandspassiv[m], m === "konjunktiv");
      };
      renderZp("indikativ");
      body.querySelectorAll("[data-zp]").forEach((btn) => {
        btn.addEventListener("click", () => {
          body.querySelectorAll("[data-zp]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          renderZp(btn.getAttribute("data-zp"));
        });
      });
    }
  };

  renderVoice("aktiv");
  container.querySelectorAll("[data-voice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      container.querySelectorAll("[data-voice]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderVoice(btn.getAttribute("data-voice"));
    });
  });
}
