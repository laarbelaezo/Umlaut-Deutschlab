/* exercises.js - Evaluación diagnóstica de 10 ítems por tema (admite palabra/hueco u oración completa) */
function normalizeAnswer(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[—–\-•:;,.?!¿¡"«»„“'’\s]+/, '')
    .replace(/[.?!,;:"«»„“'’\s]+$/, '')
    .replace(/\s+([,.;:?!])/g, '$1')
    .trim();
}

function fillBlanksInTemplate(template, answerOption) {
  const blanks = template.match(/_{2,}/g) || [];
  let filled = template;

  if (blanks.length > 1) {
    const words = answerOption.trim().split(/\s+/);
    if (words.length === blanks.length) {
      words.forEach((w) => {
        filled = filled.replace(/_{2,}/, w);
      });
    } else {
      filled = filled.replace(/_{2,}/, answerOption.trim());
      filled = filled.replace(/_{2,}/g, '');
    }
  } else if (blanks.length === 1) {
    filled = filled.replace(/_{2,}/, answerOption.trim());
  }

  // Eliminar pistas entre paréntesis como (fahren), (abfahren, Perfekt), (sobre), (dos palabras), etc.
  filled = filled.replace(/\s*\([^)]*\)/g, '');
  return filled.replace(/\s+/g, ' ').trim();
}

function buildValidAnswers(card, rawExpected) {
  const validSet = new Set();
  const options = rawExpected
    .split('|')
    .map((o) => o.trim())
    .filter(Boolean);

  options.forEach((opt) => {
    validSet.add(normalizeAnswer(opt));
  });

  const promptEl = card.querySelector('.q-prompt');
  if (!promptEl) return validSet;

  const promptText = promptEl.textContent.trim();
  // Quitar numeración inicial ("5. ")
  const withoutNum = promptText.replace(/^\d+\.\s*/, '').trim();

  // Si hay flecha de transformación "→", la oración objetivo es la parte posterior a la última flecha
  let targetPart = withoutNum;
  if (withoutNum.includes('→')) {
    targetPart = withoutNum.split('→').pop().trim();
  } else if (withoutNum.includes(':')) {
    targetPart = withoutNum.slice(withoutNum.indexOf(':') + 1).trim();
  }

  // Quitar indicaciones finales tipo "(dos palabras)"
  targetPart = targetPart.replace(/\(\s*dos palabras\s*\)\.?\s*$/i, '').trim();

  if (/_{2,}/.test(targetPart)) {
    options.forEach((opt) => {
      const fullReconstructed = fillBlanksInTemplate(targetPart, opt);
      if (fullReconstructed) {
        validSet.add(normalizeAnswer(fullReconstructed));

        // Si el enunciado contiene varias oraciones (p. ej. contexto + oración con hueco),
        // admitir también únicamente la oración donde iba el hueco.
        const sentences = fullReconstructed.split(/(?<=[.?!])\s+/);
        if (sentences.length > 1) {
          const rawSentences = targetPart.replace(/\s*\([^)]*\)/g, '').split(/(?<=[.?!])\s+/);
          const blankSentenceTemplates = rawSentences.filter((s) => /_{2,}/.test(s));
          if (blankSentenceTemplates.length > 0) {
            const subFilled = fillBlanksInTemplate(blankSentenceTemplates.join(' '), opt);
            if (subFilled) {
              validSet.add(normalizeAnswer(subFilled));
            }
          }
        }
      }
    });
  }

  return validSet;
}

function evaluateTopic(topicId) {
  const box = document.getElementById(`ex-${topicId}`);
  if (!box) return;

  const cards = box.querySelectorAll('.q-card');
  let correctCount = 0;

  cards.forEach((card) => {
    card.classList.remove('is-correct', 'is-wrong');
    const type = card.getAttribute('data-type');
    const expected = card.getAttribute('data-answer') || '';
    let isRight = false;

    if (type === 'mc') {
      const checked = card.querySelector('input[type="radio"]:checked');
      if (checked && checked.value === expected) {
        isRight = true;
      }
    } else if (type === 'fill') {
      const input = card.querySelector('.q-input');
      if (input) {
        const userVal = normalizeAnswer(input.value);
        const validOptions = buildValidAnswers(card, expected);
        if (userVal && validOptions.has(userVal)) {
          isRight = true;
        }
      }
    }

    if (isRight) {
      correctCount++;
      card.classList.add('is-correct');
    } else {
      card.classList.add('is-wrong');
    }
  });

  const summary = box.querySelector('.score-summary');
  if (summary) {
    summary.classList.add('visible');
    summary.classList.remove('pass', 'retry');
    if (correctCount >= 8) {
      summary.classList.add('pass');
      summary.textContent = `Resultado: ${correctCount}/10 aciertos. Tema superado y registrado en tu progreso.`;
    } else {
      summary.classList.add('retry');
      summary.textContent = `Resultado: ${correctCount}/10 aciertos. Revisa las explicaciones marcadas en rojo e inténtalo de nuevo (mínimo 8/10 para marcar dominio).`;
    }
  }

  if (typeof saveTopicScore === 'function') {
    saveTopicScore(topicId, correctCount, cards.length);
  }
}

function resetTopic(topicId) {
  const box = document.getElementById(`ex-${topicId}`);
  if (!box) return;
  box.querySelectorAll('.q-card').forEach((card) => {
    card.classList.remove('is-correct', 'is-wrong');
    card.querySelectorAll('input[type="radio"]').forEach((r) => (r.checked = false));
    const inp = card.querySelector('.q-input');
    if (inp) inp.value = '';
  });
  const summary = box.querySelector('.score-summary');
  if (summary) {
    summary.classList.remove('visible', 'pass', 'retry');
    summary.textContent = '';
  }
}
