// garden-painter.js — every pixel is grown, none is loaded.
// Procedural painting for the glasshouse backdrop (dome ribs, glass light, hedges,
// paths and ponds), twenty-odd plant and prop painters, and Wren the gardener.
// Each element carries its own seed, so the left picture and its twin grow identical
// leaves — only the scripted mutations differ.

export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function leafBlade(ctx, x, y, len, ang, wid, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  ctx.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,20,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -len * 0.92); ctx.stroke();
  ctx.restore();
}

function petalBloom(ctx, x, y, r, color, centre, petals = 6, pattern = 0) {
  ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < petals; i++) {
    ctx.save(); ctx.rotate((i / petals) * Math.PI * 2);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.46, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    if (pattern === 1) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(0, -r * 0.95, r * 0.16, r * 0.3, 0, 0, Math.PI * 2); ctx.fill(); }
    if (pattern === 2) { ctx.fillStyle = 'rgba(60,20,40,0.55)'; ctx.beginPath(); ctx.arc(0, -r * 0.8, r * 0.13, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  ctx.fillStyle = centre;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(-r * 0.1, -r * 0.1, r * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function bushBlob(ctx, x, y, r, dark, mid, light, rng, speckles = 26) {
  for (const [rr, col] of [[r, dark], [r * 0.82, mid], [r * 0.58, light]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const wob = rr * (0.86 + rng() * 0.24);
      const px = x + Math.cos(a) * wob, py = y + Math.sin(a) * wob * 0.78;
      if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(x + Math.cos(a - 0.3) * rr, y + Math.sin(a - 0.3) * rr * 0.8, px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < speckles; i++) {
    const a = rng() * Math.PI * 2, d = rng() * r * 0.85;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,230,0.20)' : 'rgba(8,32,20,0.28)';
    ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, 3.4, 2, a, 0, Math.PI * 2); ctx.fill();
  }
}

function terracottaPot(ctx, x, y, w, h, band) {
  ctx.fillStyle = '#a85b38';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.36, y + h); ctx.lineTo(x - w * 0.36, y + h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c06a40'; ctx.fillRect(x - w / 2 - 2, y - 6, w + 4, 9);
  ctx.fillStyle = band; ctx.fillRect(x - w * 0.44, y + h * 0.42, w * 0.88, 5);
  ctx.fillStyle = 'rgba(70,30,15,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y - 4, w * 0.46, 4, 0, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------- backdrop

export function paintBackdrop(ctx, scene, W, H) {
  const p = scene.palette;
  const rng = seededRandom(scene.seed * 31 + 7);
  const horizon = H * 0.63;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, p.skyTop); sky.addColorStop(0.55, p.skyMid); sky.addColorStop(1, p.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 2);

  // low sun and its halo, parked upper-left in every house
  const sun = ctx.createRadialGradient(W * 0.24, H * 0.2, 6, W * 0.24, H * 0.2, W * 0.42);
  sun.addColorStop(0, 'rgba(255,236,190,0.95)'); sun.addColorStop(0.18, 'rgba(255,214,140,0.55)'); sun.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, horizon);
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath(); ctx.arc(W * 0.24, H * 0.2, 21, 0, Math.PI * 2); ctx.fill();

  if (scene.night) {
    // the Night Garden trades its sun for a crescent moon and early stars
    ctx.fillStyle = 'rgba(240,246,255,0.9)';
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.35 + rng() * 0.65;
      ctx.beginPath(); ctx.arc(rng() * W, rng() * horizon * 0.72, rng() * 1.7 + 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const moonGlow = ctx.createRadialGradient(W * 0.78, H * 0.16, 8, W * 0.78, H * 0.16, 120);
    moonGlow.addColorStop(0, 'rgba(220,232,255,0.55)'); moonGlow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = moonGlow; ctx.fillRect(0, 0, W, horizon);
    ctx.fillStyle = '#eef2fa';
    ctx.beginPath(); ctx.arc(W * 0.78, H * 0.16, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.skyMid;
    ctx.beginPath(); ctx.arc(W * 0.78 + 15, H * 0.16 - 8, 23, 0, Math.PI * 2); ctx.fill();
  }

  // distant garden silhouette behind the glass
  ctx.fillStyle = 'rgba(18,48,38,0.5)';
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 28) ctx.lineTo(x, horizon - 26 - Math.sin(x * 0.02 + scene.id) * 20 - rng() * 14);
  ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) { // far palm crowns
    const x = 30 + rng() * (W - 60), y = horizon - 52 - rng() * 40;
    ctx.strokeStyle = 'rgba(18,48,38,0.55)'; ctx.lineWidth = 3;
    for (let f = 0; f < 6; f++) {
      const a = -Math.PI / 2 + (f - 2.5) * 0.42;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26 - 6, x + Math.cos(a) * 44, y + Math.sin(a) * 40 + 12);
      ctx.stroke();
    }
  }

  paintGlassArchitecture(ctx, scene, W, H, horizon, rng);

  // hedge band along the horizon
  for (let x = -10; x < W + 20; x += 34) {
    bushBlob(ctx, x + rng() * 10, horizon - 4 + rng() * 8, 30 + rng() * 12, p.leafDark, shade(p.leafMid, -14), p.leafMid, rng, 14);
  }

  paintGround(ctx, scene, W, H, horizon, rng);

  // god-rays through the panes
  ctx.save(); ctx.globalCompositeOperation = 'overlay';
  for (let i = 0; i < 4; i++) {
    const x = W * (0.12 + i * 0.24);
    const ray = ctx.createLinearGradient(x, 0, x + 130, H);
    ray.addColorStop(0, 'rgba(255,226,160,0.35)'); ray.addColorStop(1, 'rgba(255,226,160,0)');
    ctx.fillStyle = ray;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 52, 0); ctx.lineTo(x + 210, H); ctx.lineTo(x + 90, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function paintGlassArchitecture(ctx, scene, W, H, horizon, rng) {
  const p = scene.palette;
  ctx.save();
  ctx.strokeStyle = 'rgba(24,52,44,0.75)';
  ctx.fillStyle = 'rgba(230,244,232,0.10)';
  if (scene.arch === 'dome') {
    for (let i = 0; i < 7; i++) {
      const t = i / 6, cx = W / 2, rx = W * (0.52 - Math.abs(t - 0.5) * 0.55), ry = horizon * (0.98 - Math.abs(t - 0.5) * 0.5);
      ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
      ctx.beginPath(); ctx.ellipse(cx, horizon + 6, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const y = horizon - (i + 1) * horizon * 0.17;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6, y + 30); ctx.quadraticCurveTo(W / 2, y - 34, W - 6, y + 30); ctx.stroke();
    }
    // finial
    ctx.fillStyle = '#c9a24b';
    ctx.beginPath(); ctx.arc(W / 2, horizon - horizon * 0.98 - 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(W / 2 - 2, horizon - horizon * 0.98 - 26, 4, 20);
  } else if (scene.arch === 'gothic') {
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * (W / 5);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - W / 11, horizon); ctx.lineTo(x - W / 11, H * 0.3);
      ctx.quadraticCurveTo(x - W / 11, H * 0.08, x, H * 0.045);
      ctx.quadraticCurveTo(x + W / 11, H * 0.08, x + W / 11, H * 0.3);
      ctx.lineTo(x + W / 11, horizon); ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, H * 0.045); ctx.lineTo(x, horizon); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, H * 0.2, 15, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (scene.arch === 'tunnel') {
    for (let i = 0; i < 6; i++) {
      const inset = i * W * 0.075, top = i * H * 0.055;
      ctx.lineWidth = i === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(inset, horizon); ctx.lineTo(inset, H * 0.34 + top);
      ctx.quadraticCurveTo(W / 2, -H * 0.06 + top * 1.6, W - inset, H * 0.34 + top);
      ctx.lineTo(W - inset, horizon); ctx.stroke();
    }
  } else if (scene.arch === 'terrace') {
    for (let i = 0; i < 4; i++) {
      const y = H * (0.16 + i * 0.13);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(W / 2, y - 46, W, y); ctx.stroke();
      for (let x = 30; x < W; x += 64) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, horizon); ctx.stroke(); }
    }
  } else { // arched & pavilion share a colonnade of round arches
    const n = scene.arch === 'pavilion' ? 4 : 5;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (W / n), aw = W / n * 0.42;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x - aw, horizon); ctx.lineTo(x - aw, H * 0.34);
      ctx.arc(x, H * 0.34, aw, Math.PI, 0);
      ctx.lineTo(x + aw, horizon); ctx.stroke();
      ctx.fillStyle = 'rgba(240,230,205,0.20)';
      ctx.fillRect(x - aw - 5, horizon - 8, 10, 8); ctx.fillRect(x + aw - 5, horizon - 8, 10, 8);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, H * 0.34 - aw); ctx.lineTo(x, horizon); ctx.stroke();
    }
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, H * 0.1); ctx.quadraticCurveTo(W / 2, H * 0.015, W, H * 0.1); ctx.stroke();
  }
  // bunting swags with string lights, strung across the roof glass
  for (const [x0, x1, sag] of [[-10, W * 0.52, 54], [W * 0.48, W + 10, 62]]) {
    ctx.strokeStyle = 'rgba(30,45,38,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, 26);
    ctx.quadraticCurveTo((x0 + x1) / 2, 26 + sag * 2, x1, 30); ctx.stroke();
    const flagColors = [p.accent, p.accent2, '#f6ecd7', p.leafLight];
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const x = x0 + (x1 - x0) * t;
      const y = (1 - t) * (1 - t) * 26 + 2 * (1 - t) * t * (26 + sag * 2) + t * t * 30;
      ctx.fillStyle = flagColors[i % 4];
      ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y + 2); ctx.lineTo(x, y + 20); ctx.closePath(); ctx.fill();
      const bulbGlow = ctx.createRadialGradient(x, y + 26, 1, x, y + 26, 13);
      bulbGlow.addColorStop(0, 'rgba(255,226,160,0.9)'); bulbGlow.addColorStop(1, 'rgba(255,226,160,0)');
      ctx.fillStyle = bulbGlow;
      ctx.beginPath(); ctx.arc(x, y + 26, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(x, y + 26, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // hanging vines from the roofline
  for (let i = 0; i < 12; i++) {
    const x = 16 + rng() * (W - 32), len = 34 + rng() * 86;
    ctx.strokeStyle = shade(p.leafMid, -10); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, -4);
    ctx.quadraticCurveTo(x + 8 * Math.sin(i * 2.4), len * 0.6, x + 4 * Math.sin(i), len); ctx.stroke();
    for (let j = 1; j <= 4; j++) leafBlade(ctx, x + 4 * Math.sin(i + j), (len / 4.4) * j, 13, (j % 2 ? 0.9 : -0.9), 4.5, j % 2 ? p.leafMid : p.leafLight);
  }
  ctx.restore();
}

function paintGround(ctx, scene, W, H, horizon, rng) {
  const p = scene.palette;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, shade(p.ground, 16)); g.addColorStop(1, shade(p.ground, -34));
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);

  if (scene.ground === 'pond') {
    const pond = ctx.createLinearGradient(0, horizon, 0, H);
    pond.addColorStop(0, '#7fb5a8'); pond.addColorStop(0.4, '#3d7d74'); pond.addColorStop(1, '#26555e');
    ctx.fillStyle = pond; ctx.fillRect(0, horizon + 14, W, H - horizon - 14);
    ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = rng() * W, y = horizon + 30 + rng() * (H - horizon - 44), len = 16 + rng() * 46;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y); ctx.stroke();
    }
    ctx.fillStyle = shade(p.ground, -8); ctx.fillRect(0, horizon, W, 16);
  } else if (scene.ground === 'deck') {
    ctx.fillStyle = '#8a6844'; ctx.fillRect(0, horizon + 8, W, H - horizon - 8);
    for (let y = horizon + 20; y < H; y += 22) {
      ctx.strokeStyle = 'rgba(60,38,20,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      for (let x = (y * 7) % 90; x < W; x += 118) { ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x, y); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(255,220,160,0.14)'; ctx.fillRect(0, horizon + 8, W, 26);
  } else if (scene.ground === 'steps') {
    for (let i = 0; i < 5; i++) {
      const y = horizon + 10 + i * ((H - horizon - 10) / 5);
      ctx.fillStyle = shade(p.path, -i * 9 - 6);
      ctx.fillRect(0, y, W, (H - horizon) / 5);
      ctx.fillStyle = 'rgba(70,55,35,0.4)'; ctx.fillRect(0, y, W, 3);
    }
  } else {
    // central gravel / grass path sweeping to the feature
    ctx.fillStyle = p.path;
    ctx.beginPath();
    ctx.moveTo(W * 0.42, horizon + 6); ctx.lineTo(W * 0.58, horizon + 6);
    ctx.lineTo(W * 0.74, H); ctx.lineTo(W * 0.26, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,95,60,0.25)';
    for (let i = 0; i < 70; i++) {
      const t = rng(), y = horizon + 12 + t * (H - horizon - 16);
      const half = W * (0.07 + t * 0.16);
      ctx.beginPath(); ctx.ellipse(W / 2 + (rng() - 0.5) * 2 * half, y, 2.6 + t * 3, 1.6 + t * 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (scene.ground === 'grass') {
      ctx.strokeStyle = p.leafLight; ctx.lineWidth = 1.6;
      for (let i = 0; i < 130; i++) {
        const x = rng() * W, y = horizon + 16 + rng() * (H - horizon - 20);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2, y - 7, x + 5, y - 10); ctx.stroke();
      }
    }
    if (scene.ground === 'gravel') {
      ctx.fillStyle = 'rgba(90,75,55,0.3)';
      for (let i = 0; i < 160; i++) { ctx.beginPath(); ctx.arc(rng() * W, horizon + 10 + rng() * (H - horizon - 14), 1.8, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  // flower-bed edging stones
  ctx.fillStyle = '#9a8f7a';
  for (let x = 8; x < W; x += 26) {
    ctx.beginPath(); ctx.ellipse(x, horizon + 18 + Math.sin(x * 0.05) * 3, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------------------------------------------------------------- elements
// el: { type, x, y, s, flip, seed, color, color2, lit, digit, pattern, count }

export function paintElement(ctx, scene, el) {
  const p = scene.palette;
  const rng = seededRandom(el.seed);
  ctx.save();
  ctx.translate(el.x, el.y);
  // belt and braces: lettered or built elements never mirror, whatever the layout says
  const mirrored = el.flip && !['sign', 'lantern', 'stone', 'fountain', 'statue', 'bridge', 'trellis', 'steps', 'basket', 'bench'].includes(el.type);
  ctx.scale((mirrored ? -1 : 1) * el.s, el.s);
  // soft contact shadow (not for things that hang or fly)
  if (!['lantern', 'butterfly', 'bird', 'basket'].includes(el.type)) {
    ctx.fillStyle = 'rgba(10,26,18,0.28)';
    ctx.beginPath(); ctx.ellipse(4, 4, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  const painters = {
    orchid: paintOrchidSpray, palm: paintPalmCluster, fern: paintFernFan,
    cactus: paintCactus, lily: paintLilyPad, rose: paintRoseBush,
    bamboo: paintBambooClump, tulip: paintTulipRow, hydrangea: paintHydrangea,
    succulent: paintSucculent, pot: paintPottedPlant, lantern: paintHangingLantern,
    bench: paintGardenBench, sign: paintNumberSign, can: paintWateringCan,
    butterfly: paintPerchedButterfly, bird: paintGardenBird, mushroom: paintMushrooms,
    stone: paintStoneLantern, basket: paintHangingBasket, fountain: paintFountain, statue: paintStatue,
    bridge: paintArchedBridge, trellis: paintTrellisArch, steps: paintStoneSteps,
  };
  (painters[el.type] || paintFernFan)(ctx, p, el, rng);
  ctx.restore();
}

function paintOrchidSpray(ctx, p, el, rng) {
  for (let i = 0; i < 5; i++) leafBlade(ctx, 0, 0, 46 + rng() * 18, (i - 2) * 0.42, 9, i % 2 ? p.leafMid : p.leafDark);
  for (let stem = 0; stem < 2; stem++) {
    const lean = stem === 0 ? -16 : 15;
    ctx.strokeStyle = p.leafDark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(lean * 0.4, -52, lean, -84); ctx.stroke();
    const blooms = el.count || 5;
    for (let i = 0; i < blooms; i++) {
      const t = i / Math.max(1, blooms - 1);
      petalBloom(ctx, lean + Math.sin(t * 2.2 + stem) * 12, -84 + t * 40, 11 - t * 2.5, el.color, el.color2, 5, el.pattern);
    }
  }
  terracottaPot(ctx, 0, 2, 40, 30, el.color2);
}

function paintPalmCluster(ctx, p, el, rng) {
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -70, 22, -128); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,40,22,0.6)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(2 + i * 3.4, -i * 21); ctx.lineTo(12 + i * 3.4, -i * 21 - 4); ctx.stroke(); }
  const fronds = el.count || 8;
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.36 + (rng() - 0.5) * 0.1;
    const len = 74 + rng() * 26;
    ctx.strokeStyle = i % 2 ? p.leafMid : p.leafDark; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(22, -128);
    ctx.quadraticCurveTo(22 + Math.cos(a) * len * 0.6, -128 + Math.sin(a) * len * 0.6 - 12, 22 + Math.cos(a) * len, -128 + Math.sin(a) * len + 26);
    ctx.stroke();
    for (let j = 2; j < 8; j++) {
      const t = j / 8;
      const fx = 22 + Math.cos(a) * len * t, fy = -128 + Math.sin(a) * len * t + 26 * t * t - 12 * t;
      leafBlade(ctx, fx, fy, 17, a + 1.15, 3.4, p.leafLight);
      leafBlade(ctx, fx, fy, 17, a - 1.15 + Math.PI, 3.4, p.leafMid);
    }
  }
  ctx.fillStyle = el.color;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(14 + i * 6, -118 + (i % 2) * 6, 5.5, 0, Math.PI * 2); ctx.fill(); }
  bushBlob(ctx, -6, -2, 26, p.leafDark, p.leafMid, p.leafLight, rng, 16);
}

function paintFernFan(ctx, p, el, rng) {
  const fronds = el.count || 9;
  for (let i = 0; i < fronds; i++) {
    const a = (i - (fronds - 1) / 2) * 0.3;
    const len = 58 + rng() * 26 - Math.abs(i - fronds / 2) * 3;
    ctx.strokeStyle = p.leafDark; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.sin(a) * len * 0.5, -len * 0.75, Math.sin(a) * len, -len * 0.82 + Math.abs(a) * 16);
    ctx.stroke();
    for (let j = 2; j < 9; j++) {
      const t = j / 9;
      const fx = Math.sin(a) * len * t, fy = -len * 0.82 * t + Math.abs(a) * 16 * t * t;
      const ll = 15 * (1 - t * 0.55);
      leafBlade(ctx, fx, fy, ll, a + 1.25, 3, j % 2 ? p.leafLight : p.leafMid);
      leafBlade(ctx, fx, fy, ll, a - 1.25 + Math.PI, 3, p.leafMid);
    }
  }
}

function paintCactus(ctx, p, el, rng) {
  const body = el.color;
  ctx.fillStyle = body;
  const column = (x, y, w, h) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h + w / 2);
    ctx.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,40,26,0.4)'; ctx.lineWidth = 2;
    for (let r = -1; r <= 1; r++) { ctx.beginPath(); ctx.moveTo(x + r * w * 0.28, y - 4); ctx.lineTo(x + r * w * 0.28, y - h + w * 0.5); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,240,0.8)';
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(x + (rng() - 0.5) * w * 0.7, y - rng() * h * 0.9, 1.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = body;
  };
  // arms
  ctx.strokeStyle = body; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -52); ctx.quadraticCurveTo(-34, -52, -34, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -38); ctx.quadraticCurveTo(32, -38, 32, -66); ctx.stroke();
  column(0, 0, 34, 118);
  const blooms = el.count || 3;
  for (let i = 0; i < blooms; i++) petalBloom(ctx, -12 + i * 12, -122 + (i % 2) * 5, 8.5, el.color2, '#fff3d0', 7, el.pattern);
  ctx.fillStyle = '#cbb27f';
  ctx.beginPath(); ctx.ellipse(0, 3, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
}

function paintLilyPad(ctx, p, el, rng) {
  ctx.strokeStyle = 'rgba(220,245,230,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 2, 52, 13, 0, 0, Math.PI * 2); ctx.stroke();
  const pads = el.count || 4;
  for (let i = 0; i < pads; i++) {
    const x = (i - (pads - 1) / 2) * 30 + (rng() - 0.5) * 8, y = (rng() - 0.5) * 12;
    ctx.fillStyle = i % 2 ? p.leafMid : shade(p.leafMid, 18);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 21 - (i % 3) * 3, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,40,26,0.35)'; ctx.lineWidth = 1.4;
    for (let v = 0; v < 5; v++) { const a = 0.8 + v * 1.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17); ctx.stroke(); }
  }
  petalBloom(ctx, 6, -12, 13, el.color, el.color2, 8, el.pattern);
  ctx.fillStyle = el.color2;
  ctx.beginPath(); ctx.ellipse(-26, -8, 5, 9, -0.3, 0, Math.PI * 2); ctx.fill();
}

function paintRoseBush(ctx, p, el, rng) {
  bushBlob(ctx, 0, -26, 44, p.leafDark, p.leafMid, p.leafLight, rng, 34);
  const blooms = el.count || 7;
  for (let i = 0; i < blooms; i++) {
    const a = rng() * Math.PI * 2, d = 12 + rng() * 30;
    const x = Math.cos(a) * d, y = -26 + Math.sin(a) * d * 0.72;
    ctx.fillStyle = el.color;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = shade(el.color.startsWith('#') ? el.color : '#d94f70', -46); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 5.6, rng() * 3, rng() * 3 + 4.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 2.6, rng() * 3, rng() * 3 + 4.6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(x - 3, y - 3, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

function paintBambooClump(ctx, p, el, rng) {
  const stalks = el.count || 5;
  for (let i = 0; i < stalks; i++) {
    const x = (i - (stalks - 1) / 2) * 15 + (rng() - 0.5) * 5;
    const h = 128 + rng() * 44 - Math.abs(i - stalks / 2) * 9;
    ctx.fillStyle = i % 2 ? '#7fa653' : '#94bc62';
    ctx.fillRect(x - 4.5, -h, 9, h);
    ctx.fillStyle = 'rgba(40,70,30,0.65)';
    for (let y = -h + 26; y < -6; y += 30) ctx.fillRect(x - 5.5, y, 11, 3.4);
    ctx.fillStyle = 'rgba(255,255,230,0.35)'; ctx.fillRect(x - 3, -h, 2.4, h);
    for (let j = 0; j < 5; j++) {
      leafBlade(ctx, x, -h + 8 + j * 17, 30 - j * 2, (j % 2 ? 1.15 : -1.15) + (rng() - 0.5) * 0.3, 4.4, j % 2 ? p.leafLight : p.leafMid);
    }
  }
  bushBlob(ctx, 0, -2, 28, p.leafDark, p.leafMid, p.leafLight, rng, 16);
}

function paintTulipRow(ctx, p, el, rng) {
  const blooms = el.count || 6;
  for (let i = 0; i < blooms; i++) {
    const x = (i - (blooms - 1) / 2) * 17, h = 44 + rng() * 16;
    leafBlade(ctx, x, 0, 34, -0.5, 6, p.leafMid);
    leafBlade(ctx, x, 0, 38, 0.55, 6, p.leafDark);
    ctx.strokeStyle = p.leafDark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 3, -h * 0.6, x, -h); ctx.stroke();
    ctx.fillStyle = i % 2 ? el.color : el.color2;
    ctx.beginPath();
    ctx.moveTo(x - 9, -h); ctx.quadraticCurveTo(x - 10, -h - 17, x - 4, -h - 20);
    ctx.lineTo(x, -h - 14); ctx.lineTo(x + 4, -h - 20);
    ctx.quadraticCurveTo(x + 10, -h - 17, x + 9, -h);
    ctx.quadraticCurveTo(x, -h + 6, x - 9, -h);
    ctx.fill();
    if (el.pattern === 1) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, -h - 18); ctx.lineTo(x, -h - 2); ctx.stroke(); }
  }
}

function paintHydrangea(ctx, p, el, rng) {
  bushBlob(ctx, 0, -22, 42, p.leafDark, p.leafMid, p.leafLight, rng, 30);
  const heads = el.count || 5;
  for (let i = 0; i < heads; i++) {
    const x = (rng() - 0.5) * 62, y = -44 + rng() * 34;
    for (let j = 0; j < 13; j++) {
      const a = rng() * Math.PI * 2, d = rng() * 12;
      ctx.fillStyle = j % 3 === 0 ? el.color2 : el.color;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 5.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function paintSucculent(ctx, p, el, rng) {
  const rosette = (x, y, r, col) => {
    for (let ring = 3; ring >= 1; ring--) {
      const n = ring * 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.4;
        leafBlade(ctx, x + Math.cos(a) * r * ring * 0.24, y + Math.sin(a) * r * ring * 0.16, r * ring * 0.42, a + Math.PI / 2, r * 0.2, ring % 2 ? col : shade(col.startsWith('#') ? col : '#7fb069', 26));
      }
    }
    ctx.fillStyle = el.color2;
    ctx.beginPath(); ctx.arc(x, y - 2, r * 0.2, 0, Math.PI * 2); ctx.fill();
  };
  rosette(-20, -6, 24, el.color);
  rosette(16, -12, 30, el.color);
  rosette(34, -2, 17, shade(el.color.startsWith('#') ? el.color : '#7fb069', -18));
  terracottaPot(ctx, 4, 4, 66, 26, el.color2);
}

function paintPottedPlant(ctx, p, el, rng) {
  for (let i = 0; i < 7; i++) leafBlade(ctx, 0, -24, 52 + rng() * 22, (i - 3) * 0.34, 8, i % 2 ? p.leafMid : p.leafLight);
  const blooms = el.count || 4;
  for (let i = 0; i < blooms; i++) petalBloom(ctx, (rng() - 0.5) * 52, -58 - rng() * 26, 9.5, el.color, el.color2, 6, el.pattern);
  terracottaPot(ctx, 0, -22, 52, 40, el.color);
}

function paintHangingLantern(ctx, p, el) {
  ctx.strokeStyle = 'rgba(30,45,38,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -22); ctx.stroke();
  if (el.lit) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8a6a2f';
  ctx.beginPath(); ctx.moveTo(-13, -20); ctx.lineTo(13, -20); ctx.lineTo(7, -30); ctx.lineTo(-7, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = el.lit ? '#ffd98a' : '#b9c4bb';
  ctx.beginPath();
  ctx.moveTo(-12, -20); ctx.lineTo(12, -20); ctx.lineTo(15, 12); ctx.quadraticCurveTo(0, 22, -15, 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d5324'; ctx.lineWidth = 2.4;
  for (const x of [-12, -6, 0, 6, 12]) { ctx.beginPath(); ctx.moveTo(x * 0.8, -20); ctx.lineTo(x, 14); ctx.stroke(); }
  ctx.fillStyle = el.color;
  ctx.beginPath(); ctx.arc(0, 24, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = el.color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, 42); ctx.stroke();
}

function paintHangingBasket(ctx, p, el, rng) {
  ctx.strokeStyle = 'rgba(30,45,38,0.85)'; ctx.lineWidth = 2.2;
  for (const sx of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(sx, -14); ctx.stroke(); }
  // trailing vines spilling over the rim
  for (let i = 0; i < 7; i++) {
    const x = -28 + i * 9.5, len = 30 + rng() * 34;
    ctx.strokeStyle = p.leafMid; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, -12);
    ctx.quadraticCurveTo(x + (rng() - 0.5) * 14, len * 0.5, x + (rng() - 0.5) * 10, len);
    ctx.stroke();
    for (let j = 1; j <= 3; j++) leafBlade(ctx, x + (rng() - 0.5) * 8, (len / 3.4) * j, 12, (j % 2 ? 1 : -1), 4, j % 2 ? p.leafLight : p.leafMid);
  }
  bushBlob(ctx, 0, -22, 30, p.leafDark, p.leafMid, p.leafLight, rng, 20);
  const blooms = el.count || 5;
  for (let i = 0; i < blooms; i++) {
    petalBloom(ctx, (rng() - 0.5) * 48, -34 + rng() * 22, 8.5, i % 2 ? el.color : el.color2, '#fff3d0', 6, el.pattern);
  }
  // woven basket bowl
  ctx.fillStyle = '#8a6844';
  ctx.beginPath(); ctx.moveTo(-32, -14); ctx.quadraticCurveTo(0, 22, 32, -14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,25,0.65)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 13, -13); ctx.quadraticCurveTo(i * 9, 4, i * 5, 13); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.quadraticCurveTo(0, 12, 30, -6); ctx.stroke();
  ctx.fillStyle = '#a07a4e'; ctx.fillRect(-34, -19, 68, 7);
}

function paintGardenBench(ctx, p, el) {
  ctx.fillStyle = '#6d4c2f';
  for (let i = 0; i < 3; i++) ctx.fillRect(-46, -52 + i * 13, 92, 8);
  ctx.fillRect(-48, -14, 96, 9);
  ctx.fillStyle = el.color; // cushion
  ctx.beginPath(); ctx.roundRect(-40, -24, 80, 12, 6); ctx.fill();
  if (el.pattern === 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let x = -34; x < 40; x += 14) ctx.fillRect(x, -24, 6, 12);
  }
  ctx.strokeStyle = '#3d5a4a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const sx of [-42, 42]) {
    ctx.beginPath(); ctx.moveTo(sx, -56); ctx.lineTo(sx, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx, -30); ctx.quadraticCurveTo(sx + (sx < 0 ? -8 : 8), -26, sx + (sx < 0 ? -6 : 6), -14); ctx.stroke();
  }
  // a forgotten book on the bench
  ctx.fillStyle = el.color2;
  ctx.save(); ctx.translate(24, -28); ctx.rotate(-0.16); ctx.fillRect(-9, -4, 18, 7); ctx.fillStyle = '#f6ecd7'; ctx.fillRect(-7, -3, 14, 4); ctx.restore();
}

function paintNumberSign(ctx, p, el) {
  ctx.fillStyle = '#6d4c2f'; ctx.fillRect(-3.5, -44, 7, 46);
  ctx.fillStyle = '#f0e2c0';
  ctx.beginPath(); ctx.roundRect(-30, -78, 60, 38, 7); ctx.fill();
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = el.color;
  ctx.font = 'bold 25px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(el.digit ?? 7), 0, -58);
  ctx.font = '8px Georgia, serif'; ctx.fillStyle = '#6d5324';
  ctx.fillText('GLASSHOUSE', 0, -44.5);
  leafBlade(ctx, -26, 0, 26, -0.7, 5, p.leafMid);
  leafBlade(ctx, 26, 0, 24, 0.7, 5, p.leafDark);
}

function paintWateringCan(ctx, p, el) {
  ctx.fillStyle = el.color;
  ctx.beginPath(); ctx.roundRect(-24, -34, 48, 36, 7); ctx.fill();
  ctx.fillStyle = shade(el.color.startsWith('#') ? el.color : '#4c956c', -30);
  ctx.fillRect(-24, -16, 48, 5);
  ctx.strokeStyle = el.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -26); ctx.quadraticCurveTo(-46, -34, -52, -52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(22, -30); ctx.quadraticCurveTo(42, -40, 38, -14); ctx.stroke();
  ctx.fillStyle = el.color2;
  ctx.beginPath(); ctx.ellipse(-54, -54, 9, 6, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,235,0.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-58 + i * 4, -48); ctx.lineTo(-64 + i * 6, -26); ctx.stroke(); }
  petalBloom(ctx, 0, -18, 8, '#f6ecd7', el.color2, 6, 0);
}

export function paintButterflyAt(ctx, x, y, s, flap, color, color2) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side * (0.35 + flap * 0.65), 1);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(13, -7, 14, 9, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11, 7, 11, 7.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color2;
    ctx.beginPath(); ctx.arc(16, -8, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 7, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#33302a';
  ctx.beginPath(); ctx.ellipse(0, 0, 3, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33302a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(-7, -19, -11, -20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(7, -19, 11, -20); ctx.stroke();
  ctx.restore();
}

function paintPerchedButterfly(ctx, p, el) {
  leafBlade(ctx, 0, 6, 30, 0.4, 8, p.leafMid);
  paintButterflyAt(ctx, 0, -12, 1.05, 0.85, el.color, el.color2);
}

function paintGardenBird(ctx, p, el) {
  ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-34, 8); ctx.quadraticCurveTo(0, -2, 36, 4); ctx.stroke();
  leafBlade(ctx, -30, 4, 22, -1.1, 5, p.leafMid);
  leafBlade(ctx, 32, 2, 20, 1.2, 5, p.leafDark);
  ctx.fillStyle = el.color; // body
  ctx.beginPath(); ctx.ellipse(0, -16, 19, 14, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6ecd7'; // breast
  ctx.beginPath(); ctx.ellipse(8, -11, 11, 9, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = el.color2; // wing
  ctx.beginPath(); ctx.ellipse(-5, -18, 13, 7.5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,30,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-14, -22); ctx.quadraticCurveTo(-4, -16, 5, -14); ctx.stroke();
  ctx.fillStyle = el.color; // head + crest
  ctx.beginPath(); ctx.arc(16, -29, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(11, -38); ctx.quadraticCurveTo(6, -50, 14, -47); ctx.quadraticCurveTo(15, -42, 18, -39); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4b942'; // beak
  ctx.beginPath(); ctx.moveTo(25, -31); ctx.lineTo(37, -27); ctx.lineTo(25, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c2420';
  ctx.beginPath(); ctx.arc(19, -31, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = el.color2; ctx.lineWidth = 6; // tail
  ctx.beginPath(); ctx.moveTo(-16, -10); ctx.quadraticCurveTo(-34, -2, -42, 8); ctx.stroke();
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(2, 3); ctx.moveTo(10, -5); ctx.lineTo(11, 2); ctx.stroke();
}

function paintMushrooms(ctx, p, el, rng) {
  const caps = el.count || 3;
  for (let i = 0; i < caps; i++) {
    const x = (i - (caps - 1) / 2) * 24, h = 20 + rng() * 14, r = 15 + rng() * 7;
    ctx.fillStyle = '#f0e2c0';
    ctx.beginPath(); ctx.moveTo(x - 5, 0); ctx.quadraticCurveTo(x - 4, -h, x, -h); ctx.quadraticCurveTo(x + 4, -h, x + 5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = i % 2 ? el.color2 : el.color;
    ctx.beginPath(); ctx.arc(x, -h, r, Math.PI, 0); ctx.quadraticCurveTo(x, -h + 7, x - r, -h); ctx.fill();
    if (el.pattern !== 2) {
      ctx.fillStyle = 'rgba(255,248,230,0.9)';
      for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.arc(x + (rng() - 0.5) * r * 1.3, -h - rng() * r * 0.62, 2.6, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  for (let i = 0; i < 6; i++) leafBlade(ctx, -30 + i * 12, 2, 16, (i - 2.5) * 0.3, 3.6, p.leafLight);
}

function paintStoneLantern(ctx, p, el) {
  ctx.fillStyle = '#8d9186';
  ctx.fillRect(-7, -34, 14, 36);
  ctx.fillRect(-17, -40, 34, 8);
  ctx.fillStyle = el.lit ? '#ffd98a' : '#6d7268';
  ctx.fillRect(-11, -58, 22, 18);
  if (el.lit) {
    const glow = ctx.createRadialGradient(0, -49, 3, 0, -49, 44);
    glow.addColorStop(0, 'rgba(255,214,130,0.8)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -49, 44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#565b52'; ctx.lineWidth = 2.4; ctx.strokeRect(-11, -58, 22, 18);
  ctx.fillStyle = '#7c8074';
  ctx.beginPath(); ctx.moveTo(-24, -58); ctx.lineTo(24, -58); ctx.lineTo(10, -74); ctx.lineTo(-10, -74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = el.color;
  ctx.beginPath(); ctx.arc(0, -79, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d9186'; ctx.fillRect(-15, 0, 30, 6);
  bushBlob(ctx, -24, -2, 15, p.leafDark, p.leafMid, p.leafLight, seededRandom(el.seed + 3), 8);
}

function paintFountain(ctx, p, el, rng) {
  ctx.fillStyle = '#9db3a8';
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e8f86';
  ctx.beginPath(); ctx.ellipse(0, -3, 64, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(230,248,240,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, -3, 18 + i * 13, 4 + i * 2.6, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#8aa79b';
  ctx.fillRect(-8, -52, 16, 50);
  ctx.beginPath(); ctx.ellipse(0, -52, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-5, -84, 10, 32);
  ctx.beginPath(); ctx.ellipse(0, -84, 20, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = el.color;
  ctx.beginPath(); ctx.arc(0, -96, 8, 0, Math.PI * 2); ctx.fill();
  // falling water arcs
  ctx.strokeStyle = 'rgba(190,228,240,0.9)'; ctx.lineWidth = 2.6;
  const jets = el.count || 6;
  for (let i = 0; i < jets; i++) {
    const side = i % 2 ? 1 : -1, spread = 20 + Math.floor(i / 2) * 15;
    ctx.beginPath(); ctx.moveTo(0, -92);
    ctx.quadraticCurveTo(side * spread * 0.7, -104, side * spread, -52);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 26, -50);
    ctx.quadraticCurveTo(side * 44, -58, side * 56, -8);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,248,255,0.95)';
  for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.arc((rng() - 0.5) * 110, -8 - rng() * 40, 1.9, 0, Math.PI * 2); ctx.fill(); }
  for (const sx of [-66, 66]) { // flanking urns
    terracottaPot(ctx, sx, -16, 30, 24, el.color2);
    bushBlob(ctx, sx, -30, 19, p.leafDark, p.leafMid, p.leafLight, rng, 12);
    petalBloom(ctx, sx - 8, -42, 7.5, el.color2, '#fff3d0', 6, 0);
    petalBloom(ctx, sx + 9, -38, 6.5, el.color, '#fff3d0', 6, 0);
  }
}

function paintStatue(ctx, p, el) {
  ctx.fillStyle = '#a8a294';
  ctx.fillRect(-26, -14, 52, 16);
  ctx.fillRect(-19, -26, 38, 13);
  ctx.fillStyle = '#bcb6a6';
  // robed figure
  ctx.beginPath();
  ctx.moveTo(-15, -26); ctx.quadraticCurveTo(-17, -74, -9, -96);
  ctx.lineTo(9, -96); ctx.quadraticCurveTo(17, -74, 15, -26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,85,70,0.55)'; ctx.lineWidth = 2;
  for (const x of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(x, -88); ctx.quadraticCurveTo(x + 3, -56, x, -30); ctx.stroke(); }
  ctx.fillStyle = '#c9c2b0';
  ctx.beginPath(); ctx.arc(0, -108, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = el.color; // laurel / hat band — a favourite hiding place
  ctx.beginPath(); ctx.ellipse(0, -116, 13, 5.5, 0, Math.PI, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) leafBlade(ctx, -11 + i * 5.5, -117, 11, (i - 2) * 0.5, 3, p.leafMid);
  // raised arm holding a bloom
  ctx.strokeStyle = '#bcb6a6'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -88); ctx.quadraticCurveTo(30, -96, 36, -116); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -88); ctx.quadraticCurveTo(-26, -72, -24, -52); ctx.stroke();
  petalBloom(ctx, 38, -122, 10, el.color2, '#fff3d0', 7, el.pattern);
  bushBlob(ctx, -34, -4, 17, p.leafDark, p.leafMid, p.leafLight, seededRandom(el.seed + 5), 10);
  bushBlob(ctx, 34, -4, 15, p.leafDark, p.leafMid, p.leafLight, seededRandom(el.seed + 9), 10);
}

function paintArchedBridge(ctx, p, el, rng) {
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-86, 0); ctx.quadraticCurveTo(0, -52, 86, 0); ctx.stroke();
  ctx.strokeStyle = '#a06a42'; ctx.lineWidth = 4;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, x = -86 + t * 172, y = -52 * 4 * t * (1 - t) * 0.5 - 2;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y - 30 + Math.abs(t - 0.5) * 18); ctx.stroke();
  }
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-86, -26); ctx.quadraticCurveTo(0, -74, 86, -26); ctx.stroke();
  for (const sx of [-86, 86]) {
    ctx.fillStyle = el.color;
    ctx.beginPath(); ctx.arc(sx, -34, 8, 0, Math.PI * 2); ctx.fill();
    terracottaPot(ctx, sx * 1.06, -14, 28, 22, el.color2);
    bushBlob(ctx, sx * 1.06, -28, 17, p.leafDark, p.leafMid, p.leafLight, rng, 10);
    petalBloom(ctx, sx * 1.06, -42, 8, el.color2, '#fff3d0', 6, el.pattern);
  }
  petalBloom(ctx, 0, -66, 9, el.color, '#fff3d0', 6, el.pattern);
}

function paintTrellisArch(ctx, p, el, rng) {
  ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(-62, -86); ctx.quadraticCurveTo(0, -132, 62, -86); ctx.lineTo(62, 0); ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    const x = -62 + i * 24.8;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, -86 - Math.sin((i / 5) * Math.PI) * 34); ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const y = -i * 28;
    ctx.beginPath(); ctx.moveTo(-62, y); ctx.quadraticCurveTo(0, y - 22, 62, y); ctx.stroke();
  }
  // climbing roses over the lattice
  for (let i = 0; i < 30; i++) {
    const t = rng(), x = -62 + t * 124;
    const topY = -86 - Math.sin(t * Math.PI) * 40;
    const y = topY + rng() * (0 - topY) * 0.85;
    leafBlade(ctx, x, y, 16, rng() * 6.28, 5, rng() > 0.5 ? p.leafMid : p.leafLight);
  }
  const blooms = el.count || 9;
  for (let i = 0; i < blooms; i++) {
    const t = (i + 0.5) / blooms, x = -58 + t * 116;
    const y = -88 - Math.sin(t * Math.PI) * 38 + (rng() - 0.5) * 26;
    petalBloom(ctx, x, y, 9, i % 2 ? el.color : el.color2, '#fff3d0', 6, el.pattern);
  }
  bushBlob(ctx, -66, -4, 20, p.leafDark, p.leafMid, p.leafLight, rng, 12);
  bushBlob(ctx, 66, -4, 20, p.leafDark, p.leafMid, p.leafLight, rng, 12);
}

function paintStoneSteps(ctx, p, el, rng) {
  for (let i = 0; i < 4; i++) {
    const w = 150 - i * 26, y = -i * 21;
    ctx.fillStyle = ['#b3aa96', '#a89f88', '#9d947c', '#928a70'][i];
    ctx.fillRect(-w / 2, y - 21, w, 21);
    ctx.fillStyle = 'rgba(255,248,225,0.35)'; ctx.fillRect(-w / 2, y - 21, w, 4);
  }
  for (const sx of [-72, 72]) {
    terracottaPot(ctx, sx, -18, 34, 28, el.color);
    bushBlob(ctx, sx, -34, 21, p.leafDark, p.leafMid, p.leafLight, rng, 12);
    petalBloom(ctx, sx - 9, -48, 8, el.color, '#fff3d0', 6, el.pattern);
    petalBloom(ctx, sx + 10, -44, 7, el.color2, '#fff3d0', 6, 0);
  }
  petalBloom(ctx, 0, -96, 10, el.color2, '#fff3d0', 7, el.pattern);
  bushBlob(ctx, 0, -84, 24, p.leafDark, p.leafMid, p.leafLight, rng, 14);
}

// ---------------------------------------------------------------- Wren, the guide

export function paintGuideWren(ctx, x, y, s, mood = 'idle', t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bob = Math.sin(t * 2.1) * 1.6;
  ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(10,26,18,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2 - bob, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // boots & legs
  ctx.fillStyle = '#5b4632';
  ctx.fillRect(-13, -16, 9, 14); ctx.fillRect(5, -16, 9, 14);
  ctx.fillStyle = '#3f5a43';
  ctx.beginPath(); ctx.roundRect(-17, -5, 15, 7, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(3, -5, 15, 7, 3); ctx.fill();
  // skirt + apron
  ctx.fillStyle = '#2e6b5e';
  ctx.beginPath(); ctx.moveTo(-15, -58); ctx.lineTo(15, -58); ctx.lineTo(24, -12); ctx.lineTo(-24, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e3c2';
  ctx.beginPath(); ctx.moveTo(-11, -56); ctx.lineTo(11, -56); ctx.lineTo(16, -16); ctx.lineTo(-16, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-13, -34); ctx.lineTo(13, -34); ctx.stroke();
  petalBloom(ctx, 0, -44, 6, '#e5638c', '#f4b942', 6, 0); // apron pocket flower
  // torso
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath(); ctx.roundRect(-14, -84, 28, 30, 9); ctx.fill();
  ctx.fillStyle = '#d94f70'; ctx.fillRect(-14, -60, 28, 5); // sash
  // arms: left holds the can, right points when hinting / cheers when celebrating
  ctx.strokeStyle = '#e8b04b'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -78); ctx.quadraticCurveTo(-28, -66, -30, -48); ctx.stroke();
  if (mood === 'point') {
    ctx.beginPath(); ctx.moveTo(12, -78); ctx.quadraticCurveTo(34, -84, 46, -98); ctx.stroke();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(48, -100, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (mood === 'cheer') {
    const wave = Math.sin(t * 7) * 6;
    ctx.beginPath(); ctx.moveTo(12, -78); ctx.quadraticCurveTo(30, -96, 34 + wave, -114); ctx.stroke();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(35 + wave, -117, 5.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(12, -78); ctx.quadraticCurveTo(27, -64, 25, -46); ctx.stroke();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(25, -43, 5.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(-30, -45, 5.5, 0, Math.PI * 2); ctx.fill();
  // watering can in left hand
  ctx.save(); ctx.translate(-38, -38); ctx.scale(0.62, 0.62);
  ctx.fillStyle = '#4c956c';
  ctx.beginPath(); ctx.roundRect(-20, -26, 40, 30, 6); ctx.fill();
  ctx.strokeStyle = '#4c956c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-18, -18); ctx.quadraticCurveTo(-38, -26, -44, -42); ctx.stroke();
  ctx.fillStyle = '#f4b942'; ctx.beginPath(); ctx.ellipse(-46, -44, 8, 5, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // head, hair bun, straw hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -98, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d4327';
  ctx.beginPath(); ctx.arc(-12, -108, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -104, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(0, -110, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -114, 15, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e6b5e'; ctx.fillRect(-15, -114, 30, 4.5);
  petalBloom(ctx, 14, -114, 6, '#e5638c', '#fff3d0', 6, 0);
  // face
  ctx.fillStyle = '#33302a';
  const blink = (t % 3.7) > 3.55;
  if (blink) { ctx.fillRect(-8, -99, 5, 1.6); ctx.fillRect(3, -99, 5, 1.6); }
  else { ctx.beginPath(); ctx.arc(-5.5, -98, 1.9, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(5.5, -98, 1.9, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#a85b38'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (mood === 'cheer') ctx.arc(0, -92, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'oops') { ctx.moveTo(-3, -90); ctx.quadraticCurveTo(0, -93, 3, -90); }
  else ctx.arc(0, -93, 4.4, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,120,0.55)';
  ctx.beginPath(); ctx.arc(-10, -93, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -93, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
