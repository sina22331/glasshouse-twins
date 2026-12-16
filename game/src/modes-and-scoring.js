// modes-and-scoring.js — four ways to wander the glasshouses, and what a find is worth.
// Relaxed is the default: no clock, no failure, only a gentle streak to protect.
// Timed adds a visible countdown, Endless grows fresh houses forever, and the Daily
// house is seeded by the date so every gardener hunts the same twelve differences.

export const MODES = [
  { id: 'relaxed', name: 'Relaxed', blurb: 'No clock. Tea optional.' },
  { id: 'timed', name: 'Timed', blurb: 'Beat the dusk countdown.' },
  { id: 'endless', name: 'Endless', blurb: 'Fresh houses, forever.' },
  { id: 'daily', name: 'Daily', blurb: 'Today\u2019s house, twelve swaps.' },
];

export function modeById(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}

// Seconds on the Timed clock: generous early, tighter in the grand houses.
export function timedBudgetSeconds(scene) {
  return 90 + scene.diffs * 14;
}

export function scoreForFind(streak) {
  const multiplier = 1 + Math.min(streak, 10) * 0.15;
  return Math.round(100 * multiplier);
}

export const WRONG_CLICK_COST = 15;   // gentle: a ripple, a lost streak, a few points
export const HINT_COST = 50;          // a pulse of light, priced so eyes go first

// Three stars for a clean, unaided hunt; mistakes and hints each cost a little shine.
export function starsForResult({ mistakes, hints, seconds, diffs }) {
  let stars = 3;
  if (mistakes >= 3 || hints >= 2) stars = 2;
  if (mistakes >= 7 || hints >= 4) stars = 1;
  if (seconds > diffs * 45 && stars === 3) stars = 2;
  return Math.max(1, stars);
}

export const ACHIEVEMENTS = [
  { id: 'first-find', name: 'First Sprout', detail: 'Find your first difference', icon: 'sprout' },
  { id: 'fifty-finds', name: 'Keen Eyes', detail: 'Find 50 differences in all', icon: 'eye' },
  { id: 'all-220', name: 'The 220 Club', detail: 'Find every difference in the atlas', icon: 'crown' },
  { id: 'clean-scene', name: 'Clean Hands', detail: 'Clear a house with no hint', icon: 'leaf' },
  { id: 'streak-8', name: 'Hot Streak', detail: 'Eight finds without a miss', icon: 'flame' },
  { id: 'blink-master', name: 'Blink Master', detail: 'Blink-compare ten times', icon: 'blink' },
  { id: 'loupe-lover', name: 'Loupe Lover', detail: 'Hunt with the twin loupe', icon: 'loupe' },
  { id: 'daily-done', name: 'Daily Gardener', detail: 'Clear today\u2019s daily house', icon: 'sun' },
  { id: 'endless-5', name: 'Endless Wanderer', detail: 'Clear five endless houses', icon: 'path' },
  { id: 'timed-clear', name: 'Dusk Beater', detail: 'Clear a house against the clock', icon: 'clock' },
  { id: 'explorer-10', name: 'Atlas Explorer', detail: 'Visit ten different houses', icon: 'map' },
  { id: 'perfect', name: 'Flawless Bloom', detail: 'A house with no miss, no hint', icon: 'bloom' },
];

// Which achievements a ledger has earned, given lifetime counters.
export function earnedAchievements(ledger) {
  const c = ledger.counters;
  const earned = new Set();
  if (c.finds >= 1) earned.add('first-find');
  if (c.finds >= 50) earned.add('fifty-finds');
  if (ledger.totalFoundInAtlas >= 220) earned.add('all-220');
  if (c.cleanScenes >= 1) earned.add('clean-scene');
  if (c.bestStreak >= 8) earned.add('streak-8');
  if (c.blinks >= 10) earned.add('blink-master');
  if (c.loupeUses >= 1) earned.add('loupe-lover');
  if (c.dailyClears >= 1) earned.add('daily-done');
  if (c.endlessClears >= 5) earned.add('endless-5');
  if (c.timedClears >= 1) earned.add('timed-clear');
  if (Object.keys(ledger.visited).length >= 10) earned.add('explorer-10');
  if (c.perfectScenes >= 1) earned.add('perfect');
  return earned;
}

export const WREN_FIND_LINES = [
  'There it is! Sharp eyes.', 'Found it — the twin blushes.', 'Yes! One less secret.',
  'Lovely spot. The orchids approve.', 'Caught red-handed. Or red-petalled.',
  'That one thought it was clever.', 'Beautiful. Keep drifting.',
];
export const WREN_MISS_LINES = [
  'Just leaves there, love.', 'Not that one — breathe, drift on.',
  'The glasshouse keeps that secret a while longer.', 'Close in spirit. Try the loupe?',
];
export const WREN_HINT_LINES = [
  'Watch for the pulse of light…', 'I\u2019ll stir the air near one for you.',
];
