// save-ledger.js — Wren's ledger: stars, best scores and lifetime counters,
// kept in localStorage so the tour survives a closed tab. Shot/demo states use a
// seeded in-memory ledger and never touch the real one.

const LEDGER_KEY = 'glasshouse-twins-ledger-v1';

export function freshLedger() {
  return {
    scenes: {},          // sceneId -> { stars, bestScore, found, cleared }
    visited: {},         // sceneId -> true
    totalFoundInAtlas: 0,
    counters: {
      finds: 0, mistakes: 0, hints: 0, blinks: 0, loupeUses: 0,
      bestStreak: 0, cleanScenes: 0, perfectScenes: 0,
      dailyClears: 0, endlessClears: 0, timedClears: 0, housesCleared: 0,
    },
    muted: false,
    mode: 'relaxed',
  };
}

export function loadLedger() {
  try {
    const raw = localStorage.getItem(LEDGER_KEY);
    if (!raw) return freshLedger();
    const parsed = JSON.parse(raw);
    const base = freshLedger();
    return {
      ...base, ...parsed,
      counters: { ...base.counters, ...(parsed.counters || {}) },
      scenes: parsed.scenes || {}, visited: parsed.visited || {},
    };
  } catch {
    return freshLedger();
  }
}

export function saveLedger(ledger) {
  try { localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger)); } catch { /* private mode: play on */ }
}

// Fold one finished (or abandoned) hunt into the ledger.
export function recordSceneResult(ledger, scene, result) {
  const prev = ledger.scenes[scene.id] || { stars: 0, bestScore: 0, found: 0, cleared: false };
  const foundHere = Math.max(prev.found, result.found);
  ledger.totalFoundInAtlas += Math.max(0, foundHere - prev.found) * (scene.id < 20 ? 1 : 0);
  ledger.scenes[scene.id] = {
    stars: Math.max(prev.stars, result.cleared ? result.stars : 0),
    bestScore: Math.max(prev.bestScore, result.score),
    found: foundHere,
    cleared: prev.cleared || result.cleared,
  };
  ledger.visited[scene.id] = true;
  if (result.cleared) {
    ledger.counters.housesCleared += 1;
    if (result.hints === 0) ledger.counters.cleanScenes += 1;
    if (result.hints === 0 && result.mistakes === 0) ledger.counters.perfectScenes += 1;
    if (result.mode === 'daily') ledger.counters.dailyClears += 1;
    if (result.mode === 'endless') ledger.counters.endlessClears += 1;
    if (result.mode === 'timed') ledger.counters.timedClears += 1;
  }
}

// A believable mid-tour ledger for screenshots: stars on the early houses,
// a few achievements earned, progress worth showing on the trophy page.
export function demoLedgerForShots() {
  const ledger = freshLedger();
  const stars = [3, 3, 2, 3, 2, 3, 2, 1, 3, 2, 2, 0, 1, 0, 0, 2, 0, 0, 0, 0];
  const diffs = [12, 11, 10, 11, 9, 12, 10, 13, 9, 11, 10, 12, 11, 10, 13, 9, 11, 12, 10, 14];
  stars.forEach((s, i) => {
    if (s > 0) {
      ledger.scenes[i] = { stars: s, bestScore: 900 + i * 137, found: diffs[i], cleared: true };
      ledger.visited[i] = true;
      ledger.totalFoundInAtlas += diffs[i];
    }
  });
  ledger.scenes[11] = { stars: 0, bestScore: 640, found: 7, cleared: false };
  ledger.visited[11] = true;
  ledger.totalFoundInAtlas += 7;
  Object.assign(ledger.counters, {
    finds: 148, mistakes: 31, hints: 9, blinks: 14, loupeUses: 6,
    bestStreak: 9, cleanScenes: 6, perfectScenes: 2,
    dailyClears: 1, endlessClears: 3, timedClears: 2, housesCleared: 13,
  });
  return ledger;
}
