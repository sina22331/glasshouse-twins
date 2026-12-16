// main.js — Glasshouse Twins: twenty glasshouses, 220 differences, one patient gardener.
// Two near-identical pictures hang side by side; click a difference on either one to
// mark it on both. Hold B (or the Blink button) to blink-compare the twin against the
// original, press L for the twin loupe that magnifies both pictures in sync, and H
// when Wren should stir the air near a hiding place. Relaxed mode has no clock at all.

import { SCENE_ATLAS, TOTAL_DIFFERENCES, sceneByIndex, endlessSceneRecipe, dailySceneRecipe } from './scenes-atlas.js';
import { PANEL_W, PANEL_H, buildSceneLayout, renderTwinPanels, hitTestDifference, remainingCount } from './difference-engine.js';
import { paintGuideWren, paintButterflyAt, seededRandom } from './garden-painter.js';
import { MODES, modeById, timedBudgetSeconds, scoreForFind, WRONG_CLICK_COST, HINT_COST, starsForResult, ACHIEVEMENTS, earnedAchievements, WREN_FIND_LINES, WREN_MISS_LINES, WREN_HINT_LINES } from './modes-and-scoring.js';
import { loadLedger, saveLedger, recordSceneResult, demoLedgerForShots } from './save-ledger.js';
import { GlasshouseAudio } from './ambient-audio.js';
import { INK, BRASS, BRASS_LIGHT, CREAM, PAPER, CORAL, SERIF, SANS, roundedPanel, drawBackdropWall, drawPictureFrameBackdrop, drawPictureFrameTrim, drawRemainingMedallion, drawFoundPips, drawButton, drawStars, drawSpeechBubble, drawProgressRing, drawAchievementIcon, formatClock } from './ui-chrome.js';

const STAGE_W = 1280;
const STAGE_H = 800;
const LEFT_X = 28;
const RIGHT_X = 656;
const PANEL_Y = 132;

const canvas = document.getElementById('glasshouse-stage');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('gardener-status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const audio = new GlasshouseAudio();
let ledger = shotMode ? demoLedgerForShots() : loadLedger();
audio.muted = !!ledger.muted;

const game = {
  screen: 'play',            // play | atlas | ledger
  overlay: null,             // null | paused | cleared | timeout
  mode: ledger.mode || 'relaxed',
  sceneIndex: 0,
  endlessLevel: 1,
  endlessSeed: 424242,
  scene: null, layout: null, panels: null,
  score: 0, streak: 0, bestStreakRun: 0, mistakes: 0, hintsUsed: 0,
  elapsed: 0, timeLeft: 0, clearedAt: 0,
  blinkHeld: false, blinkClock: 0, blinkShowingOriginal: false,
  loupeOn: false, mouse: { x: -99, y: -99, panel: null, lx: 0, ly: 0 },
  hintPulse: null, floaters: [], particles: [], ripples: [], markerPops: new Map(),
  wrenMood: 'idle', wrenLine: '', wrenUntil: 0,
  atlasFocus: 0, thumbCache: new Map(),
  buttons: [], frozenT: shotMode ? 2.35 : null, clock: 0,
};

function say(line, mood = 'idle', seconds = 4.2) {
  game.wrenLine = line;
  game.wrenMood = mood;
  game.wrenUntil = game.clock + seconds;
  statusLine.textContent = line;
}

function persist() { if (!shotMode) saveLedger(ledger); }

// ---------------------------------------------------------------- scene flow

function startScene(scene, { keepScore = false } = {}) {
  game.scene = scene;
  game.layout = buildSceneLayout(scene);
  game.panels = renderTwinPanels(scene, game.layout, 2);
  if (!keepScore) game.score = 0;
  game.streak = 0; game.bestStreakRun = 0; game.mistakes = 0; game.hintsUsed = 0;
  game.elapsed = 0;
  game.timeLeft = timedBudgetSeconds(scene);
  game.overlay = null;
  game.hintPulse = null;
  game.floaters = []; game.particles = []; game.ripples = []; game.markerPops.clear();
  ledger.visited[scene.id] = true;
  say(scene.wrenLine, 'idle', 5);
}

function startMode(modeId) {
  game.mode = modeId;
  ledger.mode = modeId;
  persist();
  game.screen = 'play';
  if (modeId === 'endless') { game.endlessLevel = 1; startScene(endlessSceneRecipe(1, game.endlessSeed)); }
  else if (modeId === 'daily') startScene(dailySceneRecipe(new Date().toISOString().slice(0, 10)));
  else startScene(sceneByIndex(game.sceneIndex));
}

function nextHouse() {
  if (game.mode === 'endless') {
    game.endlessLevel += 1;
    startScene(endlessSceneRecipe(game.endlessLevel, game.endlessSeed));
  } else if (game.mode === 'daily') {
    game.mode = 'relaxed'; ledger.mode = 'relaxed'; persist();
    startScene(sceneByIndex(game.sceneIndex));
  } else {
    game.sceneIndex = (game.sceneIndex + 1) % SCENE_ATLAS.length;
    startScene(sceneByIndex(game.sceneIndex));
  }
  game.screen = 'play';
}

function finishHunt(cleared) {
  const found = game.layout.diffs.length - remainingCount(game.layout.diffs);
  const stars = cleared ? starsForResult({ mistakes: game.mistakes, hints: game.hintsUsed, seconds: game.elapsed, diffs: game.layout.diffs.length }) : 0;
  recordSceneResult(ledger, game.scene, {
    found, cleared, stars, score: game.score,
    hints: game.hintsUsed, mistakes: game.mistakes, mode: game.mode,
  });
  persist();
  game.clearedStars = stars;
  game.overlay = cleared ? 'cleared' : 'timeout';
  if (cleared) { audio.sceneClearFanfare(); say('Every last one. The house is honest again!', 'cheer', 6); }
  else say('Dusk wins this round. The differences keep till tomorrow.', 'oops', 6);
}

// ---------------------------------------------------------------- play actions

function panelAt(x, y) {
  if (y >= PANEL_Y && y <= PANEL_Y + PANEL_H) {
    if (x >= LEFT_X && x <= LEFT_X + PANEL_W) return { side: 'left', lx: x - LEFT_X, ly: y - PANEL_Y };
    if (x >= RIGHT_X && x <= RIGHT_X + PANEL_W) return { side: 'right', lx: x - RIGHT_X, ly: y - PANEL_Y };
  }
  return null;
}

function burstPetals(x, y) {
  const rng = seededRandom(Math.floor(x * 7 + y * 13 + game.clock * 100));
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, sp = 26 + rng() * 66;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      life: 0, ttl: 0.85 + rng() * 0.5, r: 3 + rng() * 4.5,
      color: ['#f4b942', '#e5638c', '#f6ecd7', '#a7c957'][i % 4], spin: rng() * 6.28,
    });
  }
}

function clickPicture(x, y) {
  const hit = panelAt(x, y);
  if (!hit || game.overlay || game.screen !== 'play') return;
  audio.ensureStarted();
  // re-clicking a difference already ringed is never a mistake: Wren just nods at it
  const already = game.layout.diffs.find((d) => d.found && Math.hypot(d.x - hit.lx, d.y - hit.ly) < d.r);
  if (already) {
    say(`Already found that one — ${already.label.toLowerCase()}.`, 'idle', 2.6);
    return;
  }
  const diff = hitTestDifference(game.layout.diffs, hit.lx, hit.ly);
  if (diff) {
    diff.found = true;
    game.streak += 1;
    game.bestStreakRun = Math.max(game.bestStreakRun, game.streak);
    ledger.counters.finds += 1;
    ledger.counters.bestStreak = Math.max(ledger.counters.bestStreak, game.streak);
    const gained = scoreForFind(game.streak - 1);
    game.score += gained;
    game.markerPops.set(diff.id, game.clock);
    const sx = (hit.side === 'left' ? LEFT_X : RIGHT_X) + diff.x;
    burstPetals(sx, PANEL_Y + diff.y);
    game.floaters.push({ x: sx, y: PANEL_Y + diff.y - 34, text: `+${gained}`, life: 0, color: '#f4b942' });
    if (game.streak >= 3) game.floaters.push({ x: sx, y: PANEL_Y + diff.y - 58, text: `streak ×${game.streak}`, life: 0, color: '#ef7aa5' });
    audio.findChime(game.streak - 1);
    const left = remainingCount(game.layout.diffs);
    if (left === 0) { say(diff.label + '. That was the last one!', 'cheer', 5); setTimeout(() => finishHunt(true), 750); }
    else say(`${diff.label}. ${left} still hiding.`, game.streak >= 4 ? 'cheer' : 'idle');
    persist();
  } else {
    game.streak = 0;
    game.mistakes += 1;
    ledger.counters.mistakes += 1;
    game.score = Math.max(0, game.score - WRONG_CLICK_COST);
    game.ripples.push({ x, y, life: 0 });
    audio.wrongThud();
    say(WREN_MISS_LINES[game.mistakes % WREN_MISS_LINES.length], 'oops', 3);
    persist();
  }
}

function useHint() {
  if (game.screen !== 'play' || game.overlay) return;
  const unfound = game.layout.diffs.filter((d) => !d.found);
  if (!unfound.length) return;
  audio.ensureStarted();
  const diff = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintPulse = { diff, until: game.clock + 2.0 };
  game.hintsUsed += 1;
  ledger.counters.hints += 1;
  game.score = Math.max(0, game.score - HINT_COST);
  audio.hintBell();
  say(WREN_HINT_LINES[game.hintsUsed % WREN_HINT_LINES.length], 'point', 3.4);
  persist();
}

function setBlink(held) {
  if (held && !game.blinkHeld) {
    ledger.counters.blinks += 1;
    game.blinkClock = 0;
    game.blinkShowingOriginal = true;
    audio.blinkTick();
    persist();
  }
  game.blinkHeld = held;
}

function toggleLoupe() {
  game.loupeOn = !game.loupeOn;
  if (game.loupeOn) { ledger.counters.loupeUses += 1; audio.loupeSweep(); persist(); }
}

// ---------------------------------------------------------------- drawing: play

function registerButton(x, y, w, h, action, opts = {}) {
  game.buttons.push({ x, y, w, h, action, hold: !!opts.hold });
  drawButton(ctx, x, y, w, h, opts.label, opts);
}

function drawTopBar() {
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 31px ${SERIF}`;
  ctx.fillText('Glasshouse Twins', 28, 40);
  ctx.fillStyle = BRASS_LIGHT;
  ctx.font = `600 13.5px ${SANS}`;
  ctx.fillText('20 SCENES · 220 DIFFERENCES · BLINK-COMPARE & TWIN LOUPE', 30, 61);
  // mode pills, top right
  let x = 742;
  for (const mode of MODES) {
    const w = mode.id === 'relaxed' ? 86 : mode.id === 'endless' ? 88 : 72;
    registerButton(x, 16, w, 34, () => startMode(mode.id), { label: mode.name, active: game.mode === mode.id });
    x += w + 8;
  }
  registerButton(1128, 16, 56, 34, () => {
    audio.ensureStarted();
    audio.setMuted(!audio.muted);
    ledger.muted = audio.muted; persist();
  }, { label: audio.muted ? 'Muted' : 'Sound', active: !audio.muted });
  registerButton(1192, 16, 60, 34, () => { if (game.screen === 'play') game.overlay = game.overlay === 'paused' ? null : 'paused'; },
    { label: 'Pause', active: game.overlay === 'paused' });
}

function drawHudStrip() {
  const diffs = game.layout.diffs;
  const found = diffs.length - remainingCount(diffs);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 20px ${SERIF}`;
  ctx.fillText(game.scene.name, 30, 84);
  ctx.fillStyle = 'rgba(246,236,215,0.72)';
  ctx.font = `13px ${SANS}`;
  ctx.fillText(`${game.scene.place} · ${modeById(game.mode).name} mode`, 30, 106);
  drawFoundPips(ctx, 300, 95, diffs);
  ctx.fillStyle = 'rgba(246,236,215,0.85)';
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText(`FOUND ${found} / ${diffs.length}`, 300, 116);

  // score / streak / clock, right aligned
  ctx.textAlign = 'right';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 24px ${SERIF}`;
  ctx.fillText(`${game.score}`, STAGE_W - 30, 88);
  ctx.fillStyle = 'rgba(246,236,215,0.72)';
  ctx.font = `12px ${SANS}`;
  ctx.fillText('SCORE', STAGE_W - 30, 108);
  ctx.textAlign = 'right';
  if (game.mode === 'timed') {
    const urgent = game.timeLeft < 30;
    ctx.fillStyle = urgent ? '#ff8c5a' : BRASS_LIGHT;
    ctx.font = `bold 24px ${SERIF}`;
    ctx.fillText(formatClock(game.timeLeft), STAGE_W - 150, 88);
    ctx.fillStyle = 'rgba(246,236,215,0.72)';
    ctx.font = `12px ${SANS}`;
    ctx.fillText('DUSK IN', STAGE_W - 150, 108);
    // countdown bar under the strip
    const frac = Math.max(0, game.timeLeft / timedBudgetSeconds(game.scene));
    roundedPanel(ctx, STAGE_W - 330, 118, 300, 7, 3.5, 'rgba(246,236,215,0.16)', null);
    roundedPanel(ctx, STAGE_W - 330, 118, 300 * frac, 7, 3.5, urgent ? '#e4572e' : BRASS, null);
  } else {
    ctx.fillStyle = BRASS_LIGHT;
    ctx.font = `bold 24px ${SERIF}`;
    ctx.fillText(formatClock(game.elapsed), STAGE_W - 150, 88);
    ctx.fillStyle = 'rgba(246,236,215,0.72)';
    ctx.font = `12px ${SANS}`;
    ctx.fillText('WANDERING', STAGE_W - 150, 108);
  }
  if (game.streak >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef7aa5';
    ctx.font = `bold 16px ${SANS}`;
    ctx.fillText(`streak ×${game.streak}`, STAGE_W / 2 + 128, 92);
  }
}

function drawMarkers(panelX) {
  for (const d of game.layout.diffs) {
    if (!d.found) continue;
    const pop = game.markerPops.has(d.id) ? Math.min(1, (game.clock - game.markerPops.get(d.id)) / 0.35) : 1;
    const r = (d.r * 0.78) * (0.6 + 0.4 * pop) + Math.sin(pop * Math.PI) * 5;
    const x = panelX + d.x, y = PANEL_Y + d.y;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6;
    ctx.strokeStyle = '#f4b942'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(246,236,215,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, r - 4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // check badge
    const bx = x + r * 0.72, by = y - r * 0.72;
    ctx.fillStyle = '#2e6b45';
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - 4.5, by); ctx.lineTo(bx - 1.2, by + 3.6); ctx.lineTo(bx + 5, by - 3.8); ctx.stroke();
  }
}

function drawHintPulse(panelX) {
  if (!game.hintPulse || game.clock > game.hintPulse.until) return;
  const d = game.hintPulse.diff;
  const phase = (game.clock * 1.6) % 1;
  for (const px of [LEFT_X, RIGHT_X]) {
    const x = px + d.x, y = PANEL_Y + d.y;
    for (let ring = 0; ring < 2; ring++) {
      const rr = 14 + ((phase + ring * 0.5) % 1) * 46;
      ctx.save();
      ctx.shadowColor = 'rgba(244,160,40,0.95)'; ctx.shadowBlur = 14;
      ctx.strokeStyle = `rgba(232,140,30,${0.95 * (1 - ((phase + ring * 0.5) % 1))})`;
      ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(244,160,40,1)'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawAmbientButterflies(t) {
  // the same two butterflies drift over both pictures, so they never fake a difference
  const paths = [
    { cx: 170, cy: 240, rx: 110, ry: 54, sp: 0.16, c: '#f4b942', c2: '#e4572e' },
    { cx: 430, cy: 300, rx: 96, ry: 66, sp: -0.12, c: '#ef7aa5', c2: '#7d7fc4' },
  ];
  for (const panelX of [LEFT_X, RIGHT_X]) {
    for (const b of paths) {
      const x = panelX + b.cx + Math.cos(t * b.sp * Math.PI * 2) * b.rx;
      const y = PANEL_Y + b.cy + Math.sin(t * b.sp * Math.PI * 4.2) * b.ry * 0.55;
      paintButterflyAt(ctx, x, y, 0.62, Math.abs(Math.sin(t * 9 + b.cx)), b.c, b.c2);
    }
  }
}

function drawTwinLoupe() {
  if (!game.loupeOn || !game.mouse.panel) return;
  const { lx, ly } = game.mouse;
  const R = 96, ZOOM = 2.4;
  for (const [panelX, img] of [[LEFT_X, game.panels.left], [RIGHT_X, game.panels.right]]) {
    const cx = panelX + lx, cy = PANEL_Y + ly;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    const srcHalf = (R / ZOOM) * 2; // offscreen is 2x
    ctx.drawImage(img, lx * 2 - srcHalf, ly * 2 - srcHalf, srcHalf * 2, srcHalf * 2, cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.strokeStyle = BRASS; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(246,236,215,0.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, R - 5, 0, Math.PI * 2); ctx.stroke();
    // crosshair
    ctx.strokeStyle = 'rgba(228,87,46,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy); ctx.lineTo(cx - 4, cy); ctx.moveTo(cx + 4, cy); ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy - 4); ctx.moveTo(cx, cy + 4); ctx.lineTo(cx, cy + 14);
    ctx.stroke();
    // handle
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + R * 0.7, cy + R * 0.7); ctx.lineTo(cx + R * 0.98, cy + R * 0.98); ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.font = `bold 12px ${SANS}`; ctx.textAlign = 'center';
  const label = 'TWIN LOUPE ×2.4';
  const tw = ctx.measureText(label).width + 22;
  roundedPanel(ctx, STAGE_W / 2 - tw / 2, PANEL_Y + PANEL_H - 34, tw, 24, 12, BRASS, INK, 1.6);
  ctx.fillStyle = INK; ctx.textBaseline = 'middle';
  ctx.fillText(label, STAGE_W / 2, PANEL_Y + PANEL_H - 21);
}

function drawPlayScreen(t) {
  drawTopBar();
  drawHudStrip();

  const showOriginalOnTwin = game.blinkHeld && game.blinkShowingOriginal;
  // pictures: frame mounts first, then the paintings, then gilt trim on top
  drawPictureFrameBackdrop(ctx, LEFT_X, PANEL_Y, PANEL_W, PANEL_H);
  drawPictureFrameBackdrop(ctx, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(LEFT_X, PANEL_Y, PANEL_W, PANEL_H, 6); ctx.clip();
  ctx.drawImage(game.panels.left, LEFT_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, 6); ctx.clip();
  ctx.drawImage(showOriginalOnTwin ? game.panels.left : game.panels.right, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H);
  if (game.blinkHeld) {
    ctx.fillStyle = showOriginalOnTwin ? 'rgba(244,185,66,0.13)' : 'rgba(125,127,196,0.10)';
    ctx.fillRect(RIGHT_X, PANEL_Y, PANEL_W, PANEL_H);
  }
  ctx.restore();
  drawAmbientButterflies(t);
  drawPictureFrameTrim(ctx, LEFT_X, PANEL_Y, PANEL_W, PANEL_H, `ORIGINAL · ${game.scene.name.toUpperCase()}`);
  drawPictureFrameTrim(ctx, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H, showOriginalOnTwin ? 'BLINK! ORIGINAL OVER TWIN' : `THE TWIN · ${game.scene.place.toUpperCase()}`);
  drawRemainingMedallion(ctx, STAGE_W / 2, 86, remainingCount(game.layout.diffs), game.layout.diffs.length,
    game.hintPulse ? 1 : 0);
  drawMarkers(LEFT_X);
  drawMarkers(RIGHT_X);
  drawHintPulse();
  drawTwinLoupe();

  if (game.blinkHeld) {
    ctx.font = `bold 15px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = showOriginalOnTwin ? 'BLINK — differences jump out' : 'BLINK — back to the twin';
    const tw = ctx.measureText(label).width + 30;
    roundedPanel(ctx, STAGE_W / 2 - tw / 2, PANEL_Y + 14, tw, 30, 15, INK, BRASS, 2);
    ctx.fillStyle = BRASS_LIGHT;
    ctx.fillText(label, STAGE_W / 2, PANEL_Y + 30);
  }

  // ripples, particles, floaters
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(246,236,215,${0.75 * (1 - r.life / 0.55)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.life * 52, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of game.particles) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin + p.life * 5);
    ctx.globalAlpha = 1 - p.life / p.ttl;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.life / 1.25);
    ctx.font = `bold 23px ${SERIF}`; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(12,31,24,0.85)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y - f.life * 44);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.life * 44);
  }
  ctx.globalAlpha = 1;

  drawBottomBar(t);
}

function drawBottomBar(t) {
  const mood = game.clock < game.wrenUntil ? game.wrenMood : 'idle';
  paintGuideWren(ctx, 66, 794, 0.72, mood, t);
  if (game.wrenLine) drawSpeechBubble(ctx, 112, 716, 372, game.wrenLine);

  const by = 724, bh = 52;
  registerButton(512, by, 128, bh, useHint, { label: 'Hint', sub: `H · −${HINT_COST} pts` });
  registerButton(652, by, 158, bh, () => {}, { label: 'Blink-compare', sub: 'hold B or press', active: game.blinkHeld, hold: true });
  registerButton(822, by, 128, bh, toggleLoupe, { label: 'Twin loupe', sub: 'L · ×2.4 both', active: game.loupeOn });
  registerButton(962, by, 128, bh, () => { game.screen = 'atlas'; }, { label: 'Atlas', sub: '20 houses' });
  registerButton(1102, by, 150, bh, () => { game.screen = 'ledger'; }, { label: 'Ledger', sub: 'stars & trophies' });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(246,236,215,0.62)';
  ctx.font = `12px ${SANS}`;
  ctx.fillText('Click either picture · B blink · L loupe · H hint · Esc pause · ←/→ change house', 882, 792);
}

// ---------------------------------------------------------------- atlas & ledger

function sceneThumbnail(scene) {
  if (!game.thumbCache.has(scene.id)) {
    const layout = buildSceneLayout(scene);
    game.thumbCache.set(scene.id, renderTwinPanels(scene, layout, 0.5).left);
  }
  return game.thumbCache.get(scene.id);
}

function drawAtlasScreen(t) {
  drawTopBar();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = CREAM; ctx.font = `bold 27px ${SERIF}`;
  ctx.fillText('The Atlas of Glasshouses', 28, 96);
  ctx.fillStyle = BRASS_LIGHT; ctx.font = `600 13px ${SANS}`;
  const cleared = SCENE_ATLAS.filter((s) => ledger.scenes[s.id]?.cleared).length;
  ctx.fillText(`${cleared} OF 20 HOUSES CLEARED · ${ledger.totalFoundInAtlas} / ${TOTAL_DIFFERENCES} DIFFERENCES FOUND · CLICK A HOUSE TO VISIT`, 30, 116);

  const cardW = 232, cardH = 142, gapX = 14, gapY = 10, startX = 28, startY = 124;
  SCENE_ATLAS.forEach((scene, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = startX + col * (cardW + gapX), y = startY + row * (cardH + gapY);
    const record = ledger.scenes[scene.id];
    const focused = game.atlasFocus === i;
    ctx.save();
    if (focused) { ctx.shadowColor = 'rgba(232,200,122,0.6)'; ctx.shadowBlur = 16; }
    roundedPanel(ctx, x, y, cardW, cardH, 12, 'rgba(246,236,215,0.07)', focused ? BRASS_LIGHT : 'rgba(201,162,75,0.55)', focused ? 2.6 : 1.6);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x + 7, y + 7, cardW - 14, 82, 8); ctx.clip();
    // five crop recipes cycle through the atlas — wide band, centrepiece close-up,
    // left and right flower beds, roof arch — so no two cards frame alike.
    // Thumbnails render at half scale (298x280); source rects keep the card aspect.
    const thumb = sceneThumbnail(scene);
    const featureCx = (PANEL_W / 2 + (scene.featureShift || 0)) * 0.5;
    const crops = [
      { sx: 0, sy: 118 + row * 9, sw: 298 },
      { sx: Math.max(0, Math.min(298 - 188, featureCx - 94)), sy: 158, sw: 188 },
      { sx: 2, sy: 182, sw: 182 },
      { sx: 114, sy: 176, sw: 182 },
      { sx: 0, sy: 4 + row * 7, sw: 298 },
    ];
    const crop = crops[i % crops.length];
    ctx.drawImage(thumb, crop.sx, crop.sy, crop.sw, crop.sw / ((cardW - 14) / 82),
      x + 7, y + 7, cardW - 14, 82);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = CREAM; ctx.font = `bold 15.5px ${SERIF}`;
    ctx.fillText(`${i + 1}. ${scene.name}`, x + 11, y + 108);
    ctx.fillStyle = 'rgba(246,236,215,0.7)'; ctx.font = `11.5px ${SANS}`;
    let placeLine = scene.place;
    while (ctx.measureText(placeLine).width > cardW - 96 && placeLine.length > 8) placeLine = placeLine.slice(0, -2).trimEnd() + '…';
    ctx.fillText(placeLine, x + 11, y + 127);
    // difference-count badge on the thumbnail corner
    ctx.font = `bold 11px ${SANS}`;
    const badge = `${scene.diffs} to find`;
    const bw = ctx.measureText(badge).width + 16;
    roundedPanel(ctx, x + cardW - bw - 12, y + 12, bw, 20, 10, 'rgba(12,31,24,0.82)', BRASS, 1.4);
    ctx.fillStyle = BRASS_LIGHT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(badge, x + cardW - bw / 2 - 12, y + 22.5);
    ctx.textBaseline = 'alphabetic';
    if (record?.cleared) drawStars(ctx, x + cardW - 44, y + 118, record.stars, 9);
    else if (record?.found) {
      ctx.textAlign = 'right'; ctx.fillStyle = BRASS_LIGHT; ctx.font = `bold 12px ${SANS}`;
      ctx.fillText(`${record.found}/${scene.diffs}`, x + cardW - 11, y + 122);
    }
    game.buttons.push({
      x, y, w: cardW, h: cardH,
      action: () => {
        game.sceneIndex = i;
        if (game.mode === 'endless' || game.mode === 'daily') { game.mode = 'relaxed'; ledger.mode = 'relaxed'; persist(); }
        game.screen = 'play';
        startScene(sceneByIndex(i));
      },
    });
  });
  registerButton(28, 740, 150, 40, () => { game.screen = 'play'; }, { label: '← Back to hunt' });
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(246,236,215,0.62)'; ctx.font = `12px ${SANS}`;
  ctx.fillText('Arrow keys wander the atlas · Enter visits the house', STAGE_W - 96, 764);
  paintGuideWren(ctx, 1224, 796, 0.55, 'idle', t);
}

function drawLedgerScreen(t) {
  drawTopBar();
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM; ctx.font = `bold 27px ${SERIF}`;
  ctx.fillText('Wren\u2019s Ledger & Trophy Shelf', 28, 96);
  ctx.fillStyle = BRASS_LIGHT; ctx.font = `600 13px ${SANS}`;
  ctx.fillText('EVERY FIND, STAR AND SMALL TRIUMPH, KEPT IN BRASS AND CREAM', 30, 116);

  const cleared = SCENE_ATLAS.filter((s) => ledger.scenes[s.id]?.cleared).length;
  const starTotal = SCENE_ATLAS.reduce((sum, s) => sum + (ledger.scenes[s.id]?.stars || 0), 0);
  roundedPanel(ctx, 28, 134, 372, 470, 16, 'rgba(246,236,215,0.07)', 'rgba(201,162,75,0.6)', 1.8);
  drawProgressRing(ctx, 214, 262, 86, ledger.totalFoundInAtlas / TOTAL_DIFFERENCES,
    `${ledger.totalFoundInAtlas}/${TOTAL_DIFFERENCES}`, 'differences found');
  const rows = [
    ['Houses cleared', `${cleared} / 20`],
    ['Stars gathered', `${starTotal} / 60`],
    ['Lifetime finds', `${ledger.counters.finds}`],
    ['Best streak', `×${ledger.counters.bestStreak}`],
    ['Hints taken', `${ledger.counters.hints}`],
    ['Blink-compares', `${ledger.counters.blinks}`],
    ['Daily houses cleared', `${ledger.counters.dailyClears}`],
    ['Endless houses cleared', `${ledger.counters.endlessClears}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 392 + i * 26;
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(246,236,215,0.78)'; ctx.font = `14.5px ${SANS}`;
    ctx.fillText(label, 58, y);
    ctx.textAlign = 'right'; ctx.fillStyle = CREAM; ctx.font = `bold 15px ${SERIF}`;
    ctx.fillText(value, 370, y);
    ctx.strokeStyle = 'rgba(201,162,75,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(58, y + 8); ctx.lineTo(370, y + 8); ctx.stroke();
  });

  // achievements grid
  const earned = earnedAchievements(ledger);
  ctx.textAlign = 'left'; ctx.fillStyle = CREAM; ctx.font = `bold 19px ${SERIF}`;
  ctx.fillText(`Achievements · ${earned.size} of ${ACHIEVEMENTS.length} earned`, 432, 156);
  const cardW = 196, cardH = 118, gap = 12, startX = 432, startY = 172;
  ACHIEVEMENTS.forEach((ach, i) => {
    const x = startX + (i % 4) * (cardW + gap);
    const y = startY + Math.floor(i / 4) * (cardH + gap);
    const has = earned.has(ach.id);
    roundedPanel(ctx, x, y, cardW, cardH, 12,
      has ? 'rgba(201,162,75,0.16)' : 'rgba(246,236,215,0.05)',
      has ? BRASS : 'rgba(201,162,75,0.35)', has ? 2 : 1.4);
    ctx.beginPath(); ctx.arc(x + cardW / 2, y + 36, 25, 0, Math.PI * 2);
    ctx.fillStyle = has ? 'rgba(23,53,42,0.9)' : 'rgba(246,236,215,0.08)';
    ctx.fill();
    ctx.strokeStyle = has ? BRASS_LIGHT : 'rgba(201,162,75,0.4)'; ctx.lineWidth = 1.8; ctx.stroke();
    drawAchievementIcon(ctx, x + cardW / 2, y + 36, ach.icon, has);
    ctx.textAlign = 'center';
    ctx.fillStyle = has ? CREAM : 'rgba(246,236,215,0.55)';
    ctx.font = `bold 14.5px ${SERIF}`;
    ctx.fillText(ach.name, x + cardW / 2, y + 80);
    ctx.font = `11px ${SANS}`;
    ctx.fillStyle = has ? 'rgba(246,236,215,0.8)' : 'rgba(246,236,215,0.45)';
    ctx.fillText(ach.detail, x + cardW / 2, y + 98);
  });

  // trophy shelf: a star for every house, in tour order
  const shelfY = 624;
  roundedPanel(ctx, 432, shelfY, 820, 92, 14, 'rgba(246,236,215,0.07)', 'rgba(201,162,75,0.6)', 1.8);
  ctx.textAlign = 'left'; ctx.fillStyle = CREAM; ctx.font = `bold 15px ${SERIF}`;
  ctx.fillText('The twenty houses, star by star', 456, shelfY + 28);
  SCENE_ATLAS.forEach((scene, i) => {
    const x = 472 + i * 39;
    const stars = ledger.scenes[scene.id]?.stars || 0;
    drawStars(ctx, x, shelfY + 58, stars, 6.2);
    ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(246,236,215,0.6)'; ctx.font = `10px ${SANS}`;
    ctx.fillText(String(i + 1), x, shelfY + 82);
  });

  registerButton(28, 748, 150, 40, () => { game.screen = 'play'; }, { label: '← Back to hunt' });
  registerButton(1102, 748, 150, 40, () => { game.screen = 'atlas'; }, { label: 'Open atlas' });
  paintGuideWren(ctx, 356, 796, 0.55, 'cheer', t);
}

// ---------------------------------------------------------------- overlays

function drawOverlayCard(title, lines) {
  ctx.fillStyle = 'rgba(8,20,15,0.66)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 520, h = 400, x = (STAGE_W - w) / 2, y = (STAGE_H - h) / 2 - 16;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
  roundedPanel(ctx, x, y, w, h, 22, PAPER, BRASS, 3);
  ctx.restore();
  roundedPanel(ctx, x + 10, y + 10, w - 20, h - 20, 16, null, 'rgba(154,119,47,0.55)', 1.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK; ctx.font = `bold 34px ${SERIF}`;
  ctx.fillText(title, STAGE_W / 2, y + 62);
  lines.forEach((line, i) => {
    ctx.fillStyle = 'rgba(23,53,42,0.85)';
    ctx.font = i === 0 ? `italic 17px ${SERIF}` : `15px ${SANS}`;
    ctx.fillText(line, STAGE_W / 2, y + 100 + i * 26);
  });
  return { x, y, w, h };
}

function drawOverlays(t) {
  if (!game.overlay) return;
  if (game.overlay === 'paused') {
    const card = drawOverlayCard('Paused for tea', [
      'The glasshouse holds its breath.',
      `${game.scene.name} · ${remainingCount(game.layout.diffs)} differences still hiding`,
      `Score ${game.score} · ${formatClock(game.elapsed)} wandering`,
    ]);
    registerButton(card.x + 70, card.y + 208, 380, 52, () => { game.overlay = null; }, { label: 'Keep hunting', accent: true });
    registerButton(card.x + 70, card.y + 272, 182, 48, () => { game.overlay = null; game.screen = 'atlas'; }, { label: 'Atlas' , onPaper: true });
    registerButton(card.x + 268, card.y + 272, 182, 48, () => startScene(game.scene), { label: 'Restart house' , onPaper: true });
    paintGuideWren(ctx, card.x + 66, card.y + card.h - 8, 0.62, 'idle', t);
  } else if (game.overlay === 'cleared') {
    const card = drawOverlayCard('House cleared!', [
      `${game.scene.name} is honest again.`,
      `Score ${game.score} · time ${formatClock(game.elapsed)} · streak best ×${game.bestStreakRun}`,
      `Mistakes ${game.mistakes} · hints ${game.hintsUsed}`,
    ]);
    drawStars(ctx, STAGE_W / 2, card.y + 196, game.clearedStars || 1, 26);
    registerButton(card.x + 70, card.y + 240, 380, 54, nextHouse, { label: game.mode === 'endless' ? 'Grow the next house →' : 'Next house →', accent: true });
    registerButton(card.x + 70, card.y + 306, 182, 48, () => { game.overlay = null; game.screen = 'atlas'; }, { label: 'Atlas' , onPaper: true });
    registerButton(card.x + 268, card.y + 306, 182, 48, () => startScene(game.scene), { label: 'Hunt it again' , onPaper: true });
    paintGuideWren(ctx, card.x + 66, card.y + card.h - 8, 0.62, 'cheer', t);
  } else if (game.overlay === 'timeout') {
    const found = game.layout.diffs.length - remainingCount(game.layout.diffs);
    const card = drawOverlayCard('Dusk has fallen', [
      'The countdown beat us this time — gently.',
      `You found ${found} of ${game.layout.diffs.length} in ${game.scene.name}.`,
      'Relaxed mode has no clock at all, if you prefer.',
    ]);
    registerButton(card.x + 70, card.y + 216, 380, 54, () => startScene(game.scene), { label: 'Try again at dawn', accent: true });
    registerButton(card.x + 70, card.y + 282, 182, 48, () => startMode('relaxed'), { label: 'Go relaxed' , onPaper: true });
    registerButton(card.x + 268, card.y + 282, 182, 48, () => { game.overlay = null; game.screen = 'atlas'; }, { label: 'Atlas' , onPaper: true });
    paintGuideWren(ctx, card.x + 66, card.y + card.h - 8, 0.62, 'oops', t);
  }
}

// ---------------------------------------------------------------- frame loop

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (game.frozenT === null) {
    game.clock += dt;
    if (game.screen === 'play' && !game.overlay) {
      game.elapsed += dt;
      if (game.mode === 'timed' && remainingCount(game.layout.diffs) > 0) {
        game.timeLeft -= dt;
        if (game.timeLeft <= 0) { game.timeLeft = 0; finishHunt(false); }
      }
    }
    if (game.blinkHeld) {
      game.blinkClock += dt;
      if (game.blinkClock > 0.21) {
        game.blinkClock = 0;
        game.blinkShowingOriginal = !game.blinkShowingOriginal;
      }
    }
    for (const f of game.floaters) f.life += dt;
    game.floaters = game.floaters.filter((f) => f.life < 1.3);
    for (const p of game.particles) {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.vx *= 0.98;
    }
    game.particles = game.particles.filter((p) => p.life < p.ttl);
    for (const r of game.ripples) r.life += dt;
    game.ripples = game.ripples.filter((r) => r.life < 0.55);
  }
  const t = game.frozenT !== null ? game.frozenT : game.clock;

  // letterbox the 1280x800 stage into the window
  const scale = Math.min(canvas.width / STAGE_W, canvas.height / STAGE_H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#08160f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - STAGE_W * scale) / 2, (canvas.height - STAGE_H * scale) / 2);

  game.buttons = [];
  drawBackdropWall(ctx, STAGE_W, STAGE_H, t);
  if (game.screen === 'atlas') drawAtlasScreen(t);
  else if (game.screen === 'ledger') drawLedgerScreen(t);
  else drawPlayScreen(t);
  drawOverlays(t);
  requestAnimationFrame(frame);
}

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function stageCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(canvas.width / STAGE_W, canvas.height / STAGE_H);
  const dprX = canvas.width / rect.width, dprY = canvas.height / rect.height;
  return {
    x: ((event.clientX - rect.left) * dprX - (canvas.width - STAGE_W * scale) / 2) / scale,
    y: ((event.clientY - rect.top) * dprY - (canvas.height - STAGE_H * scale) / 2) / scale,
  };
}

function buttonAt(x, y) {
  for (let i = game.buttons.length - 1; i >= 0; i--) {
    const b = game.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = stageCoords(event);
  const hit = panelAt(x, y);
  game.mouse = { x, y, panel: hit ? hit.side : null, lx: hit ? hit.lx : 0, ly: hit ? hit.ly : 0 };
  canvas.style.cursor = buttonAt(x, y) || hit ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = stageCoords(event);
  audio.ensureStarted();
  const button = buttonAt(x, y);
  if (button) {
    if (button.hold) setBlink(true);
    else button.action();
    return;
  }
  clickPicture(x, y);
});
window.addEventListener('pointerup', () => { if (game.blinkHeld && !keysDown.has('b')) setBlink(false); });

const keysDown = new Set();
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.repeat) return;
  keysDown.add(key);
  audio.ensureStarted();
  if (key === 'b') setBlink(true);
  else if (key === 'h') useHint();
  else if (key === 'l') toggleLoupe();
  else if (key === 'm') { audio.setMuted(!audio.muted); ledger.muted = audio.muted; persist(); }
  else if (key === 'escape') {
    if (game.screen !== 'play') game.screen = 'play';
    else game.overlay = game.overlay === 'paused' ? null : 'paused';
  } else if (game.screen === 'atlas') {
    if (key === 'arrowright') game.atlasFocus = Math.min(19, game.atlasFocus + 1);
    else if (key === 'arrowleft') game.atlasFocus = Math.max(0, game.atlasFocus - 1);
    else if (key === 'arrowdown') game.atlasFocus = Math.min(19, game.atlasFocus + 5);
    else if (key === 'arrowup') game.atlasFocus = Math.max(0, game.atlasFocus - 5);
    else if (key === 'enter') {
      game.sceneIndex = game.atlasFocus;
      if (game.mode === 'endless' || game.mode === 'daily') game.mode = 'relaxed';
      game.screen = 'play';
      startScene(sceneByIndex(game.sceneIndex));
    }
  } else if (game.screen === 'play' && !game.overlay && game.mode !== 'endless' && game.mode !== 'daily') {
    if (key === 'arrowright') { game.sceneIndex = (game.sceneIndex + 1) % 20; startScene(sceneByIndex(game.sceneIndex)); }
    else if (key === 'arrowleft') { game.sceneIndex = (game.sceneIndex + 19) % 20; startScene(sceneByIndex(game.sceneIndex)); }
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keysDown.delete(key);
  if (key === 'b') setBlink(false);
});

// ---------------------------------------------------------------- boot & shots

function preFind(count) {
  const diffs = game.layout.diffs;
  const order = diffs.map((d, i) => i).sort((a, b) => (a * 5) % diffs.length - (b * 5) % diffs.length);
  for (let i = 0; i < count; i++) {
    const d = diffs[order[i]];
    d.found = true;
    game.markerPops.set(d.id, -10);
  }
  game.score = 640; game.streak = 3; game.elapsed = 96;
}

function boot() {
  if (shotMode === 'cover') {
    game.mode = 'relaxed';
    startScene(sceneByIndex(0));
    preFind(5);
    say('Five found, seven still hiding. Hold B and watch them jump!', 'cheer', 999);
  } else if (shotMode === 'atlas') {
    startScene(sceneByIndex(0));
    game.screen = 'atlas';
    game.atlasFocus = 0;
  } else if (shotMode === 'inspect') {
    game.mode = 'relaxed';
    startScene(sceneByIndex(0));
    preFind(3);
    // park the twin loupe on the fountain-and-flower junction, where both
    // pictures are dense and magnification earns its keep
    const target = { x: 252, y: 418 };
    game.loupeOn = true;
    game.mouse = { x: RIGHT_X + target.x, y: PANEL_Y + target.y, panel: 'right', lx: target.x, ly: target.y };
    game.blinkHeld = true;
    game.blinkShowingOriginal = true;
    const hintTarget = game.layout.diffs.filter((d) => !d.found)[2] || target;
    game.hintPulse = { diff: hintTarget, until: 9999 };
    say('Twin loupe on both pictures, blink flashing, hint pulsing.', 'point', 999);
  } else if (shotMode === 'ledger') {
    startScene(sceneByIndex(0));
    game.screen = 'ledger';
  } else {
    startMode(game.mode);
  }
  requestAnimationFrame(frame);
}

// a small handle for automated play-testing (clicks, blink, loupe, hints)
window.__glasshouse = {
  snapshot() {
    return {
      screen: game.screen, overlay: game.overlay, mode: game.mode,
      scene: game.scene?.name, diffs: game.layout?.diffs.length,
      remaining: game.layout ? remainingCount(game.layout.diffs) : null,
      score: game.score, streak: game.streak, mistakes: game.mistakes,
      hints: game.hintsUsed, blinkHeld: game.blinkHeld, loupeOn: game.loupeOn,
      unfound: game.layout ? game.layout.diffs.filter((d) => !d.found).map((d) => ({ x: d.x, y: d.y, kind: d.kind })) : [],
      panel: { leftX: LEFT_X, rightX: RIGHT_X, y: PANEL_Y, w: PANEL_W, h: PANEL_H },
    };
  },
};

boot();
