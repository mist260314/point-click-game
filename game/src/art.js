// art.js — the painter's toolbox for THE LAST LANTERN.
// Everything is procedural Canvas 2D with a hand-painted feel: wobbly
// jittered outlines, layered watercolour washes, seeded brush strokes,
// paper grain and warm/cool glows. No flat vector shapes, no image files.
// Static scene layers are pre-rendered once (see scenes.js) so the frame
// loop only animates rain, fire, sea, beam and characters.

import { makeRng, clamp } from './rng.js';

/** Vertical linear gradient fill over a rectangle. */
export function gradientRect(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Radial glow: a soft disc of light that fades to transparent. */
export function glow(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A wobbly closed path through points — the hand-drawn outline. */
export function wobblyPath(ctx, points, rng, wobble = 3) {
  ctx.beginPath();
  const pts = points.map(([x, y]) => [x + rng.jitter(wobble), y + rng.jitter(wobble)]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= pts.length; i++) {
    const [x, y] = pts[i % pts.length];
    const [px, py] = pts[(i - 1) % pts.length];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  }
  ctx.closePath();
}

/** Fill a wobbly polygon with a colour and a darker painted edge. */
export function blob(ctx, points, fill, rng, edge = null, wobble = 3) {
  wobblyPath(ctx, points, rng, wobble);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

/** An ellipse blob with jittered rim, for stones, cushions and clouds. */
export function blobEllipse(ctx, cx, cy, rx, ry, fill, rng, edge = null) {
  const pts = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  blob(ctx, pts, fill, rng, edge, Math.min(rx, ry) * 0.08 + 1);
}

/** Seeded brush strokes: short tapered dabs that texture a surface. */
export function brushStrokes(ctx, x, y, w, h, colors, count, seed, len = 26) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const sx = x + rng.next() * w;
    const sy = y + rng.next() * h;
    const ang = rng.range(-0.35, 0.35);
    const l = len * rng.range(0.5, 1.4);
    ctx.strokeStyle = rng.pick(colors);
    ctx.globalAlpha = rng.range(0.05, 0.16);
    ctx.lineWidth = rng.range(3, 9);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * l, sy + Math.sin(ang) * l);
    ctx.stroke();
  }
  ctx.restore();
}

/** Watercolour wash: translucent overlapping blobs pooling at the edges. */
export function wash(ctx, cx, cy, rx, ry, color, seed, layers = 5) {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < layers; i++) {
    ctx.globalAlpha = 0.10 + i * 0.03;
    blobEllipse(ctx, cx + rng.jitter(rx * 0.2), cy + rng.jitter(ry * 0.2),
      rx * (1 - i * 0.13), ry * (1 - i * 0.13), color, rng);
  }
  ctx.restore();
}

/** Painted wooden planks with grain lines and nail heads. */
export function planks(ctx, x, y, w, h, base, dark, seed, horizontal = true) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const step = horizontal ? h / Math.max(2, Math.round(h / 34)) : w / Math.max(2, Math.round(w / 34));
  ctx.strokeStyle = dark;
  for (let p = step; p < (horizontal ? h : w); p += step) {
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (horizontal) { ctx.moveTo(x, y + p + rng.jitter(1.5)); ctx.lineTo(x + w, y + p + rng.jitter(1.5)); }
    else { ctx.moveTo(x + p + rng.jitter(1.5), y); ctx.lineTo(x + p + rng.jitter(1.5), y + h); }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < w * h / 9000; i++) {
    const gx = x + rng.next() * w;
    const gy = y + rng.next() * h;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + rng.range(14, 44), gy + rng.jitter(3), gx + rng.range(30, 80), gy + rng.jitter(4));
    ctx.stroke();
  }
  ctx.restore();
  brushStrokes(ctx, x, y, w, h, [base, dark], Math.round(w * h / 26000), seed + 7, 30);
}

/** Rough stone courses for the lighthouse tower and fireplace. */
export function stonework(ctx, x, y, w, h, seed, palette = ['#7d8698', '#6b7488', '#8b94a6', '#5d6579']) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.fillStyle = '#4c5264';
  ctx.fillRect(x, y, w, h);
  const rowH = 34;
  for (let row = 0; row * rowH < h; row++) {
    let sx = x - (row % 2) * 40;
    while (sx < x + w) {
      const sw = rng.range(64, 118);
      blob(ctx, [
        [sx + 3, y + row * rowH + 3], [sx + sw - 3, y + row * rowH + 3],
        [sx + sw - 3, y + (row + 1) * rowH - 3], [sx + 3, y + (row + 1) * rowH - 3],
      ], rng.pick(palette), rng, 'rgba(30,34,48,0.5)', 2);
      sx += sw;
    }
  }
  ctx.restore();
}

/** Paper grain + vignette over a finished scene: the storybook finish. */
export function paperFinish(ctx, w, h, seed) {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < 2600; i++) {
    ctx.globalAlpha = rng.range(0.02, 0.07);
    ctx.fillStyle = rng.chance(0.5) ? '#ffffff' : '#1a1408';
    ctx.fillRect(rng.next() * w, rng.next() * h, rng.range(1, 2.4), rng.range(1, 2.4));
  }
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(8,6,18,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Rounded rectangle path (dialogue box, labels, buttons). */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A four-point sparkle glint marking a usable hotspot. */
export function sparkle(ctx, x, y, size, alpha) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Miso the cat, sitting: round body, striped tail that sways with `t`,
 * ear tufts, sleepy eyes. Drawn at (x, y) = ground point, `s` = scale.
 */
export function drawCat(ctx, x, y, s, t, facing = 1) {
  const rng = makeRng(4242);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * s, s);
  // Tail curling round the side, tip flicking.
  const flick = Math.sin(t * 2.2) * 6;
  ctx.strokeStyle = '#3d3a4d';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.quadraticCurveTo(-52, -10, -48, -34 + flick * 0.4);
  ctx.quadraticCurveTo(-46, -52 + flick, -30, -54 + flick);
  ctx.stroke();
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-38, -52 + flick);
  ctx.quadraticCurveTo(-32, -55 + flick, -28, -54 + flick);
  ctx.stroke();
  // Body and haunch.
  blobEllipse(ctx, 0, -30, 34, 32, '#4a4660', rng, 'rgba(20,18,34,0.6)');
  blobEllipse(ctx, -16, -14, 24, 16, '#413e55', rng);
  blobEllipse(ctx, 4, -34, 20, 24, '#57536e', rng);
  // Chest bib.
  blobEllipse(ctx, 16, -30, 12, 18, '#e8e2d4', rng);
  // Head, ears, muzzle.
  blobEllipse(ctx, 14, -72, 24, 21, '#4a4660', rng, 'rgba(20,18,34,0.6)');
  blob(ctx, [[-4, -86], [2, -108], [14, -90]], '#4a4660', rng, 'rgba(20,18,34,0.6)');
  blob(ctx, [[20, -90], [34, -106], [36, -84]], '#4a4660', rng, 'rgba(20,18,34,0.6)');
  blob(ctx, [[1, -90], [4, -101], [10, -90]], '#d99a9a', rng);
  blob(ctx, [[25, -90], [32, -100], [33, -87]], '#d99a9a', rng);
  blobEllipse(ctx, 22, -64, 13, 10, '#e8e2d4', rng);
  // Stripes.
  ctx.strokeStyle = 'rgba(24,22,40,0.55)';
  ctx.lineWidth = 3.4;
  for (const [sx, sy, ex, ey] of [[6, -90, 8, -80], [16, -92, 17, -82], [-24, -52, -12, -48], [-26, -38, -13, -35]]) {
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  }
  // Eyes: green, half-lidded, knowing. Nose and whiskers.
  for (const ex of [8, 26]) {
    ctx.fillStyle = '#9fd67a';
    ctx.beginPath(); ctx.ellipse(ex, -74, 4.6, 5.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14121f';
    ctx.beginPath(); ctx.ellipse(ex, -74, 1.7, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#d97b7b';
  ctx.beginPath(); ctx.moveTo(18, -66); ctx.lineTo(24, -66); ctx.lineTo(21, -62); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,236,224,0.8)';
  ctx.lineWidth = 1.3;
  for (const dy of [-4, 0, 4]) {
    ctx.beginPath(); ctx.moveTo(30, -64 + dy * 0.4); ctx.lineTo(50, -64 + dy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -64 + dy * 0.4); ctx.lineTo(-6, -64 + dy); ctx.stroke();
  }
  // Front paws.
  blobEllipse(ctx, 16, -4, 10, 6, '#e8e2d4', rng);
  blobEllipse(ctx, 30, -4, 10, 6, '#e8e2d4', rng);
  ctx.restore();
}

/**
 * Detailed inventory icons, drawn centred at (x, y) inside a ~54px slot.
 * The oil can shows its fill level; the watch shows twenty to midnight.
 */
export function drawItemIcon(ctx, item, x, y, t = 0) {
  const rng = makeRng(777);
  ctx.save();
  ctx.translate(x, y);
  if (item === 'matches') {
    blob(ctx, [[-20, -6], [16, -12], [20, 16], [-16, 20]], '#b5542f', rng, '#6e2f18');
    blob(ctx, [[-20, -6], [16, -12], [17, -2], [-19, 3]], '#d98a4a', rng);
    ctx.fillStyle = '#f3e2c2';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', 0, 13);
    for (const [mx, tilt] of [[-8, -0.25], [2, 0.05], [11, 0.3]]) {
      ctx.save(); ctx.translate(mx, -14); ctx.rotate(tilt);
      ctx.fillStyle = '#e8c98f'; ctx.fillRect(-2, -16, 4, 22);
      blobEllipse(ctx, 0, -19, 4.4, 6, '#c73e2e', rng);
      ctx.restore();
    }
  } else if (item === 'watch') {
    ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -24, 7, 0, Math.PI * 2); ctx.stroke();
    blobEllipse(ctx, 0, 2, 23, 23, '#c9a24a', rng, '#7d5f1e');
    blobEllipse(ctx, 0, 2, 18.5, 18.5, '#f6ecd2', rng);
    ctx.strokeStyle = '#5a4a22'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 15, 2 + Math.sin(a) * 15);
      ctx.lineTo(Math.cos(a) * 17.5, 2 + Math.sin(a) * 17.5);
      ctx.stroke();
    }
    // Twenty to midnight: hour hand near 12, minute hand on 8.
    ctx.strokeStyle = '#2e2410'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-3.4, -9); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-11, 9); ctx.stroke();
    ctx.fillStyle = '#8a2f23';
    ctx.beginPath(); ctx.arc(0, 2, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'brassKey') {
    ctx.save(); ctx.rotate(-0.5);
    ctx.strokeStyle = '#d9a83c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-16, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(26, 13); ctx.stroke();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-4, -2.4); ctx.lineTo(24, -2.4); ctx.stroke();
    ctx.restore();
    sparkle(ctx, 14, -16, 7, 0.7 + Math.sin(t * 3) * 0.3);
  } else if (item === 'oilCan' || item === 'oilCanFull') {
    const full = item === 'oilCanFull';
    blob(ctx, [[-16, 22], [-18, -8], [-8, -18], [10, -18], [18, -6], [16, 22]], '#7a8a99', rng, '#3e4a56');
    blob(ctx, [[-16, 22], [-18, -8], [-12, -14], [-10, 22]], '#97a8b8', rng);
    if (full) blob(ctx, [[-15, 20], [-16, 2], [16, 2], [15, 20]], '#e0a83c', rng);
    ctx.strokeStyle = '#54636f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, -16); ctx.quadraticCurveTo(24, -26, 28, -34); ctx.stroke();
    ctx.beginPath(); ctx.arc(-14, -2, 9, Math.PI * 0.6, Math.PI * 1.7); ctx.stroke();
    blobEllipse(ctx, 0, -20, 8, 4.5, '#c9a24a', rng, '#7d5f1e');
    ctx.fillStyle = '#2e3a44';
    ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(full ? 'OIL · FULL' : 'OIL', 0, 14);
  } else if (item === 'crank') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.lineTo(2, -4); ctx.lineTo(2, -18); ctx.stroke();
    blob(ctx, [[-8, -24], [12, -24], [12, -12], [-8, -12]], '#5d6579', rng, '#2e3444');
    ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.lineTo(-8, 5); ctx.stroke();
    ctx.strokeStyle = '#d9a83c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-18, 13); ctx.lineTo(0, -6); ctx.stroke();
  } else if (item === 'shell') {
    for (let i = 5; i >= 0; i--) {
      const r = 6 + i * 3.6;
      blobEllipse(ctx, -6 + i * 2.2, 8 - i * 2.6, r, r * 0.82,
        ['#f2c9a4', '#eeb08a', '#f6dcc0', '#e89a7d', '#f2c9a4', '#fff0dd'][i], rng, 'rgba(140,80,50,0.45)');
    }
    sparkle(ctx, 16, -16, 6, 0.8);
  } else if (item === 'feather') {
    ctx.save(); ctx.rotate(0.6);
    blob(ctx, [[0, -26], [11, -8], [8, 14], [0, 24], [-8, 12], [-11, -10]], '#f4f1e8', rng, 'rgba(120,120,130,0.6)');
    ctx.strokeStyle = '#b9b4a4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 28); ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(0, -16 + i * 7); ctx.lineTo(8, -22 + i * 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -16 + i * 7); ctx.lineTo(-8, -22 + i * 7); ctx.stroke();
    }
    ctx.restore();
  } else if (item === 'marble') {
    blobEllipse(ctx, 0, 0, 19, 19, '#2e6fb0', rng, '#173d63');
    blobEllipse(ctx, -4, -3, 11, 13, '#57a8dd', rng);
    ctx.strokeStyle = '#dff2ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(1, 1, 10, 0.4, 2.4); ctx.stroke();
    blobEllipse(ctx, -7, -9, 4.5, 3, 'rgba(255,255,255,0.9)', rng);
  }
  ctx.restore();
}
