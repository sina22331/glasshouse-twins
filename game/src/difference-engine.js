// difference-engine.js — grows a scene layout, scripts its twin's mutations, and
// answers the three questions play depends on: where are the differences, did that
// click find one, and what changed there. Mutations are fair by design: colour,
// pattern, count, presence, facing, size, light and number — never a single pixel.

import { paintBackdrop, paintElement, seededRandom } from './garden-painter.js';

export const PANEL_W = 596;
export const PANEL_H = 560;

const BLOOM_SETS = {
  orchid: ['#e5638c', '#b565d8', '#f6f0e6', '#ff8fab', '#f4b942'],
  rose: ['#d94f70', '#e5638c', '#f6bd60', '#fff1f2', '#c9184a'],
  tulip: ['#ef476f', '#ffd166', '#f78c6b', '#c77dff', '#fff3d0'],
  hydrangea: ['#7d7fc4', '#ef7aa5', '#90c9e8', '#b565d8', '#f6f0e6'],
  lily: ['#ef7aa5', '#f6f0e6', '#f4b942', '#e5638c'],
  pot: ['#e5638c', '#f4b942', '#7d7fc4', '#ef476f'],
  butterfly: ['#f4b942', '#7d7fc4', '#ef7aa5', '#5ec8d8', '#f78c6b'],
  bird: ['#4a7ca5', '#e4572e', '#7fb069', '#b565d8'],
  mushroom: ['#d94f70', '#e4572e', '#b565d8', '#4a7ca5'],
  cactus: ['#4c956c', '#35705a', '#5a9367'],
  succulent: ['#7fb069', '#5ec8b8', '#a7c957', '#90c9a3'],
  can: ['#4c956c', '#d94f70', '#4a7ca5', '#e9c46a'],
  bench: ['#d94f70', '#4a7ca5', '#e9c46a', '#7fb069'],
  lantern: ['#e4572e', '#d94f70', '#f4b942'],
  stone: ['#e4572e', '#c9a24b', '#7d7fc4'],
  sign: ['#2e6b45', '#b03a48', '#3d5a80'],
  basket: ['#e5638c', '#f4b942', '#ef476f', '#b565d8'],
};

const MUTATIONS_BY_TYPE = {
  orchid: ['recolor', 'pattern', 'count', 'vanish'],
  palm: ['count', 'recolor', 'flip'],
  fern: ['count', 'vanish', 'resize'],
  cactus: ['count', 'pattern', 'recolor2'],
  lily: ['count', 'recolor', 'vanish'],
  rose: ['recolor', 'count', 'vanish'],
  bamboo: ['count', 'resize', 'vanish'],
  tulip: ['recolor', 'pattern', 'count'],
  hydrangea: ['recolor', 'count', 'vanish'],
  succulent: ['recolor', 'vanish', 'resize'],
  pot: ['recolor', 'count', 'pattern'],
  lantern: ['lit', 'recolor', 'vanish'],
  bench: ['recolor', 'pattern'],
  sign: ['digit', 'recolor'],
  can: ['recolor', 'flip'],
  butterfly: ['recolor', 'flip', 'vanish'],
  bird: ['recolor', 'flip', 'vanish'],
  mushroom: ['count', 'pattern', 'recolor'],
  stone: ['lit', 'recolor'],
  basket: ['recolor', 'count', 'pattern', 'vanish'],
  fountain: ['count', 'recolor'],
  statue: ['recolor', 'pattern', 'recolor2'],
  bridge: ['recolor', 'pattern'],
  trellis: ['count', 'recolor', 'pattern'],
  steps: ['recolor', 'pattern'],
};

const KIND_LABELS = {
  recolor: 'changed colour', recolor2: 'changed colour', pattern: 'changed its pattern',
  count: 'grew or shrank its count', vanish: 'vanished', extra: 'appeared from nowhere',
  flip: 'turned to face the other way', resize: 'changed size', lit: 'lit up — or went dark',
  digit: 'changed its number',
};

const TYPE_NAMES = {
  orchid: 'orchid spray', palm: 'palm', fern: 'fern', cactus: 'cactus', lily: 'lily pads',
  rose: 'rose bush', bamboo: 'bamboo', tulip: 'tulips', hydrangea: 'hydrangea',
  succulent: 'succulents', pot: 'potted plant', lantern: 'hanging lantern', bench: 'bench',
  sign: 'number sign', can: 'watering can', butterfly: 'butterfly', bird: 'garden bird',
  mushroom: 'mushrooms', stone: 'stone lantern', basket: 'hanging basket', fountain: 'fountain', statue: 'statue',
  bridge: 'arched bridge', trellis: 'trellis arch', steps: 'stone steps',
};

function pickWeighted(rng, weights) {
  const entries = Object.entries(weights);
  let total = 0; for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [type, w] of entries) { roll -= w; if (roll <= 0) return type; }
  return entries[0][0];
}

// Only creatures and a few plants may face the other way. Anything carrying
// lettering or a built shape (the number sign above all) always faces front,
// so digits and GLASSHOUSE never render mirrored.
const FLIPPABLE_TYPES = new Set(['bird', 'butterfly', 'can', 'palm', 'fern', 'bamboo', 'cactus']);

function makeElement(rng, scene, type, x, y, s) {
  const set = BLOOM_SETS[type] || [scene.palette.accent, scene.palette.accent2];
  const color = set[Math.floor(rng() * set.length)];
  let color2 = set[Math.floor(rng() * set.length)];
  if (color2 === color) color2 = scene.palette.accent2;
  return {
    type, x, y, s, flip: rng() > 0.72 && FLIPPABLE_TYPES.has(type), seed: Math.floor(rng() * 1e9),
    color, color2, lit: rng() > 0.35, digit: 2 + Math.floor(rng() * 8),
    pattern: rng() > 0.62 ? 1 : 0,
    count: { orchid: 5, palm: 8, fern: 9, cactus: 3, lily: 4, rose: 7, bamboo: 5, tulip: 6, hydrangea: 5, pot: 4, mushroom: 3, basket: 5, fountain: 6, trellis: 9 }[type] || 5,
    onlyTwin: false, diff: null,
  };
}

// Lay out a dense, layered composition: hanging lanterns and birds above, the
// centrepiece feature, three flora rows, then foreground props along the path.
export function buildSceneLayout(scene) {
  const rng = seededRandom(scene.seed);
  const elements = [];
  const add = (type, x, y, s) => { const el = makeElement(rng, scene, type, x, y, s); elements.push(el); return el; };

  // centrepiece feature — some houses push it off-centre so no two silhouettes match
  const featureY = scene.feature === 'bridge' ? 452 : 438;
  add(scene.feature, PANEL_W / 2 + (scene.featureShift || 0) + (rng() - 0.5) * 16, featureY,
    1.02 + ((scene.id % 3) - 1) * 0.07);

  // back flora row, tucked against the hedge
  for (let i = 0; i < 7; i++) {
    const x = 44 + i * 85 + (rng() - 0.5) * 26;
    if (Math.abs(x - PANEL_W / 2) < 74) continue;
    add(pickWeighted(rng, scene.flora), x, 392 + (rng() - 0.5) * 14, 0.72 + rng() * 0.16);
  }
  // middle flora row
  for (let i = 0; i < 8; i++) {
    const x = 36 + i * 76 + (rng() - 0.5) * 30;
    if (Math.abs(x - PANEL_W / 2) < 96 && scene.ground !== 'pond') continue;
    add(pickWeighted(rng, scene.flora), x, 466 + (rng() - 0.5) * 18, 0.88 + rng() * 0.2);
  }
  // front flora row, big and near
  for (const x of [52, 138, 458, 544]) {
    add(pickWeighted(rng, scene.flora), x + (rng() - 0.5) * 22, 532 + (rng() - 0.5) * 10, 1.08 + rng() * 0.22);
  }
  if (scene.ground === 'pond') {
    for (let i = 0; i < 4; i++) add('lily', 84 + i * 142 + (rng() - 0.5) * 36, 486 + (i % 2) * 44, 0.95);
  }
  // hanging lanterns across the roof
  const lanternCount = 3 + Math.floor(rng() * 2);
  for (let i = 0; i < lanternCount; i++) {
    add('lantern', 78 + i * ((PANEL_W - 156) / Math.max(1, lanternCount - 1)) + (rng() - 0.5) * 30, 128 + (rng() - 0.5) * 36, 0.92);
  }
  // hanging baskets filling the upper-middle air
  add('basket', 118 + rng() * 36, 252 + (rng() - 0.5) * 22, 0.95);
  add('basket', PANEL_W - 118 - rng() * 36, 238 + (rng() - 0.5) * 22, 0.88);
  // wildlife and foreground props
  add('bird', 96 + rng() * 70, 196 + rng() * 30, 0.95);
  add('bird', PANEL_W - 96 - rng() * 70, 176 + rng() * 34, 0.85);
  add('butterfly', 150 + rng() * 90, 330 + rng() * 40, 0.95);
  add('butterfly', PANEL_W - 150 - rng() * 90, 318 + rng() * 44, 0.88);
  add('bench', rng() > 0.5 ? 108 : PANEL_W - 108, 512, 0.92);
  add('sign', rng() > 0.5 ? PANEL_W - 84 : 84, 492, 0.95);
  add('can', 196 + rng() * 40, 540, 0.9);
  add('stone', PANEL_W - 196 - rng() * 36, 528, 0.92);
  add('mushroom', 66 + rng() * 30, 548, 0.9);
  add('mushroom', PANEL_W - 66 - rng() * 30, 544, 0.82);
  add('pot', 168 + rng() * 26, 548, 0.86);
  add('pot', PANEL_W - 168 - rng() * 26, 550, 0.8);

  const diffs = scriptDifferences(rng, scene, elements);
  // paint order: high (far) first, low (near) last; lanterns and birds keep their layer
  elements.sort((a, b) => a.y - b.y);
  return { elements, diffs };
}

function scriptDifferences(rng, scene, elements) {
  const candidates = elements.filter((el) => MUTATIONS_BY_TYPE[el.type]);
  // shuffle, then greedily keep well-spread spots so finds reward a full scan
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const chosen = [];
  const usedKinds = new Map();
  const claim = (el) => {
    const kinds = MUTATIONS_BY_TYPE[el.type];
    // lantern light is a lovely tell but an easy one, so it counts double in the
    // balancing and the subtler mutations get their share of the hunt
    const weight = (k) => (usedKinds.get(k) || 0) * (k === 'lit' ? 2.2 : 1);
    const kind = kinds.slice().sort((a, b) => weight(a) - weight(b))[0];
    usedKinds.set(kind, (usedKinds.get(kind) || 0) + 1);
    el.diff = { kind };
    chosen.push(el);
  };
  // guaranteed storytellers first: the centrepiece and the number sign always
  // carry a difference, so every house has a landmark tell and a digit to check
  for (const el of candidates) {
    if (['fountain', 'statue', 'bridge', 'trellis', 'steps', 'sign'].includes(el.type) && !el.diff) claim(el);
  }
  for (const minGap of [104, 84, 64, 0]) {
    for (const el of candidates) {
      if (chosen.length >= scene.diffs - 1) break; // one slot reserved for an "extra"
      if (el.diff) continue;
      if (chosen.some((c) => Math.hypot(c.x - el.x, c.y - el.y) < minGap)) continue;
      claim(el);
    }
    if (chosen.length >= scene.diffs - 1) break;
  }
  // the extra: something that exists only in the twin, in a gap the scan must catch
  const extraTypes = ['butterfly', 'mushroom', 'pot', 'lantern'];
  const extraType = extraTypes[Math.floor(rng() * extraTypes.length)];
  let extra = null;
  for (let tries = 0; tries < 160 && !extra; tries++) {
    const x = 70 + rng() * (PANEL_W - 140);
    const y = extraType === 'lantern' ? 120 + rng() * 50 : 430 + rng() * 100;
    const minGap = tries < 50 ? 92 : tries < 100 ? 68 : 44;
    if (chosen.some((c) => Math.hypot(c.x - x, c.y - y) < minGap)) continue;
    extra = makeElement(rng, scene, extraType, x, y, 0.9);
    extra.onlyTwin = true;
    extra.diff = { kind: 'extra' };
    elements.push(extra);
    chosen.push(extra);
  }
  return chosen.map((el, i) => ({
    id: i, element: el, kind: el.diff.kind,
    x: el.x, y: el.y - (el.type === 'lantern' ? 6 : 34 * el.s),
    r: Math.max(30, 44 * el.s),
    label: `The ${TYPE_NAMES[el.type]} ${KIND_LABELS[el.diff.kind]}`,
    found: false,
  }));
}

// Resolve how an element looks in the twin picture (null = it vanished).
export function twinVariant(el) {
  if (!el.diff) return el;
  const kind = el.diff.kind;
  if (kind === 'vanish') return null;
  const v = { ...el };
  const set = BLOOM_SETS[el.type] || ['#e5638c', '#f4b942', '#7d7fc4'];
  const other = set.find((c) => c !== el.color) || '#f4b942';
  const other2 = set.find((c) => c !== el.color2 && c !== other) || '#e5638c';
  if (kind === 'recolor') v.color = other;
  else if (kind === 'recolor2') v.color2 = other2;
  else if (kind === 'pattern') v.pattern = el.pattern === 1 ? 2 : 1;
  else if (kind === 'count') v.count = Math.max(2, el.count + (el.seed % 2 ? 2 : -2));
  else if (kind === 'flip') v.flip = !el.flip;
  else if (kind === 'resize') v.s = el.s * (el.seed % 2 ? 1.34 : 0.7);
  else if (kind === 'lit') v.lit = !el.lit;
  else if (kind === 'digit') v.digit = ((el.digit + 3) % 9) + 1;
  return v;
}

// Render both pictures offscreen at 2x so the twin loupe stays crisp.
export function renderTwinPanels(scene, layout, scale = 2) {
  const render = (twin) => {
    const canvas = document.createElement('canvas');
    canvas.width = PANEL_W * scale; canvas.height = PANEL_H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    paintBackdrop(ctx, scene, PANEL_W, PANEL_H);
    for (const el of layout.elements) {
      if (el.onlyTwin && !twin) continue;
      const drawn = twin ? twinVariant(el) : el;
      if (drawn) paintElement(ctx, scene, drawn);
    }
    // warm dusk vignette, identical on both
    const vig = ctx.createRadialGradient(PANEL_W / 2, PANEL_H * 0.44, PANEL_H * 0.34, PANEL_W / 2, PANEL_H * 0.5, PANEL_H * 0.86);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(24,18,8,0.30)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    return canvas;
  };
  return { left: render(false), right: render(true) };
}

export function hitTestDifference(diffs, x, y) {
  let best = null, bestDist = Infinity;
  for (const d of diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist < d.r && dist < bestDist) { best = d; bestDist = dist; }
  }
  return best;
}

export function remainingCount(diffs) {
  return diffs.filter((d) => !d.found).length;
}
