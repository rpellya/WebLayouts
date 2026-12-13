(() => {
  'use strict';

  const { CATALOG, SIZES, SCARFS, PATTERNS, ITEMS } = window.MatryoshkaApp.catalog;

  function shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatScarfPhrase(scarf) {
    return `в <strong class="q-color ${scarf.colorClass}">${scarf.adjLoc}</strong> платке`;
  }

  // Единый пул шаблонов вопросов для уровней 1 и 3 (поиск/ловля одной или нескольких подходящих матрёшек)
  function buildSingleTargetBank() {
    const questions = [];

    // 1) Цвет платка + узор на фартуке (12 уникальных вопросов)
    for (const c of SCARFS) {
      for (const p of PATTERNS) {
        questions.push({
          id: `cp-${c.id}-${p.id}`,
          matches: (m) => m.scarf.id === c.id && m.pattern.id === p.id,
          getHtml: (verb) => `${verb} матрёшку ${formatScarfPhrase(c)} с узором <span class="q-key">«${p.label}»</span>`,
        });
      }
    }

    // 2) Цвет платка + предмет/деталь (12 уникальных вопросов)
    for (const c of SCARFS) {
      for (const it of ITEMS) {
        questions.push({
          id: `ci-${c.id}-${it.id}`,
          matches: (m) => m.scarf.id === c.id && m.item.id === it.id,
          getHtml: (verb) => `${verb} матрёшку ${formatScarfPhrase(c)} с <span class="q-key">${it.instr}</span>`,
        });
      }
    }

    // 3) Размер + цвет платка (12 уникальных вопросов)
    for (const sz of SIZES) {
      for (const c of SCARFS) {
        questions.push({
          id: `sc-${sz.id}-${c.id}`,
          matches: (m) => m.size.id === sz.id && m.scarf.id === c.id,
          getHtml: (verb) => `${verb} <span class="q-key">${sz.adjAcc}</span> матрёшку ${formatScarfPhrase(c)}`,
        });
      }
    }

    // Оставляем только вопросы, для которых в единой коллекции реально существует матрёшка
    return questions.filter((q) => CATALOG.some(q.matches));
  }

  // Единый пул заданий для Уровня 2 (сборка тройки S -> M -> L по одному признаку)
  function buildOrderTrioBank() {
    const orders = [];

    for (const c of SCARFS) {
      orders.push({
        id: `trio-color-${c.id}`,
        matches: (m) => m.scarf.id === c.id,
        getHtml: () =>
          `Соберите 3 матрёшки <strong>от малой к большой</strong> ${formatScarfPhrase(c)}`,
      });
    }

    for (const p of PATTERNS) {
      orders.push({
        id: `trio-pattern-${p.id}`,
        matches: (m) => m.pattern.id === p.id,
        getHtml: () =>
          `Соберите 3 матрёшки <strong>от малой к большой</strong> с узором <span class="q-key">«${p.label}»</span>`,
      });
    }

    for (const it of ITEMS) {
      orders.push({
        id: `trio-item-${it.id}`,
        matches: (m) => m.item.id === it.id,
        getHtml: () =>
          `Соберите 3 матрёшки <strong>от малой к большой</strong> с <span class="q-key">${it.instr}</span>`,
      });
    }

    return orders;
  }

  function generateLevelRounds(level, count = 4) {
    if (level === 2) {
      const pool = shuffle(buildOrderTrioBank()).slice(0, count);
      return pool.map((q) => {
        const targets = CATALOG.filter(q.matches).sort(
          (a, b) => SIZES.indexOf(a.size) - SIZES.indexOf(b.size)
        );
        const distractors = shuffle(CATALOG.filter((m) => !q.matches(m))).slice(0, 5);
        return {
          promptHtml: q.getHtml(),
          matches: q.matches,
          targets,
          items: shuffle(targets.concat(distractors)),
        };
      });
    }

    const verb = level === 1 ? 'Найдите' : 'Поймайте';
    const totalOnStage = level === 1 ? 6 : 6;
    const pool = shuffle(buildSingleTargetBank()).slice(0, count);

    return pool.map((q) => {
      const valid = CATALOG.filter(q.matches);
      const chosenTarget = valid[0];
      const distractors = shuffle(CATALOG.filter((m) => !q.matches(m))).slice(0, totalOnStage - 1);
      return {
        promptHtml: q.getHtml(verb),
        matches: q.matches,
        targets: valid,
        items: shuffle([chosenTarget, ...distractors]),
      };
    });
  }

  window.MatryoshkaApp = window.MatryoshkaApp || {};
  window.MatryoshkaApp.questions = {
    shuffle,
    generateLevelRounds,
  };
})();
