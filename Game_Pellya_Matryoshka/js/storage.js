(() => {
  'use strict';

  const KEYS = {
    playerName: 'matryoshka_player_name_v1',
    palette: 'matryoshka_palette_v1',
    sound: 'matryoshka_sound_v1',
    testMode: 'matryoshka_test_mode_v1',
    sessionState: 'matryoshka_session_v1',
    lastResult: 'matryoshka_last_result_v1',
    ratings: 'matryoshka_ratings_v1',
    flappyRatings: 'matryoshka_flappy_ratings_v1',
    flappyLast: 'matryoshka_flappy_last_v1',
  };

  const PALETTES = {
    khokhloma: { id: 'khokhloma', name: 'Хохлома' },
    gzhel: { id: 'gzhel', name: 'Гжель' },
    emerald: { id: 'emerald', name: 'Жостово' },
  };

  function safeParse(raw, fallback) {
    if (!raw) {
      return fallback;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function normName(name) {
    return String(name || 'Гость').trim().toLowerCase();
  }

  function getPlayerName() {
    return localStorage.getItem(KEYS.playerName) || '';
  }

  function setPlayerName(name) {
    localStorage.setItem(KEYS.playerName, String(name || '').trim());
  }

  function getPalette() {
    const val = localStorage.getItem(KEYS.palette);
    return PALETTES[val] ? val : 'khokhloma';
  }

  function setPalette(id) {
    const valid = PALETTES[id] ? id : 'khokhloma';
    localStorage.setItem(KEYS.palette, valid);
    document.documentElement.setAttribute('data-palette', valid);
    return valid;
  }

  function isSoundEnabled() {
    const raw = localStorage.getItem(KEYS.sound);
    return raw === null ? true : raw === 'true';
  }

  function setSoundEnabled(flag) {
    localStorage.setItem(KEYS.sound, String(Boolean(flag)));
  }

  function isTestMode() {
    return localStorage.getItem(KEYS.testMode) === 'true';
  }

  function setTestMode(flag) {
    localStorage.setItem(KEYS.testMode, String(Boolean(flag)));
  }

  function getSession() {
    return safeParse(localStorage.getItem(KEYS.sessionState), {
      unlockedLevel: 1,
      totalScore: 0,
      completedLevels: [],
    });
  }

  function saveSession(session) {
    localStorage.setItem(KEYS.sessionState, JSON.stringify(session));
  }

  function resetSession() {
    const fresh = {
      unlockedLevel: 1,
      totalScore: 0,
      completedLevels: [],
    };
    saveSession(fresh);
    return fresh;
  }

  function isBetterMainRecord(candidate, current) {
    if (!current) return true;
    const cScore = Number(candidate.score) || 0;
    const eScore = Number(current.score) || 0;
    if (cScore !== eScore) return cScore > eScore;
    const cDone = Array.isArray(candidate.completedLevels) ? candidate.completedLevels.length : 0;
    const eDone = Array.isArray(current.completedLevels) ? current.completedLevels.length : 0;
    return cDone > eDone;
  }

  function dedupeMainRatings(list) {
    const byPlayer = new Map();
    for (const row of list) {
      const key = normName(row.playerName);
      const existing = byPlayer.get(key);
      if (isBetterMainRecord(row, existing)) {
        byPlayer.set(key, row);
      }
    }
    return Array.from(byPlayer.values()).sort(
      (a, b) =>
        (Number(b.score) || 0) - (Number(a.score) || 0) ||
        (b.completedLevels?.length || 0) - (a.completedLevels?.length || 0)
    );
  }

  function getRatings() {
    const raw = safeParse(localStorage.getItem(KEYS.ratings), []);
    if (!Array.isArray(raw)) return [];
    const deduped = dedupeMainRatings(raw);
    if (deduped.length !== raw.length) {
      localStorage.setItem(KEYS.ratings, JSON.stringify(deduped));
    }
    return deduped;
  }

  function saveGameResult(entry) {
    const uniqueCompleted = Array.from(new Set(entry.completedLevels || [])).sort((a, b) => a - b);
    const cleanName = String(entry.playerName || 'Гость').trim() || 'Гость';
    const record = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      playerName: cleanName,
      score: Number(entry.score) || 0,
      maxLevel: Number(entry.maxLevel) || 1,
      completedLevels: uniqueCompleted,
      outcome: entry.outcome || 'completed',
      outcomeText: entry.outcomeText || 'Игра завершена',
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(KEYS.lastResult, JSON.stringify(record));

    const ratings = getRatings();
    const key = normName(cleanName);
    const idx = ratings.findIndex((r) => normName(r.playerName) === key);

    if (idx === -1) {
      ratings.push(record);
    } else if (isBetterMainRecord(record, ratings[idx])) {
      ratings[idx] = record;
    }

    const sorted = dedupeMainRatings(ratings).slice(0, 50);
    localStorage.setItem(KEYS.ratings, JSON.stringify(sorted));
    return record;
  }

  function getLastResult() {
    return safeParse(localStorage.getItem(KEYS.lastResult), null);
  }

  function clearRatings() {
    localStorage.removeItem(KEYS.ratings);
    localStorage.removeItem(KEYS.lastResult);
  }

  function isBetterFlappyRecord(candidate, current) {
    if (!current) return true;
    const cScore = Number(candidate.score) || 0;
    const eScore = Number(current.score) || 0;
    if (cScore !== eScore) return cScore > eScore;
    return (Number(candidate.gates) || 0) > (Number(current.gates) || 0);
  }

  function dedupeFlappyRatings(list) {
    const byPlayer = new Map();
    for (const row of list) {
      const key = normName(row.playerName);
      const existing = byPlayer.get(key);
      if (isBetterFlappyRecord(row, existing)) {
        byPlayer.set(key, row);
      }
    }
    return Array.from(byPlayer.values()).sort(
      (a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || (Number(b.gates) || 0) - (Number(a.gates) || 0)
    );
  }

  function getFlappyRatings() {
    const raw = safeParse(localStorage.getItem(KEYS.flappyRatings), []);
    if (!Array.isArray(raw)) return [];
    const deduped = dedupeFlappyRatings(raw);
    if (deduped.length !== raw.length) {
      localStorage.setItem(KEYS.flappyRatings, JSON.stringify(deduped));
    }
    return deduped;
  }

  function saveFlappyResult(entry) {
    const cleanName = String(entry.playerName || 'Гость').trim() || 'Гость';
    const record = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      playerName: cleanName,
      score: Number(entry.score) || 0,
      gates: Number(entry.gates) || 0,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(KEYS.flappyLast, JSON.stringify(record));

    const ratings = getFlappyRatings();
    const key = normName(cleanName);
    const idx = ratings.findIndex((r) => normName(r.playerName) === key);

    if (idx === -1) {
      ratings.push(record);
    } else if (isBetterFlappyRecord(record, ratings[idx])) {
      ratings[idx] = record;
    }

    const sorted = dedupeFlappyRatings(ratings).slice(0, 40);
    localStorage.setItem(KEYS.flappyRatings, JSON.stringify(sorted));
    return record;
  }

  function getLastFlappyResult() {
    return safeParse(localStorage.getItem(KEYS.flappyLast), null);
  }

  function clearFlappyRatings() {
    localStorage.removeItem(KEYS.flappyRatings);
    localStorage.removeItem(KEYS.flappyLast);
  }

  setPalette(getPalette());

  window.MatryoshkaApp = window.MatryoshkaApp || {};
  window.MatryoshkaApp.storage = {
    PALETTES,
    getPlayerName,
    setPlayerName,
    getPalette,
    setPalette,
    isSoundEnabled,
    setSoundEnabled,
    isTestMode,
    setTestMode,
    getSession,
    saveSession,
    resetSession,
    getRatings,
    saveGameResult,
    getLastResult,
    clearRatings,
    getFlappyRatings,
    saveFlappyResult,
    getLastFlappyResult,
    clearFlappyRatings,
  };
})();
