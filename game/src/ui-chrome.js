// ui-chrome.js — the brass-and-cream furniture of the glasshouse: framed pictures,
// the remaining-differences medallion, found pips, buttons, stars, speech bubbles
// and trophy icons. Ink green, brass and cream paper throughout.

export const INK = '#17352a';
export const INK_DEEP = '#0c1f18';
export const BRASS = '#c9a24b';
export const BRASS_LIGHT = '#e8c87a';
export const CREAM = '#f6ecd7';
export const PAPER = '#efe3c8';
export const CORAL = '#e5638c';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", system-ui, sans-serif';

export function roundedPanel(ctx, x, y, w, h, r, fill, stroke, lineWidth = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

export function drawBackdropWall(ctx, W, H, t) {
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, '#14332a'); wall.addColorStop(0.55, '#0f2a20'); wall.addColorStop(1, '#0a1e16');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
  // faint glasshouse ribs behind everything
  ctx.strokeStyle = 'rgba(201,162,75,0.10)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(W / 2, H * 1.04, W * (0.24 + i * 0.11), H * (0.62 + i * 0.1), 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // drifting light dust
  ctx.fillStyle = 'rgba(255,232,180,0.5)';
  for (let i = 0; i < 42; i++) {
    const x = ((i * 173.3 + t * (4 + (i % 5))) % (W + 40)) - 20;
    const y = (i * 97.7 + Math.sin(t * 0.6 + i * 1.7) * 14) % H;
    ctx.globalAlpha = 0.12 + (i % 4) * 0.07;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// A framed picture: brass double frame, corner rosettes, soft shadow.
// Drawn in two passes — backdrop (shadow + dark mount) before the picture,
// trim (inner gilt line, rosettes, label) after it.
export function drawPictureFrameBackdrop(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  roundedPanel(ctx, x - 9, y - 9, w + 18, h + 18, 14, '#2a1f14', BRASS, 3);
  ctx.restore();
}

export function drawPictureFrameTrim(ctx, x, y, w, h, label) {
  roundedPanel(ctx, x - 4, y - 4, w + 8, h + 8, 10, null, 'rgba(232,200,122,0.75)', 1.6);
  for (const [cx, cy] of [[x - 9, y - 9], [x + w + 9, y - 9], [x - 9, y + h + 9], [x + w + 9, y + h + 9]]) {
    ctx.fillStyle = BRASS;
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK_DEEP;
    ctx.beginPath(); ctx.arc(cx, cy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  if (label) {
    ctx.font = `bold 13px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width + 26;
    roundedPanel(ctx, x + w / 2 - tw / 2, y + h - 2, tw, 22, 11, INK, BRASS, 1.6);
    ctx.fillStyle = CREAM; ctx.fillText(label, x + w / 2, y + h + 9.5);
  }
}

// The hero counter: how many differences still hide, impossible to miss.
export function drawRemainingMedallion(ctx, cx, cy, remaining, total, pulse = 0) {
  const r = 44 + Math.sin(pulse * 6) * (pulse > 0 ? 3 : 0);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  const disc = ctx.createRadialGradient(cx - 12, cy - 14, 8, cx, cy, r);
  disc.addColorStop(0, '#f3d894'); disc.addColorStop(0.65, BRASS); disc.addColorStop(1, '#9a772f');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(23,53,42,0.5)'; ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.font = `bold 38px ${SERIF}`; ctx.textBaseline = 'middle';
  ctx.fillText(String(remaining), cx, cy - 11);
  ctx.font = `bold 15px ${SANS}`;
  ctx.fillText('LEFT', cx, cy + 15);
  ctx.font = `11px ${SANS}`; ctx.fillStyle = 'rgba(23,53,42,0.78)';
  ctx.fillText(`to find of ${total}`, cx, cy + 29);
}

export function drawFoundPips(ctx, x, y, diffs) {
  diffs.forEach((d, i) => {
    const px = x + i * 21;
    ctx.beginPath(); ctx.arc(px, y, 8, 0, Math.PI * 2);
    if (d.found) {
      ctx.fillStyle = BRASS; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px - 3.6, y); ctx.lineTo(px - 1, y + 3.2); ctx.lineTo(px + 4, y - 3.4); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(246,236,215,0.14)'; ctx.fill();
      ctx.strokeStyle = 'rgba(232,200,122,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(246,236,215,0.75)';
      ctx.font = `bold 10px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', px, y + 0.5);
    }
  });
}

export function drawButton(ctx, x, y, w, h, label, { active = false, hover = false, sub = '', accent = false, onPaper = false } = {}) {
  ctx.save();
  if (hover || active) { ctx.shadowColor = 'rgba(232,200,122,0.45)'; ctx.shadowBlur = 14; }
  // onPaper: secondary buttons sitting on the cream overlay cards get a deep
  // green fill with cream lettering, matching the primary button's contrast
  const fill = active ? BRASS : accent ? '#2e6b45' : onPaper ? '#1e4636' : 'rgba(246,236,215,0.10)';
  roundedPanel(ctx, x, y, w, h, h / 2.6, fill, active ? BRASS_LIGHT : onPaper ? '#9a772f' : 'rgba(201,162,75,0.85)', 1.8);
  ctx.restore();
  ctx.fillStyle = active ? INK : CREAM;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${sub ? 15 : 16}px ${SANS}`;
  ctx.fillText(label, x + w / 2, y + h / 2 - (sub ? 8 : 0));
  if (sub) {
    ctx.font = `11px ${SANS}`;
    ctx.fillStyle = active ? 'rgba(23,53,42,0.8)' : 'rgba(246,236,215,0.72)';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 11);
  }
}

export function drawStars(ctx, cx, cy, stars, size = 11) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    ctx.save(); ctx.translate(x, cy);
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = -Math.PI / 2 + p * Math.PI / 5;
      const rr = p % 2 === 0 ? size : size * 0.46;
      if (p === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    if (i < stars) { ctx.fillStyle = '#f4b942'; ctx.fill(); ctx.strokeStyle = '#9a772f'; }
    else { ctx.fillStyle = 'rgba(246,236,215,0.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(201,162,75,0.6)'; }
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
}

export function drawSpeechBubble(ctx, x, y, w, text) {
  ctx.font = `italic 16.5px ${SERIF}`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > w - 30 && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  const h = lines.length * 21 + 20;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  roundedPanel(ctx, x, y, w, h, 14, PAPER, BRASS, 2);
  ctx.restore();
  ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.moveTo(x + 18, y + h - 2); ctx.lineTo(x + 34, y + h - 2); ctx.lineTo(x + 20, y + h + 13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 18, y + h - 1); ctx.lineTo(x + 20, y + h + 13); ctx.lineTo(x + 34, y + h - 1); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x + 15, y + 11 + i * 21));
  return h;
}

export function drawProgressRing(ctx, cx, cy, r, fraction, label, sub) {
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(246,236,215,0.15)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = BRASS;
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = CREAM; ctx.textAlign = 'center';
  ctx.font = `bold 34px ${SERIF}`; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy - 8);
  ctx.font = `12.5px ${SANS}`; ctx.fillStyle = 'rgba(246,236,215,0.78)';
  ctx.fillText(sub, cx, cy + 18);
}

export function drawAchievementIcon(ctx, cx, cy, icon, earned) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.globalAlpha = earned ? 1 : 0.32;
  const gold = '#f4b942', green = '#7fb069', cream = CREAM;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (icon === 'sprout') {
    ctx.strokeStyle = green; ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(0, 0, 0, -6); ctx.stroke();
    ctx.fillStyle = green;
    ctx.beginPath(); ctx.ellipse(-7, -9, 8, 4.6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -12, 8, 4.6, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'eye') {
    ctx.strokeStyle = cream;
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(0, -13, 15, 0); ctx.quadraticCurveTo(0, 13, -15, 0); ctx.stroke();
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'crown') {
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(-14, 9); ctx.lineTo(-14, -7); ctx.lineTo(-6, 1); ctx.lineTo(0, -12); ctx.lineTo(6, 1); ctx.lineTo(14, -7); ctx.lineTo(14, 9); ctx.closePath(); ctx.fill();
  } else if (icon === 'leaf') {
    ctx.fillStyle = green;
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.quadraticCurveTo(-15, 2, -9, -13); ctx.quadraticCurveTo(9, -13, 11, 1); ctx.quadraticCurveTo(9, 11, 0, 13); ctx.fill();
    ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(1, 0, -6, -10); ctx.stroke();
  } else if (icon === 'flame') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(11, -3, 8, 6); ctx.quadraticCurveTo(5, 13, 0, 13); ctx.quadraticCurveTo(-8, 12, -8, 4); ctx.quadraticCurveTo(-8, -4, 0, -15); ctx.fill();
    ctx.fillStyle = gold; ctx.beginPath(); ctx.ellipse(0, 6, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'blink') {
    ctx.strokeStyle = cream;
    ctx.beginPath(); ctx.moveTo(-15, -5); ctx.quadraticCurveTo(0, 3, 15, -5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-15, 8); ctx.quadraticCurveTo(0, 0, 15, 8); ctx.stroke();
    ctx.strokeStyle = gold;
    for (const x of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(x, -11); ctx.lineTo(x, -6); ctx.stroke(); }
  } else if (icon === 'loupe') {
    ctx.strokeStyle = gold; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(-3, -4, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, 4); ctx.lineTo(14, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(246,236,215,0.8)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(-6, -7, 5, Math.PI * 0.9, Math.PI * 1.5); ctx.stroke();
  } else if (icon === 'sun') {
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = gold;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.lineTo(Math.cos(a) * 15.5, Math.sin(a) * 15.5); ctx.stroke();
    }
  } else if (icon === 'path') {
    ctx.strokeStyle = cream; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(-12, 13); ctx.quadraticCurveTo(12, 6, -6, -2); ctx.quadraticCurveTo(-16, -8, 6, -13); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(8, -13, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'clock') {
    ctx.strokeStyle = cream; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.moveTo(0, 0); ctx.lineTo(6, 3); ctx.stroke();
  } else if (icon === 'map') {
    ctx.strokeStyle = cream;
    ctx.strokeRect(-14, -10, 28, 20);
    ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(-5, 10); ctx.moveTo(5, -10); ctx.lineTo(5, 10); ctx.stroke();
    ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(0, -2, 3.6, 0, Math.PI * 2); ctx.fill();
  } else { // bloom
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = CORAL;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 6.4, 4.2, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
