// scenes.js — the four painted places of THE LAST LANTERN.
// Cottage (warm amber), cliff path (teal storm dusk), lens room (deep
// indigo) and dawn gallery (gold). Each scene's static layer is painted
// once onto an offscreen canvas; the frame loop adds animated overlays:
// fire, rain, sea, beam, steam, gull and Miso's tail. All procedural.

import { makeRng, clamp } from './rng.js';
import {
  gradientRect, glow, blob, blobEllipse, brushStrokes, wash, planks,
  stonework, paperFinish, drawCat,
} from './art.js';

/** Flags that change a scene's static painting (re-render when they flip). */
export function sceneSignature(state) {
  const f = state.flags;
  return [state.scene, f.oilCanTaken, f.crankTaken, f.doorUnlocked,
    f.gearsOiled, f.crankInstalled, f.lampLit, f.ended].join('|');
}

/** Paint a scene's static layer (called once per signature, offscreen). */
export function paintSceneStatic(ctx, state, seed) {
  if (state.scene === 'cottage') paintCottage(ctx, state, seed);
  else if (state.scene === 'cliff') paintCliff(ctx, state, seed);
  else if (state.scene === 'lens') paintLensRoom(ctx, state, seed);
  else paintDawn(ctx, state, seed);
  paperFinish(ctx, 1280, 720, seed * 31 + state.scene.length);
}

/** Animated overlays for the current scene at time t (seconds). */
export function drawSceneAnimated(ctx, state, t, seed) {
  if (state.scene === 'cottage') animateCottage(ctx, state, t, seed);
  else if (state.scene === 'cliff') animateCliff(ctx, state, t, seed);
  else if (state.scene === 'lens') animateLensRoom(ctx, state, t, seed);
  else animateDawn(ctx, state, t, seed);
}

// ---------------------------------------------------------------- helpers

/** Diagonal rain streaks, two parallax layers, seeded and looping. */
export function drawRain(ctx, t, seed, intensity = 1, area = [0, 0, 1280, 640]) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let layer = 0; layer < 2; layer++) {
    const count = Math.round((layer === 0 ? 70 : 46) * intensity);
    const speed = layer === 0 ? 620 : 920;
    const len = layer === 0 ? 17 : 27;
    ctx.strokeStyle = layer === 0 ? 'rgba(190,214,235,0.34)' : 'rgba(214,232,248,0.5)';
    ctx.lineWidth = layer === 0 ? 1.4 : 2.1;
    for (let i = 0; i < count; i++) {
      const bx = area[0] + rng.next() * (area[2] - area[0] + 160);
      const by = area[1] + rng.next() * (area[3] - area[1]);
      const fall = (by + t * speed) % (area[3] - area[1] + 40);
      const x = bx - fall * 0.22;
      const y = area[1] + fall - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.22, y + len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Layered flame tongues with flicker, for fireplace and lamp. */
export function drawFlames(ctx, cx, baseY, w, h, t, seed) {
  const rng = makeRng(seed + Math.floor(t * 9));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const layers = [
    ['rgba(232,90,32,0.75)', 1], ['rgba(245,150,44,0.85)', 0.72],
    ['rgba(252,205,92,0.95)', 0.46], ['rgba(255,244,196,0.95)', 0.24],
  ];
  for (const [color, k] of layers) {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const fx = cx + (i - 2) * w * 0.17 + rng.jitter(4);
      const fh = h * k * (0.78 + rng.next() * 0.42) * (1 - Math.abs(i - 2) * 0.13);
      const sway = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.13 * k, baseY);
      ctx.quadraticCurveTo(fx - w * 0.1 * k, baseY - fh * 0.55, fx + sway, baseY - fh);
      ctx.quadraticCurveTo(fx + w * 0.1 * k, baseY - fh * 0.55, fx + w * 0.13 * k, baseY);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Foam-crested wave lines rolling across a sea band. */
function drawWaves(ctx, y0, y1, t, seed, color = 'rgba(226,242,248,0.5)') {
  const rng = makeRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    const y = y0 + ((y1 - y0) / 7) * row + Math.sin(t * 1.3 + row) * 3;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.16 + row * 0.07;
    ctx.lineWidth = 2 + row * 0.5;
    for (let i = 0; i < 9; i++) {
      const x = ((rng.next() * 1400 + t * (26 + row * 9)) % 1420) - 70;
      const len = rng.range(46, 130);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 6 - row, x + len, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A small painted ship with sails, lanterns and a wake. */
function drawShip(ctx, x, y, s, t, lit = true) {
  const rng = makeRng(90210);
  const bob = Math.sin(t * 0.9) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 0.7) * 0.012);
  // Wake and reflection.
  ctx.fillStyle = 'rgba(255,240,210,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 52, 150, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Hull.
  blob(ctx, [[-128, 8], [128, 8], [96, 48], [-84, 48]], '#4a3226', rng, 'rgba(24,14,8,0.7)');
  blob(ctx, [[-128, 8], [128, 8], [120, 22], [-116, 22]], '#6e4a30', rng);
  ctx.fillStyle = '#d9a83c';
  ctx.fillRect(-122, 14, 244, 4);
  for (let i = 0; i < 7; i++) {
    blobEllipse(ctx, -84 + i * 28, 32, 6, 6, lit ? '#ffd98a' : '#2e3a4a', rng);
  }
  // Masts and billowing sails.
  for (const [mx, mh] of [[-58, 168], [6, 196], [66, 152]]) {
    ctx.strokeStyle = '#3a281c';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(mx, 10); ctx.lineTo(mx, 10 - mh); ctx.stroke();
    for (let tier = 0; tier < 3; tier++) {
      const sy = 2 - mh + tier * (mh / 3);
      const sw = 46 - tier * 7;
      blob(ctx, [
        [mx - sw, sy + 12], [mx + sw, sy + 12],
        [mx + sw * 0.82, sy + mh / 3 - 4], [mx, sy + mh / 3 + 8], [mx - sw * 0.82, sy + mh / 3 - 4],
      ], tier % 2 ? '#f2e4c8' : '#fbf3df', rng, 'rgba(150,120,80,0.55)', 2.4);
    }
  }
  // Flag and stern lantern.
  blob(ctx, [[6, -186], [44, -178], [6, -168]], '#c73e3e', rng);
  if (lit) glow(ctx, -126, -6, 44, 'rgba(255,196,92,0.9)', 0.8);
  blobEllipse(ctx, -126, -6, 7, 9, '#ffd98a', rng, '#7d5f1e');
  ctx.restore();
}

/** A gull: white body, grey wings, orange beak, knowing eye. */
function drawGull(ctx, x, y, s, t) {
  const rng = makeRng(5150);
  const bob = Math.sin(t * 2.4) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.strokeStyle = '#e08a3c'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, 16); ctx.stroke();
  blobEllipse(ctx, 0, -16, 34, 20, '#f4f6f8', rng, 'rgba(90,104,120,0.6)');
  blob(ctx, [[-30, -22], [8, -34], [26, -18], [-6, -8]], '#b9c6d4', rng, 'rgba(90,104,120,0.5)');
  blob(ctx, [[-32, -18], [-52, -8], [-30, -4]], '#8fa2b5', rng);
  blobEllipse(ctx, 30, -34, 15, 14, '#fbfcfd', rng, 'rgba(90,104,120,0.5)');
  blob(ctx, [[42, -36], [62, -31], [42, -27]], '#e8a13c', rng, 'rgba(140,84,20,0.6)');
  ctx.fillStyle = '#1c2430';
  ctx.beginPath(); ctx.arc(34, -38, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- cottage

function paintCottage(ctx, state, seed) {
  const rng = makeRng(seed * 101 + 11);
  // Warm plaster wall and timber beams.
  gradientRect(ctx, 0, 0, 1280, 720, [[0, '#8a5a3c'], [0.45, '#a06a42'], [1, '#6e452a']]);
  brushStrokes(ctx, 0, 0, 1280, 500, ['#b57e4e', '#7d4f30', '#c08a54'], 260, seed + 3, 44);
  wash(ctx, 300, 220, 420, 260, '#e8a85c', seed + 5);
  wash(ctx, 1020, 180, 360, 240, '#7d9ab0', seed + 6, 4);
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(0, 0, 1280, 34);
  for (const bx of [180, 470, 760, 1050]) ctx.fillRect(bx, 0, 26, 120);
  brushStrokes(ctx, 0, 0, 1280, 120, ['#5d3a22', '#3a2414'], 60, seed + 8, 30);
  // Wainscot and floorboards.
  planks(ctx, 0, 452, 1280, 92, '#6e4a2e', '#452a16', seed + 9);
  planks(ctx, 0, 544, 1280, 176, '#7d5636', '#4e3319', seed + 10);
  gradientRect(ctx, 0, 544, 1280, 176, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,4,0.45)']]);
  // Woven rug with a gull motif.
  blobEllipse(ctx, 650, 596, 300, 58, '#8a3b34', rng, 'rgba(60,20,16,0.7)');
  blobEllipse(ctx, 650, 596, 262, 46, '#a84a3c', rng);
  blobEllipse(ctx, 650, 596, 214, 36, '#c98a4a', rng);
  blobEllipse(ctx, 650, 596, 160, 26, '#7d4a5e', rng);
  blob(ctx, [[610, 592], [650, 580], [692, 592], [650, 600]], '#f2e4c8', rng);

  // Fireplace: stone arch, mantel, dark firebox (flames animate over it).
  stonework(ctx, 52, 168, 218, 330, seed + 12);
  blob(ctx, [[86, 498], [86, 330], [118, 282], [204, 282], [236, 330], [236, 498]], '#241612', rng, 'rgba(0,0,0,0.7)');
  blob(ctx, [[100, 498], [104, 352], [132, 312], [192, 312], [220, 352], [222, 498]], '#3a1e10', rng);
  planks(ctx, 36, 238, 250, 26, '#5d3a22', '#38220f', seed + 13);
  // Logs and embers.
  for (const [lx, ly, a] of [[128, 478, 0.16], [168, 486, -0.12], [148, 464, 0.05]]) {
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(a);
    blob(ctx, [[-42, -9], [42, -9], [42, 9], [-42, 9]], '#4e2e18', rng, 'rgba(20,10,4,0.8)');
    blobEllipse(ctx, 42, 0, 8, 9, '#c9a06a', rng);
    ctx.restore();
  }
  // Mantel dressing: clock, candlesticks, a tiny ship in a bottle.
  blobEllipse(ctx, 96, 212, 22, 24, '#5d3a22', rng, '#38220f');
  blobEllipse(ctx, 96, 212, 16, 18, '#f6ecd2', rng);
  ctx.strokeStyle = '#38220f'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(96, 212); ctx.lineTo(92, 200); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(96, 212); ctx.lineTo(86, 218); ctx.stroke();
  for (const cx of [150, 238]) {
    ctx.fillStyle = '#c9a24a'; ctx.fillRect(cx - 3, 206, 6, 30);
    blob(ctx, [[cx - 6, 206], [cx + 6, 206], [cx + 4, 182], [cx - 4, 182]], '#f6ecd2', rng);
  }
  blob(ctx, [[182, 236], [226, 236], [220, 204], [188, 204]], 'rgba(170,210,220,0.4)', rng, 'rgba(90,130,140,0.8)');
  blob(ctx, [[190, 230], [218, 230], [212, 220], [196, 220]], '#6e4a30', rng);
  blob(ctx, [[204, 220], [204, 206], [216, 218]], '#fbf3df', rng);
  // Framed painting of the lighthouse above the mantel.
  planks(ctx, 92, 52, 150, 108, '#4a2e1c', '#2e1a0c', seed + 14);
  gradientRect(ctx, 102, 62, 130, 88, [[0, '#2e4a6e'], [0.62, '#7d9ab0'], [1, '#e8a85c']]);
  blob(ctx, [[150, 150], [160, 84], [176, 84], [186, 150]], '#f2ede2', rng);
  blob(ctx, [[154, 122], [182, 122], [184, 136], [152, 136]], '#c73e3e', rng);
  blob(ctx, [[168, 92], [232, 76], [232, 108]], 'rgba(255,224,150,0.55)', rng);

  // Bookshelf with the keeper's log and a rainbow of spines.
  planks(ctx, 322, 104, 196, 396, '#54341e', '#331d0e', seed + 15);
  const spineColors = ['#a83c34', '#2e6e6a', '#c98a2e', '#4a5e8a', '#7d4a5e', '#5e7d3a', '#b5542f', '#38618a'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 128 + shelf * 92;
    ctx.fillStyle = '#2e1a0c';
    ctx.fillRect(334, sy, 172, 74);
    let bx = 340;
    while (bx < 492) {
      const bw = rng.range(13, 24);
      const bh = rng.range(48, 68);
      const lean = rng.chance(0.12) ? rng.range(-0.09, 0.09) : 0;
      ctx.save(); ctx.translate(bx + bw / 2, sy + 72); ctx.rotate(lean);
      blob(ctx, [[-bw / 2, 0], [bw / 2, 0], [bw / 2, -bh], [-bw / 2, -bh]], rng.pick(spineColors), rng, 'rgba(20,12,6,0.55)', 1.2);
      ctx.fillStyle = 'rgba(246,236,210,0.75)';
      ctx.fillRect(-bw / 2 + 3, -bh + 8, bw - 6, 3);
      ctx.fillRect(-bw / 2 + 3, -14, bw - 6, 3);
      ctx.restore();
      bx += bw + rng.range(1, 5);
    }
    planks(ctx, 330, sy + 72, 180, 12, '#6e452a', '#452a16', seed + 16 + shelf);
  }
  // The log itself, pulled proud of the shelf with a brass clasp.
  blob(ctx, [[398, 288], [448, 282], [452, 356], [402, 362]], '#6e2f2a', rng, 'rgba(40,14,10,0.8)');
  blob(ctx, [[404, 294], [442, 290], [444, 348], [406, 352]], '#8a4038', rng);
  ctx.fillStyle = '#d9a83c'; ctx.fillRect(438, 314, 12, 10);
  ctx.fillStyle = '#f6ecd2'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('LOG', 424, 322);

  // Round storm window with curtains.
  blobEllipse(ctx, 644, 164, 94, 94, '#4a2e1c', rng, '#2e1a0c');
  const sky = ctx.createRadialGradient(644, 150, 10, 644, 164, 86);
  sky.addColorStop(0, '#5e7d99'); sky.addColorStop(0.6, '#33506e'); sky.addColorStop(1, '#1d3249');
  ctx.fillStyle = sky;
  ctx.beginPath(); ctx.arc(644, 164, 84, 0, Math.PI * 2); ctx.fill();
  blob(ctx, [[566, 206], [630, 188], [700, 202], [722, 222], [640, 234], [574, 226]], '#27435e', rng);
  blob(ctx, [[580, 120], [650, 96], [716, 118], [690, 140], [604, 142]], 'rgba(30,44,64,0.85)', rng);
  ctx.strokeStyle = '#4a2e1c'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(644, 80); ctx.lineTo(644, 248); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(560, 164); ctx.lineTo(728, 164); ctx.stroke();
  blobEllipse(ctx, 644, 164, 88, 88, 'rgba(0,0,0,0)', rng, '#5d3a22');
  for (const side of [-1, 1]) {
    blob(ctx, [
      [644 + side * 88, 76], [644 + side * 52, 92], [644 + side * 66, 170],
      [644 + side * 88, 238], [644 + side * 98, 150],
    ], '#a83c4a', rng, 'rgba(80,20,28,0.7)');
    brushStrokes(ctx, 644 + side * 88 - 22, 90, 44, 140, ['#c25464', '#7d2a36'], 22, seed + 20 + side, 18);
  }

  // Table with cloth, teapot, cups and a lit oil lamp.
  blobEllipse(ctx, 838, 534, 168, 26, 'rgba(20,10,4,0.35)', rng);
  for (const lx of [716, 946]) planks(ctx, lx, 430, 22, 108, '#54341e', '#331d0e', seed + 22 + lx);
  planks(ctx, 690, 408, 300, 30, '#6e452a', '#452a16', seed + 23);
  blob(ctx, [[690, 408], [990, 408], [968, 470], [712, 470]], '#e8dcc2', rng, 'rgba(140,116,80,0.6)');
  brushStrokes(ctx, 700, 412, 280, 52, ['#f6ecd2', '#d9c8a4', '#b5542f'], 40, seed + 24, 22);
  ctx.strokeStyle = 'rgba(165,60,52,0.7)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(706, 458); ctx.lineTo(974, 458); ctx.stroke();
  // The famous teapot, blue-and-white, key no longer inside.
  blobEllipse(ctx, 818, 366, 56, 42, '#eef2f4', rng, 'rgba(70,100,130,0.7)');
  blob(ctx, [[762, 356], [724, 330], [714, 344], [752, 378]], '#eef2f4', rng, 'rgba(70,100,130,0.7)');
  ctx.strokeStyle = '#dfe7ec'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(884, 362, 24, -1.1, 1.25); ctx.stroke();
  blobEllipse(ctx, 818, 326, 30, 12, '#dfe7ec', rng, 'rgba(70,100,130,0.6)');
  blobEllipse(ctx, 818, 314, 9, 9, '#2e5e8a', rng);
  for (const [fx, fy] of [[792, 356], [824, 374], [848, 350], [806, 388]]) {
    blobEllipse(ctx, fx, fy, 9, 7, '#4a7db0', rng);
    blobEllipse(ctx, fx, fy, 3.4, 3, '#f2c94c', rng);
  }
  for (const cx of [724, 918]) {
    blob(ctx, [[cx - 18, 392], [cx + 18, 392], [cx + 13, 412], [cx - 13, 412]], '#eef2f4', rng, 'rgba(70,100,130,0.6)');
    blobEllipse(ctx, cx, 392, 18, 5, '#8a5a33', rng);
  }
  // Oil lamp on the table.
  blob(ctx, [[946, 408], [976, 408], [970, 376], [952, 376]], '#8a6a2e', rng, '#543f16');
  blob(ctx, [[954, 376], [968, 376], [964, 338], [958, 338]], 'rgba(255,214,140,0.5)', rng, 'rgba(160,110,40,0.7)');

  // Shelf with jars and (until taken) the oil can.
  planks(ctx, 926, 252, 176, 16, '#54341e', '#331d0e', seed + 25);
  for (const [jx, jc] of [[946, '#b5542f'], [976, '#2e6e6a'], [1064, '#7d4a5e']]) {
    blob(ctx, [[jx - 14, 252], [jx + 14, 252], [jx + 11, 208], [jx - 11, 208]], jc, rng, 'rgba(30,18,10,0.6)');
    blobEllipse(ctx, jx, 206, 12, 5, '#e8dcc2', rng);
  }
  if (!state.flags.oilCanTaken) {
    blob(ctx, [[996, 252], [1030, 252], [1026, 198], [1000, 198]], '#7a8a99', rng, '#3e4a56');
    ctx.strokeStyle = '#54636f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1022, 200); ctx.quadraticCurveTo(1042, 186, 1046, 172); ctx.stroke();
    ctx.beginPath(); ctx.arc(998, 222, 12, Math.PI * 0.6, Math.PI * 1.7); ctx.stroke();
    blobEllipse(ctx, 1013, 194, 11, 6, '#c9a24a', rng, '#7d5f1e');
    ctx.fillStyle = '#2e3a44'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('OIL', 1013, 232);
  }

  // Armchair for Miso, cushion and a knitted throw.
  blob(ctx, [[966, 520], [966, 420], [992, 388], [1082, 388], [1108, 420], [1108, 520]], '#6e4a5e', rng, 'rgba(44,26,38,0.8)');
  blob(ctx, [[982, 470], [1092, 470], [1092, 520], [982, 520]], '#7d566c', rng);
  blobEllipse(ctx, 1037, 462, 56, 20, '#c98a4a', rng, 'rgba(110,66,24,0.7)');
  blob(ctx, [[966, 440], [1006, 430], [1012, 520], [972, 520]], '#a83c34', rng);
  brushStrokes(ctx, 970, 436, 38, 80, ['#c2544a', '#7d2a24', '#e8dcc2'], 26, seed + 26, 16);
  for (const lx of [978, 1084]) planks(ctx, lx, 516, 16, 26, '#452a16', '#2e1a0c', seed + 27 + lx);

  // Coat hooks, keeper's sou'wester and boots by the door.
  planks(ctx, 1086, 196, 52, 14, '#54341e', '#331d0e', seed + 28);
  blob(ctx, [[1092, 210], [1132, 210], [1126, 300], [1098, 300]], '#38618a', rng, 'rgba(20,36,54,0.7)');
  blobEllipse(ctx, 1112, 204, 30, 10, '#f2b63c', rng, 'rgba(122,74,10,0.7)');
  blob(ctx, [[1096, 204], [1128, 204], [1122, 182], [1102, 182]], '#f2b63c', rng, 'rgba(122,74,10,0.7)');
  for (const bx of [1096, 1124]) {
    blob(ctx, [[bx, 470], [bx + 20, 470], [bx + 20, 522], [bx + 30, 528], [bx + 30, 536], [bx, 536]], '#3a3a44', rng, 'rgba(14,14,20,0.8)');
  }

  // Arched door to the cliff, brass knob, storm light at the seams.
  blob(ctx, [[1146, 530], [1146, 196], [1172, 138], [1238, 138], [1264, 196], [1264, 530]], '#3e5e6e', rng, 'rgba(18,34,42,0.85)');
  planks(ctx, 1158, 160, 94, 362, '#4a6e7e', '#2c4652', seed + 29, false);
  ctx.strokeStyle = '#2c4652'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(1158, 268); ctx.lineTo(1252, 268); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1158, 430); ctx.lineTo(1252, 430); ctx.stroke();
  blobEllipse(ctx, 1205, 206, 24, 30, '#20343e', rng, '#16262e');
  blob(ctx, [[1188, 222], [1210, 188], [1222, 196], [1200, 230]], 'rgba(190,220,235,0.5)', rng);
  blobEllipse(ctx, 1166, 348, 10, 10, '#d9a83c', rng, '#7d5f1e');
  ctx.fillStyle = 'rgba(200,228,245,0.55)';
  ctx.fillRect(1148, 524, 114, 5);
  // Hanging herbs and a string of dried oranges.
  for (const hx of [560, 596, 856]) {
    ctx.strokeStyle = '#4e5e33'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(hx, 34); ctx.lineTo(hx, 84); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      blobEllipse(ctx, hx + rng.jitter(11), 92 + i * 9, 9, 13, i % 2 ? '#5e7d3a' : '#48622c', rng);
    }
  }
}

function animateCottage(ctx, state, t, seed) {
  // Firelight: flames, glow breathing, embers rising.
  drawFlames(ctx, 162, 484, 118, 132, t, seed + 40);
  glow(ctx, 162, 420, 300 + Math.sin(t * 5.3) * 22, 'rgba(255,150,60,0.85)', 0.34);
  glow(ctx, 961, 356, 130 + Math.sin(t * 6.1) * 10, 'rgba(255,196,92,0.9)', 0.4);
  drawFlames(ctx, 961, 374, 22, 34, t, seed + 41);
  for (const cx of [150, 238]) drawFlames(ctx, cx, 184, 13, 24, t, seed + 42 + cx);
  const rng = makeRng(seed + 43);
  ctx.fillStyle = '#ffb35c';
  for (let i = 0; i < 16; i++) {
    const rise = ((t * 0.24 + rng.next()) % 1);
    ctx.globalAlpha = (1 - rise) * 0.85;
    ctx.beginPath();
    ctx.arc(162 + rng.jitter(38) + Math.sin(t * 2 + i) * 7, 478 - rise * 150, 2.2 - rise * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rain streaking the round window, steam curling from the teapot.
  ctx.save();
  ctx.beginPath(); ctx.arc(644, 164, 82, 0, Math.PI * 2); ctx.clip();
  drawRain(ctx, t, seed + 44, 0.75, [560, 80, 728, 250]);
  ctx.restore();
  ctx.strokeStyle = 'rgba(246,240,226,0.55)';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const ph = (t * 0.5 + i * 0.5) % 1;
    ctx.globalAlpha = (1 - ph) * 0.6;
    ctx.beginPath();
    ctx.moveTo(726, 332);
    ctx.quadraticCurveTo(716 + Math.sin(t * 3 + i * 2) * 8, 306 - ph * 34, 728, 282 - ph * 44);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Miso enthroned on the armchair, tail flicking.
  drawCat(ctx, 1037, 478, 1.02, t, -1);
}

// ------------------------------------------------------------------ cliff

function paintCliff(ctx, state, seed) {
  const rng = makeRng(seed * 103 + 21);
  // Teal storm dusk sky, bruised clouds, a drowned moon.
  gradientRect(ctx, 0, 0, 1280, 720, [[0, '#16283e'], [0.38, '#27506b'], [0.62, '#3d7d8c'], [1, '#1d3a44']]);
  wash(ctx, 300, 130, 480, 170, '#4a7d99', seed + 51);
  wash(ctx, 980, 110, 420, 160, '#2c4a66', seed + 52);
  glow(ctx, 238, 104, 120, 'rgba(226,238,248,0.8)', 0.5);
  blobEllipse(ctx, 238, 104, 34, 34, '#e8eef2', rng);
  blobEllipse(ctx, 226, 96, 8, 7, '#c9d4dc', rng);
  blobEllipse(ctx, 252, 116, 6, 5, '#c9d4dc', rng);
  for (let i = 0; i < 16; i++) {
    const cx = rng.range(-60, 1340);
    const cy = rng.range(18, 210);
    blobEllipse(ctx, cx, cy, rng.range(90, 220), rng.range(24, 52),
      rng.pick(['rgba(24,40,60,0.82)', 'rgba(38,62,84,0.8)', 'rgba(58,92,112,0.72)']), rng);
  }
  brushStrokes(ctx, 0, 0, 1280, 300, ['#5e93a8', '#1d3a52', '#7db0bc'], 200, seed + 53, 52);
  // Distant headland and the dark sea.
  blob(ctx, [[0, 318], [240, 272], [470, 300], [640, 330], [640, 470], [0, 470]], '#1d3a4a', rng);
  gradientRect(ctx, 0, 318, 900, 240, [[0, '#2c6478'], [0.5, '#1f4c5e'], [1, '#16333f']]);
  brushStrokes(ctx, 0, 322, 900, 220, ['#4a93a8', '#275e70', '#7db8c4'], 240, seed + 54, 40);
  wash(ctx, 240, 420, 340, 110, '#6eb3c2', seed + 55, 4);
  // White water where waves break on the rocks.
  for (let i = 0; i < 26; i++) {
    blobEllipse(ctx, rng.range(0, 720), rng.range(430, 520), rng.range(24, 72), rng.range(6, 14),
      'rgba(232,246,250,0.5)', rng);
  }
  // Cliff-top ground: wet grass, shingle and a stone path.
  blob(ctx, [[0, 520], [420, 478], [900, 500], [1280, 486], [1280, 720], [0, 720]], '#33524a', rng);
  brushStrokes(ctx, 0, 490, 1280, 230, ['#47705e', '#26443c', '#5e8a6a', '#8a9a6a'], 340, seed + 56, 30);
  blob(ctx, [[300, 720], [470, 540], [760, 522], [1010, 560], [1120, 720]], '#6e6250', rng);
  brushStrokes(ctx, 360, 530, 680, 190, ['#8a7c62', '#574c3c', '#a89a7c'], 200, seed + 57, 26);
  for (let i = 0; i < 22; i++) {
    blobEllipse(ctx, rng.range(420, 1060), rng.range(548, 700), rng.range(18, 42), rng.range(7, 14),
      rng.pick(['#7d7060', '#5e5446', '#94876e']), rng, 'rgba(40,34,24,0.5)');
  }
  // Puddles holding the sky.
  for (const [px, py, pr] of [[560, 626, 74], [900, 656, 92], [240, 664, 66]]) {
    blobEllipse(ctx, px, py, pr, pr * 0.24, 'rgba(126,178,198,0.55)', rng, 'rgba(200,232,245,0.5)');
    blobEllipse(ctx, px - pr * 0.3, py - 3, pr * 0.4, pr * 0.09, 'rgba(240,250,252,0.6)', rng);
  }
  // Grass tufts bending in the wind.
  ctx.strokeStyle = '#5e8a5e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 130; i++) {
    const gx = rng.range(0, 1280);
    const gy = rng.range(505, 715);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 13, gx + rng.range(9, 20), gy - rng.range(14, 26));
    ctx.stroke();
  }

  // Keeper's cottage on the hill, one window lit.
  blob(ctx, [[286, 308], [444, 308], [444, 238], [286, 238]], '#7d6a54', rng, 'rgba(44,34,22,0.7)');
  stonework(ctx, 292, 244, 146, 62, seed + 58, ['#8a7a62', '#77664e', '#99876c', '#66563f']);
  blob(ctx, [[272, 242], [365, 182], [458, 242], [430, 248], [365, 202], [300, 248]], '#4a3a30', rng, 'rgba(26,18,12,0.8)');
  planks(ctx, 398, 196, 20, 40, '#66563f', '#463a2a', seed + 59);
  blob(ctx, [[322, 300], [322, 258], [348, 258], [348, 300]], '#ffd98a', rng, '#543f16');
  ctx.strokeStyle = '#543f16'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(335, 258); ctx.lineTo(335, 300); ctx.stroke();
  blob(ctx, [[384, 308], [384, 262], [408, 262], [408, 308]], '#3e5e6e', rng, 'rgba(18,34,42,0.8)');

  // The lighthouse: white tower, red bands, dark lamp room, locked door.
  blob(ctx, [[918, 566], [946, 190], [1186, 190], [1214, 566]], '#e9e2d2', rng, 'rgba(70,66,58,0.7)');
  brushStrokes(ctx, 930, 200, 270, 360, ['#fbf6ea', '#cfc4ae', '#b8ab90'], 150, seed + 60, 36);
  for (const [by, bh] of [[258, 58], [392, 62]]) {
    blob(ctx, [[940 - (by - 190) * 0.07, by], [1192 + (by - 190) * 0.07, by],
      [1196 + (by - 190) * 0.07, by + bh], [936 - (by - 190) * 0.07, by + bh]], '#b03a34', rng, 'rgba(90,24,20,0.6)');
    brushStrokes(ctx, 936, by + 4, 262, bh - 8, ['#c2544a', '#8f2c28'], 40, seed + 61 + by, 30);
  }
  stonework(ctx, 906, 516, 320, 54, seed + 62);
  // Gallery deck and lamp room (dark: the lamp is out).
  planks(ctx, 922, 168, 288, 24, '#3a3f4a', '#22262e', seed + 63);
  ctx.strokeStyle = '#22262e'; ctx.lineWidth = 4;
  for (let rx = 934; rx <= 1200; rx += 24) {
    ctx.beginPath(); ctx.moveTo(rx, 168); ctx.lineTo(rx, 132); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(926, 132); ctx.lineTo(1206, 132); ctx.stroke();
  blob(ctx, [[990, 168], [990, 66], [1142, 66], [1142, 168]], '#2c3e50', rng, 'rgba(14,22,32,0.9)');
  for (let i = 0; i < 5; i++) {
    const wx = 998 + i * 29;
    blob(ctx, [[wx, 160], [wx, 76], [wx + 22, 76], [wx + 22, 160]], i === 2 ? '#46586a' : '#35495e', rng);
    blob(ctx, [[wx + 3, 150], [wx + 14, 84], [wx + 20, 90], [wx + 9, 156]], 'rgba(190,220,235,0.35)', rng);
  }
  blob(ctx, [[976, 68], [1066, 14], [1156, 68]], '#8f2c28', rng, 'rgba(60,16,14,0.85)');
  blobEllipse(ctx, 1066, 16, 9, 9, '#d9a83c', rng, '#7d5f1e');
  // Tower windows and the great door.
  for (const wy of [330, 452]) {
    blob(ctx, [[1046, wy], [1046, wy - 44], [1066, wy - 58], [1086, wy - 44], [1086, wy]], '#ffd98a', rng, '#543f16');
    ctx.strokeStyle = '#543f16'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(1066, wy - 56); ctx.lineTo(1066, wy); ctx.stroke();
  }
  blob(ctx, [[1002, 540], [1002, 372], [1032, 318], [1100, 318], [1130, 372], [1130, 540]], '#33505e', rng, 'rgba(14,28,36,0.9)');
  planks(ctx, 1014, 336, 104, 198, '#3e5e6e', '#243c46', seed + 64, false);
  ctx.strokeStyle = '#1d3038'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(1014, 410); ctx.lineTo(1118, 410); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1014, 492); ctx.lineTo(1118, 492); ctx.stroke();
  blobEllipse(ctx, 1066, 368, 20, 24, '#16262e', rng, '#0e1a20');
  blobEllipse(ctx, 1108, 440, 11, 11, '#d9a83c', rng, '#7d5f1e');
  blob(ctx, [[1100, 452], [1116, 452], [1112, 478], [1104, 478]], '#8a6a2e', rng, '#543f16');
  blobEllipse(ctx, 1108, 462, 4, 5, '#241a08', rng);
  // Stone steps to the door.
  stonework(ctx, 986, 540, 160, 20, seed + 65);
  stonework(ctx, 970, 560, 192, 20, seed + 66);

  // Rowboat on the shingle, lantern at the bow, rope to a bollard.
  blobEllipse(ctx, 186, 532, 168, 22, 'rgba(10,16,20,0.4)', rng);
  blob(ctx, [[36, 446], [336, 446], [292, 522], [84, 522]], '#5e7d8a', rng, 'rgba(28,44,52,0.85)');
  blob(ctx, [[36, 446], [336, 446], [324, 474], [52, 474]], '#7d9dab', rng);
  blob(ctx, [[52, 474], [324, 474], [292, 522], [84, 522]], '#46626e', rng);
  brushStrokes(ctx, 50, 450, 270, 66, ['#93b4c2', '#33505e'], 70, seed + 67, 30);
  planks(ctx, 84, 428, 208, 20, '#7d5636', '#4e3319', seed + 68);
  ctx.strokeStyle = '#4e3319'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(188, 436); ctx.lineTo(188, 322); ctx.stroke();
  blob(ctx, [[188, 326], [188, 424], [252, 424]], 'rgba(242,228,200,0.92)', rng, 'rgba(150,120,80,0.7)');
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(188, 330); ctx.lineTo(320, 442); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(188, 330); ctx.lineTo(56, 442); ctx.stroke();
  blob(ctx, [[118, 500], [238, 500], [228, 516], [128, 516]], '#e8e2d2', rng);
  ctx.fillStyle = '#33505e'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('MISO', 178, 513);
  blobEllipse(ctx, 322, 428, 13, 16, '#ffd98a', rng, '#7d5f1e');

  // Supply crates (the crank hides in the top one until taken).
  for (const [cx, cy, cw] of [[356, 452, 128], [452, 462, 96], [392, 392, 104]]) {
    planks(ctx, cx, cy, cw, 80, '#8a6a42', '#57401f', seed + 69 + cx);
    ctx.strokeStyle = '#57401f'; ctx.lineWidth = 6;
    ctx.strokeRect(cx + 4, cy + 4, cw - 8, 72);
    ctx.beginPath(); ctx.moveTo(cx + 4, cy + 4); ctx.lineTo(cx + cw - 4, cy + 76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + cw - 4, cy + 4); ctx.lineTo(cx + 4, cy + 76); ctx.stroke();
  }
  ctx.fillStyle = '#3e2c14'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('GULL ROCK', 444, 436);
  if (!state.flags.crankTaken) {
    ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(420, 396); ctx.lineTo(452, 372); ctx.lineTo(452, 356); ctx.stroke();
  }
  // Oil barrel with stencilled label and a brass tap.
  blob(ctx, [[556, 534], [560, 402], [580, 382], [640, 382], [660, 402], [664, 534]], '#6e4a2e', rng, 'rgba(40,24,10,0.85)');
  brushStrokes(ctx, 562, 390, 96, 140, ['#8a6238', '#4e3319'], 60, seed + 70, 24);
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 9;
  for (const by of [420, 470, 518]) { ctx.beginPath(); ctx.moveTo(558, by); ctx.lineTo(662, by); ctx.stroke(); }
  blobEllipse(ctx, 610, 384, 50, 13, '#8a6238', rng, 'rgba(40,24,10,0.8)');
  ctx.fillStyle = '#f2e4c8'; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('OIL', 610, 462);
  blobEllipse(ctx, 610, 496, 9, 9, '#d9a83c', rng, '#7d5f1e');
  ctx.fillStyle = '#d9a83c'; ctx.fillRect(606, 496, 8, 18);

  // Signpost with two painted arms.
  planks(ctx, 716, 300, 18, 236, '#5d452a', '#3a2a16', seed + 71, false);
  blob(ctx, [[640, 262], [764, 248], [786, 264], [764, 282], [640, 292]], '#e8e2d2', rng, 'rgba(90,80,60,0.8)');
  blob(ctx, [[672, 316], [792, 330], [770, 348], [672, 344]], '#33505e', rng, 'rgba(14,28,36,0.8)');
  ctx.fillStyle = '#33505e'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('LIGHTHOUSE →', 712, 276);
  ctx.fillStyle = '#e8e2d2'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('← HARBOUR', 728, 339);
  blobEllipse(ctx, 725, 296, 10, 10, '#c73e3e', rng, '#7d1e1e');

  // Gull post and tide pool with its spiral shell.
  planks(ctx, 820, 386, 20, 150, '#4e4234', '#2e261c', seed + 72, false);
  blobEllipse(ctx, 830, 388, 22, 9, '#66563f', rng);
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(830, 430, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(830, 430, 11, 0, Math.PI * 2); ctx.stroke();
  blobEllipse(ctx, 254, 562, 140, 38, '#2c5e6e', rng, 'rgba(160,210,220,0.65)');
  blobEllipse(ctx, 254, 558, 118, 29, '#3d7d8c', rng);
  blobEllipse(ctx, 214, 552, 52, 12, 'rgba(200,236,245,0.55)', rng);
  for (let i = 0; i < 9; i++) {
    blobEllipse(ctx, rng.range(150, 360), rng.range(548, 578), rng.range(12, 30), rng.range(5, 10),
      rng.pick(['#5e6e72', '#48605e', '#7d8a84']), rng);
  }
  blobEllipse(ctx, 252, 554, 15, 11, '#f2c9a4', rng, 'rgba(140,80,50,0.7)');
  blobEllipse(ctx, 252, 554, 8, 6, '#e89a7d', rng);
  // Starfish and anemones.
  ctx.fillStyle = '#e08a4a';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    blobEllipse(ctx, 318 + Math.cos(a) * 13, 566 + Math.sin(a) * 7, 10, 5, '#e08a4a', rng);
  }
  blobEllipse(ctx, 318, 566, 8, 6, '#c96e33', rng);
}

function animateCliff(ctx, state, t, seed) {
  drawWaves(ctx, 336, 500, t, seed + 80);
  drawRain(ctx, t, seed + 81, 1);
  // Cottage window and boat lantern flicker against the storm.
  glow(ctx, 335, 280, 74 + Math.sin(t * 4.7) * 8, 'rgba(255,196,92,0.9)', 0.42);
  glow(ctx, 322, 428, 62 + Math.sin(t * 6.3) * 9, 'rgba(255,196,92,0.9)', 0.5);
  drawFlames(ctx, 322, 436, 15, 22, t, seed + 82);
  // Puddle ripples where the rain lands.
  const rng = makeRng(seed + 83);
  ctx.strokeStyle = 'rgba(220,242,250,0.65)';
  for (let i = 0; i < 22; i++) {
    const px = rng.range(60, 1220);
    const py = rng.range(560, 700);
    const ph = (t * 1.6 + rng.next()) % 1;
    ctx.globalAlpha = (1 - ph) * 0.55;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(px, py, 4 + ph * 17, (4 + ph * 17) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawGull(ctx, 830, 372, 1, t);
  // Miso sheltering by the barrel, deeply unimpressed by weather.
  drawCat(ctx, 700, 584, 0.86, t, 1);
}

// -------------------------------------------------------------- lens room

function paintLensRoom(ctx, state, seed) {
  const rng = makeRng(seed * 107 + 31);
  const f = state.flags;
  // Deep indigo iron room, riveted plates and a grating floor.
  gradientRect(ctx, 0, 0, 1280, 720, [[0, '#141c33'], [0.55, '#1f2c4a'], [1, '#11182a']]);
  brushStrokes(ctx, 0, 0, 1280, 520, ['#2c3e66', '#182238', '#3a4f7d'], 240, seed + 91, 46);
  wash(ctx, 640, 250, 430, 280, f.lampLit ? '#8a5a2e' : '#33507d', seed + 92);
  ctx.strokeStyle = 'rgba(90,116,165,0.4)';
  ctx.lineWidth = 3;
  for (const px of [160, 420, 860, 1120]) { ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, 540); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(1280, 128); ctx.stroke();
  ctx.fillStyle = 'rgba(160,186,225,0.65)';
  for (let x = 24; x < 1280; x += 52) {
    ctx.beginPath(); ctx.arc(x, 128, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, 536, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  planks(ctx, 0, 540, 1280, 180, '#2c3247', '#171c2c', seed + 93);
  ctx.strokeStyle = 'rgba(120,142,190,0.35)';
  ctx.lineWidth = 2;
  for (let x = 30; x < 1280; x += 46) { ctx.beginPath(); ctx.moveTo(x, 548); ctx.lineTo(x - 14, 712); ctx.stroke(); }

  // Storm windows: sea, rain-streaked glass, the ship's distant lights.
  for (const [wx, wy, ww, wh] of [[92, 84, 220, 220], [968, 84, 220, 220]]) {
    blob(ctx, [[wx, wy + wh], [wx, wy + 40], [wx + ww / 2, wy], [wx + ww, wy + 40], [wx + ww, wy + wh]],
      '#27435e', rng, 'rgba(90,116,165,0.9)');
    gradientRect(ctx, wx + 8, wy + 16, ww - 16, wh - 24, [[0, '#33506e'], [0.55, '#275e70'], [1, '#1a3a4a']]);
    blob(ctx, [[wx + 8, wy + 150], [wx + 70, wy + 132], [wx + 150, wy + 146], [wx + ww - 8, wy + 138],
      [wx + ww - 8, wy + wh - 8], [wx + 8, wy + wh - 8]], '#1f4c5e', rng);
    for (let i = 0; i < 12; i++) {
      blobEllipse(ctx, wx + rng.range(16, ww - 16), wy + rng.range(150, wh - 18),
        rng.range(14, 40), rng.range(3, 7), 'rgba(232,246,250,0.5)', rng);
    }
    ctx.strokeStyle = '#3a4f7d'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy + 6); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + 4, wy + wh / 2); ctx.lineTo(wx + ww - 4, wy + wh / 2); ctx.stroke();
  }
  // The ship out there, small and brave (left window).
  drawShip(ctx, 202, 252, 0.34, 0, true);

  // The great Fresnel lens: brass frame, prism rings, glass facets.
  blobEllipse(ctx, 640, 566, 240, 30, 'rgba(4,6,14,0.55)', rng);
  planks(ctx, 500, 500, 280, 56, '#3a3f52', '#20243a', seed + 94);
  // Gear mechanism housing with two toothed wheels.
  blob(ctx, [[512, 500], [512, 442], [768, 442], [768, 500]], '#2c3247', rng, 'rgba(120,142,190,0.7)');
  drawGear(ctx, 588, 484, 40, 12, 0.3, f.gearsOiled ? '#c9a24a' : '#6e7688', rng);
  drawGear(ctx, 688, 484, 30, 10, 0.9, f.gearsOiled ? '#b08a3a' : '#5d6579', rng);
  blobEllipse(ctx, 640, 484, 13, 13, '#171c2c', rng, '#8a94ad');
  if (f.crankInstalled) {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(640, 484); ctx.lineTo(700, 440); ctx.lineTo(700, 416); ctx.stroke();
    ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(700, 416); ctx.lineTo(700, 398); ctx.stroke();
  }
  if (f.gearsOiled) {
    for (const [ox, oy] of [[566, 462], [612, 506], [676, 458], [706, 502]]) {
      blobEllipse(ctx, ox, oy, 7, 5, 'rgba(224,168,60,0.8)', rng);
    }
  }
  // Pedestal and rotating table.
  blob(ctx, [[576, 442], [704, 442], [688, 402], [592, 402]], '#454d66', rng, 'rgba(140,160,205,0.7)');
  blobEllipse(ctx, 640, 404, 118, 17, '#59637f', rng, 'rgba(160,186,225,0.7)');
  // Lens body: stacked prism bands in amber, teal and violet glass.
  const lensTop = 62;
  const lensBot = 402;
  const bands = 9;
  for (let i = 0; i < bands; i++) {
    const y0 = lensTop + (lensBot - lensTop) * (i / bands);
    const y1 = lensTop + (lensBot - lensTop) * ((i + 1) / bands);
    const bulge = Math.sin((i + 0.5) / bands * Math.PI) * 34;
    const halfW = 128 + bulge;
    const hue = ['#7db8c4', '#a8c8d8', '#e8c88a', '#f2d894', '#ffe9a8', '#f2d894', '#e8c88a', '#a8c8d8', '#7db8c4'][i];
    blob(ctx, [
      [640 - halfW, y0 + 3], [640 + halfW, y0 + 3],
      [640 + halfW - 12, y1 - 3], [640 - halfW + 12, y1 - 3],
    ], f.lampLit ? hue : shade(hue, 0.52), rng, 'rgba(90,70,30,0.55)', 1.6);
    // Prism facet cuts.
    ctx.strokeStyle = 'rgba(70,54,24,0.4)';
    ctx.lineWidth = 1.8;
    for (let fx = -3; fx <= 3; fx++) {
      ctx.beginPath();
      ctx.moveTo(640 + fx * halfW * 0.26, y0 + 5);
      ctx.lineTo(640 + fx * halfW * 0.23, y1 - 5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,250,230,0.55)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(640 - halfW + 8, y0 + 6); ctx.lineTo(640 + halfW - 8, y0 + 6); ctx.stroke();
  }
  // Brass frame: side pillars, top crown and finial.
  for (const px of [466, 800]) {
    planks(ctx, px, 66, 16, 340, '#8a6a2e', '#543f16', seed + 95 + px, false);
    blobEllipse(ctx, px + 8, 60, 13, 13, '#c9a24a', rng, '#7d5f1e');
  }
  blob(ctx, [[452, 72], [640, 26], [828, 72], [800, 84], [640, 48], [480, 84]], '#6e5526', rng, 'rgba(60,44,14,0.85)');
  blobEllipse(ctx, 640, 30, 11, 14, '#c9a24a', rng, '#7d5f1e');
  // The lamp at the heart of the lens.
  blob(ctx, [[606, 300], [674, 300], [664, 252], [616, 252]], '#8a6a2e', rng, '#543f16');
  blob(ctx, [[618, 252], [662, 252], [656, 196], [624, 196]], f.lampLit ? 'rgba(255,214,140,0.85)' : 'rgba(150,175,205,0.4)', rng, 'rgba(120,90,40,0.8)');
  blob(ctx, [[612, 196], [668, 196], [640, 172]], '#543f16', rng);
  if (!f.lampLit) {
    blobEllipse(ctx, 640, 238, 7, 12, '#3a3f52', rng);
  }

  // Logbook desk with open pages, inkwell, stool and a chart.
  planks(ctx, 64, 452, 268, 24, '#54341e', '#331d0e', seed + 96);
  for (const lx of [82, 292]) planks(ctx, lx, 476, 20, 66, '#452a16', '#2e1a0c', seed + 97 + lx);
  blob(ctx, [[128, 452], [198, 438], [198, 398], [128, 410]], '#f2e8ce', rng, 'rgba(140,116,80,0.8)');
  blob(ctx, [[198, 438], [268, 452], [268, 410], [198, 398]], '#e8dcc0', rng, 'rgba(140,116,80,0.8)');
  ctx.strokeStyle = 'rgba(90,70,44,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(138, 416 + i * 7); ctx.lineTo(188, 408 + i * 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(208, 408 + i * 7); ctx.lineTo(258, 416 + i * 7); ctx.stroke();
  }
  blobEllipse(ctx, 300, 442, 13, 11, '#1d2438', rng, '#4a5e8a');
  ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(302, 438); ctx.quadraticCurveTo(322, 414, 334, 400); ctx.stroke();
  blobEllipse(ctx, 198, 522, 44, 13, '#6e452a', rng, 'rgba(40,22,10,0.8)');
  planks(ctx, 188, 522, 20, 30, '#452a16', '#2e1a0c', seed + 98);
  // Harbour chart pinned to the wall.
  blob(ctx, [[104, 348], [292, 340], [296, 428], [108, 436]], '#e8dcc0', rng, 'rgba(140,116,80,0.8)');
  blob(ctx, [[104, 348], [190, 344], [176, 400], [120, 436], [108, 436]], '#7db0bc', rng);
  ctx.strokeStyle = 'rgba(90,70,44,0.8)'; ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(130, 420); ctx.quadraticCurveTo(200, 380, 268, 362); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#a83c34'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✕', 268, 368);
  ctx.fillStyle = '#543f16'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('GULL ROCK', 214, 424);

  // Pegboard of hanging tools and a coiled rope.
  planks(ctx, 952, 330, 240, 150, '#3a3247', '#221c30', seed + 99);
  for (const [tx, kind] of [[986, 'wrench'], [1032, 'hammer'], [1078, 'saw'], [1128, 'pliers']]) {
    ctx.strokeStyle = '#aab6cc'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    if (kind === 'wrench') {
      ctx.beginPath(); ctx.moveTo(tx, 366); ctx.lineTo(tx, 436); ctx.stroke();
      ctx.beginPath(); ctx.arc(tx, 356, 12, 0.7, Math.PI * 1.75); ctx.stroke();
    } else if (kind === 'hammer') {
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(tx, 380); ctx.lineTo(tx, 448); ctx.stroke();
      blob(ctx, [[tx - 20, 352], [tx + 20, 352], [tx + 20, 374], [tx - 20, 374]], '#6e7688', rng, '#3a4052');
    } else if (kind === 'saw') {
      blob(ctx, [[tx - 8, 356], [tx + 16, 356], [tx + 8, 448], [tx - 8, 448]], '#b9c4d8', rng, 'rgba(70,82,105,0.8)');
      blob(ctx, [[tx - 16, 348], [tx + 20, 348], [tx + 16, 368], [tx - 12, 368]], '#8a5a33', rng);
    } else {
      ctx.beginPath(); ctx.moveTo(tx - 10, 352); ctx.lineTo(tx + 4, 404); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx + 12, 352); ctx.lineTo(tx - 2, 404); ctx.stroke();
      ctx.strokeStyle = '#c73e3e'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(tx + 2, 404); ctx.lineTo(tx + 12, 444); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx - 2, 404); ctx.lineTo(tx - 12, 444); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 7;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(1152, 428, 24 - i * 7, 0, Math.PI * 2); ctx.stroke(); }
  // Stairs down at the right edge, iron treads and a handrail.
  for (let i = 0; i < 5; i++) {
    planks(ctx, 1150 + i * 4, 470 + i * 18, 126 - i * 4, 14, '#454d66', '#272e45', seed + 100 + i);
  }
  ctx.strokeStyle = '#8a94ad'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1148, 392); ctx.lineTo(1274, 486); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(1172 + i * 30, 410 + i * 22); ctx.lineTo(1172 + i * 30, 462 + i * 18); ctx.stroke();
  }
  // Hanging lantern (unlit) and pipes.
  ctx.strokeStyle = '#59637f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(392, 0); ctx.lineTo(392, 96); ctx.stroke();
  blob(ctx, [[372, 150], [412, 150], [404, 100], [380, 100]], 'rgba(150,175,205,0.35)', rng, '#59637f');
  blobEllipse(ctx, 392, 152, 22, 7, '#454d66', rng);
  ctx.strokeStyle = '#454d66'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(880, 0); ctx.lineTo(880, 300); ctx.quadraticCurveTo(880, 340, 920, 340); ctx.lineTo(952, 340); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,186,225,0.4)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(876, 0); ctx.lineTo(876, 296); ctx.stroke();
}

/** Darken a #rrggbb colour by a factor (unlit lens glass). */
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

/** A toothed brass gear with hub and spokes. */
function drawGear(ctx, cx, cy, r, teeth, angle, color, rng) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    ctx.save();
    ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-r * 0.14, -r * 1.16, r * 0.28, r * 0.34);
    ctx.restore();
  }
  blobEllipse(ctx, 0, 0, r, r, color, rng, 'rgba(50,38,12,0.7)');
  blobEllipse(ctx, 0, 0, r * 0.66, r * 0.66, 'rgba(23,28,44,0.85)', rng);
  ctx.strokeStyle = color; ctx.lineWidth = r * 0.2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    ctx.stroke();
  }
  blobEllipse(ctx, 0, 0, r * 0.24, r * 0.24, '#2c3247', rng, 'rgba(200,214,240,0.7)');
  ctx.restore();
}

function animateLensRoom(ctx, state, t, seed) {
  // Rain on both storm windows; the ship's lights bob out at sea.
  for (const wx of [92, 968]) {
    ctx.save();
    ctx.beginPath(); ctx.rect(wx, 84, 220, 220); ctx.clip();
    drawRain(ctx, t, seed + wx, 0.8, [wx, 84, wx + 220, 304]);
    drawWaves(ctx, 226, 292, t, seed + wx + 5, 'rgba(200,232,245,0.6)');
    ctx.restore();
  }
  glow(ctx, 202, 246 + Math.sin(t * 0.9) * 3, 54, 'rgba(255,196,92,0.9)', 0.55);
  if (state.flags.lampLit) {
    drawFlames(ctx, 640, 250, 40, 58, t, seed + 110);
    glow(ctx, 640, 232, 330 + Math.sin(t * 4.2) * 18, 'rgba(255,190,92,0.95)', 0.5);
    // Light spilling sideways through the prisms.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(480, 232, 800, 232);
    beam.addColorStop(0, 'rgba(255,220,150,0)');
    beam.addColorStop(0.5, 'rgba(255,220,150,0.35)');
    beam.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(300, 196, 680, 76);
    ctx.restore();
  } else {
    glow(ctx, 640, 232, 190, 'rgba(120,160,215,0.7)', 0.22);
  }
  // Dust motes drifting in the gloom.
  const rng = makeRng(seed + 111);
  ctx.fillStyle = '#dfe9f8';
  for (let i = 0; i < 34; i++) {
    const mx = (rng.next() * 1280 + Math.sin(t * 0.4 + i) * 16 + 1280) % 1280;
    const my = (rng.next() * 560 + t * 9) % 560;
    ctx.globalAlpha = 0.12 + rng.next() * 0.2;
    ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawCat(ctx, 386, 580, 0.88, t, 1);
}

// ------------------------------------------------------------------- dawn

function paintDawn(ctx, state, seed) {
  const rng = makeRng(seed * 109 + 41);
  // Golden dawn sky, rose clouds, sun climbing over the harbour.
  gradientRect(ctx, 0, 0, 1280, 720, [[0, '#7db0d8'], [0.34, '#f2c98a'], [0.55, '#f7a86b'], [0.72, '#e8836b'], [1, '#5e7d99']]);
  glow(ctx, 1110, 300, 340, 'rgba(255,214,140,0.95)', 0.75);
  blobEllipse(ctx, 1110, 300, 62, 62, '#fff3cf', rng);
  blobEllipse(ctx, 1110, 300, 48, 48, '#ffe9a8', rng);
  for (let i = 0; i < 18; i++) {
    const cx = rng.range(-40, 1320);
    const cy = rng.range(24, 300);
    blobEllipse(ctx, cx, cy, rng.range(90, 230), rng.range(20, 44),
      rng.pick(['rgba(255,214,196,0.75)', 'rgba(247,168,150,0.65)', 'rgba(255,240,220,0.8)', 'rgba(190,170,205,0.55)']), rng);
  }
  brushStrokes(ctx, 0, 0, 1280, 360, ['#ffe0b8', '#f2a88a', '#a8c8e0'], 180, seed + 121, 52);
  // Calm harbour sea with a sun path.
  gradientRect(ctx, 0, 356, 1280, 220, [[0, '#e8a87d'], [0.3, '#7db0bc'], [1, '#3d6e84']]);
  brushStrokes(ctx, 0, 360, 1280, 210, ['#f7c98a', '#5e93a8', '#a8d0dc'], 260, seed + 122, 44);
  for (let i = 0; i < 30; i++) {
    const sy = 368 + i * 6.4;
    blobEllipse(ctx, 1110 + rng.jitter(30 + i * 4), sy, rng.range(26, 74) + i * 2, 4.5,
      'rgba(255,232,180,0.65)', rng);
  }
  // Distant harbour cottages and headlands.
  blob(ctx, [[0, 372], [220, 330], [420, 358], [520, 372], [520, 420], [0, 420]], '#5e6e84', rng);
  for (let i = 0; i < 9; i++) {
    const hx = 36 + i * 48 + rng.jitter(8);
    const hy = 356 - Math.abs(i - 4) * 3;
    blob(ctx, [[hx, hy], [hx + 34, hy], [hx + 34, hy - 24], [hx, hy - 24]], rng.pick(['#e8dcc2', '#d9c8ae', '#f2e4c8']), rng);
    blob(ctx, [[hx - 4, hy - 24], [hx + 17, hy - 40], [hx + 38, hy - 24]], '#8f4a3a', rng);
    blob(ctx, [[hx + 12, hy - 16], [hx + 22, hy - 16], [hx + 22, hy - 4], [hx + 12, hy - 4]], '#ffd98a', rng);
  }
  blob(ctx, [[1180, 380], [1280, 344], [1280, 440], [1180, 440]], '#4a5e74', rng);
  // The safe ship at anchor, sails glowing (bobbing drawn in animate).
  // Gallery deck foreground: iron floor, railing, bunting.
  planks(ctx, 0, 548, 1280, 172, '#4a4038', '#2c2620', seed + 123);
  brushStrokes(ctx, 0, 552, 1280, 168, ['#6e5a44', '#3a322a', '#8a6e4e'], 140, seed + 124, 34);
  gradientRect(ctx, 0, 548, 1280, 172, [[0, 'rgba(255,196,120,0.20)'], [1, 'rgba(30,20,26,0.4)']]);
  // The lit lamp room at the left, beam sweeping in animate.
  blob(ctx, [[96, 548], [110, 380], [302, 380], [316, 548]], '#e9e2d2', rng, 'rgba(90,80,66,0.7)');
  blob(ctx, [[104, 452], [308, 452], [312, 500], [100, 500]], '#b03a34', rng);
  planks(ctx, 84, 356, 244, 26, '#3a3f4a', '#22262e', seed + 125);
  blob(ctx, [[126, 356], [126, 168], [286, 168], [286, 356]], '#f7c96b', rng, 'rgba(120,80,20,0.85)');
  for (let i = 0; i < 4; i++) {
    const wx = 136 + i * 38;
    blob(ctx, [[wx, 348], [wx, 178], [wx + 30, 178], [wx + 30, 348]], i % 2 ? '#ffd98a' : '#f2b63c', rng);
    blob(ctx, [[wx + 4, 330], [wx + 18, 196], [wx + 26, 204], [wx + 12, 338]], 'rgba(255,250,230,0.65)', rng);
  }
  blobEllipse(ctx, 206, 262, 34, 44, '#fff3cf', rng);
  blob(ctx, [[110, 170], [206, 108], [302, 170]], '#8f2c28', rng, 'rgba(60,16,14,0.85)');
  blobEllipse(ctx, 206, 110, 10, 10, '#d9a83c', rng, '#7d5f1e');
  // Railing across the deck with lantern posts.
  ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(330, 512); ctx.lineTo(1280, 512); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(330, 552); ctx.lineTo(1280, 552); ctx.stroke();
  for (let rx = 356; rx < 1280; rx += 52) {
    ctx.beginPath(); ctx.moveTo(rx, 512); ctx.lineTo(rx, 596); ctx.stroke();
  }
  // Bunting strung from the lamp room to a deck post.
  ctx.strokeStyle = 'rgba(60,44,30,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(300, 190); ctx.quadraticCurveTo(640, 300, 1010, 430); ctx.stroke();
  const flagColors = ['#c73e3e', '#f2b63c', '#2e7d8c', '#f2e4c8', '#7d4a8a'];
  for (let i = 0; i < 13; i++) {
    const bt = i / 12;
    const fx = (1 - bt) * (1 - bt) * 300 + 2 * (1 - bt) * bt * 640 + bt * bt * 1010;
    const fy = (1 - bt) * (1 - bt) * 190 + 2 * (1 - bt) * bt * 300 + bt * bt * 430;
    blob(ctx, [[fx - 15, fy], [fx + 15, fy + 4], [fx, fy + 36]], flagColors[i % flagColors.length], rng, 'rgba(60,44,30,0.5)');
  }
  planks(ctx, 998, 420, 22, 150, '#4e4234', '#2e261c', seed + 126, false);
  blobEllipse(ctx, 1009, 412, 15, 18, '#ffd98a', rng, '#7d5f1e');
  // Coiled rope, crate and a mug of tea left for the keeper.
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 8;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(880, 600, 34 - i * 9, 0, Math.PI * 2); ctx.stroke(); }
  planks(ctx, 1120, 560, 96, 66, '#8a6a42', '#57401f', seed + 127);
  blob(ctx, [[1152, 560], [1184, 560], [1180, 536], [1156, 536]], '#eef2f4', rng, 'rgba(70,100,130,0.6)');
  blobEllipse(ctx, 1168, 536, 14, 4.5, '#8a5a33', rng);
}

function animateDawn(ctx, state, t, seed) {
  // The beam sweeps the calm harbour, twice a minute, slow and proud.
  const ang = Math.sin(t * 0.55) * 0.34 - 0.06;
  ctx.save();
  ctx.translate(206, 262);
  ctx.rotate(ang);
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(0, 0, 1080, 0);
  beam.addColorStop(0, 'rgba(255,236,180,0.62)');
  beam.addColorStop(0.55, 'rgba(255,224,150,0.28)');
  beam.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(1080, -128);
  ctx.lineTo(1080, 128);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  glow(ctx, 206, 262, 210 + Math.sin(t * 3.4) * 14, 'rgba(255,214,140,0.95)', 0.55);
  drawFlames(ctx, 206, 292, 44, 62, t, seed + 130);
  // Ship bobbing at anchor, gulls stitching the sky, sea sparkle.
  drawShip(ctx, 800, 408, 1.02, t, true);
  drawWaves(ctx, 392, 540, t * 0.6, seed + 131, 'rgba(255,240,214,0.75)');
  const rng = makeRng(seed + 132);
  ctx.strokeStyle = 'rgba(46,58,78,0.85)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const gx = ((rng.next() * 1400 + t * (22 + i * 4)) % 1420) - 70;
    const gy = 90 + rng.next() * 170 + Math.sin(t * 1.7 + i * 2) * 9;
    const flap = Math.sin(t * 6 + i * 1.9) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 17, gy + flap);
    ctx.quadraticCurveTo(gx - 6, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 5, gx + 17, gy + flap);
    ctx.stroke();
  }
  glow(ctx, 1110, 300, 190 + Math.sin(t * 1.8) * 16, 'rgba(255,224,160,0.95)', 0.5);
  drawCat(ctx, 466, 548, 0.98, t, 1);
}

export { drawShip, drawGull, clamp };
