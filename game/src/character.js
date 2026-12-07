// character.js — Wren, the keeper's apprentice, painted in code.
// Yellow raincoat with hood and toggles, red scarf, striped socks, boots,
// bobbed hair and a determined face. The walk cycle swings legs and arms,
// bobs the body and sways the coat hem; she flips with direction and
// scales gently with depth so the painted scenes feel three-dimensional.

import { makeRng } from './rng.js';
import { blob, blobEllipse } from './art.js';

/**
 * Draw Wren with feet at (x, y). `phase` drives the walk cycle (radians),
 * `walking` blends leg/arm swing, `facing` is 1 (right) or -1 (left),
 * `scale` is the depth scale. Height is roughly 168px at scale 1.
 */
export function drawWren(ctx, x, y, phase, walking, facing, scale, t = 0) {
  const rng = makeRng(31415);
  const swing = walking ? Math.sin(phase) : 0;
  const swing2 = walking ? Math.sin(phase + Math.PI) : 0;
  const bob = walking ? Math.abs(Math.cos(phase)) * 5 : Math.sin(t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  // Soft painted shadow under the boots.
  ctx.fillStyle = 'rgba(10,8,20,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);

  // Back leg + boot (darker, behind the coat).
  drawLeg(ctx, -8 + swing2 * 15, -58, swing2, '#8a4a2b', '#5d3220', rng);
  // Back arm swinging opposite.
  drawArm(ctx, -17, -118, swing * 0.55, '#d99a26', rng);

  // Raincoat body: A-line, wider at the hem, hem swaying as she walks.
  const hemSway = walking ? Math.sin(phase) * 5 : Math.sin(t * 1.8) * 1.5;
  blob(ctx, [
    [-21, -128], [21, -128], [30 + hemSway, -52], [18, -46],
    [-18, -46], [-30 + hemSway, -52],
  ], '#f2b63c', rng, 'rgba(122,74,10,0.65)', 2);
  // Coat shading: warm shadow down the back, highlight down the front.
  blob(ctx, [[-21, -128], [-6, -128], [-12, -48], [-27 + hemSway, -52]], 'rgba(196,124,24,0.55)', rng);
  blob(ctx, [[8, -128], [20, -128], [28 + hemSway, -54], [14, -48]], 'rgba(255,220,120,0.5)', rng);
  // Front placket and wooden toggles.
  ctx.strokeStyle = 'rgba(122,74,10,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(3, -126); ctx.lineTo(5 + hemSway * 0.4, -50); ctx.stroke();
  for (const ty of [-112, -92, -72]) {
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.ellipse(4, ty, 7, 3.2, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d3a14'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-4, ty - 3); ctx.lineTo(12, ty + 3); ctx.stroke();
  }
  // Pocket with a handkerchief corner.
  blob(ctx, [[12, -78], [26, -78], [25, -60], [13, -60]], '#e0a52e', rng, 'rgba(122,74,10,0.6)');
  blob(ctx, [[16, -78], [22, -86], [24, -78]], '#f6ecd2', rng);

  // Front leg + boot over the coat hem.
  drawLeg(ctx, 9 + swing * 15, -58, swing, '#a85a33', '#6e3d22', rng);
  // Front arm.
  drawArm(ctx, 18, -118, swing2 * 0.55, '#f2b63c', rng);

  // Red scarf: wrap at the neck and a tail flying behind.
  const scarfWave = Math.sin(t * 3.1 + phase * 0.4) * 4;
  blob(ctx, [[-14, -132], [-38, -122 + scarfWave], [-44, -104 + scarfWave * 1.4], [-20, -116]], '#c73e3e', rng, 'rgba(110,26,26,0.7)');
  blob(ctx, [[-44, -104 + scarfWave * 1.4], [-36, -96 + scarfWave], [-28, -108]], '#a83232', rng);
  blobEllipse(ctx, 0, -130, 19, 9, '#d94f4f', rng, 'rgba(110,26,26,0.7)');
  blobEllipse(ctx, -3, -133, 15, 6, '#e86a5a', rng);

  // Head: face, hair bob, hood resting behind, determined expression.
  blobEllipse(ctx, -13, -146, 17, 22, '#e0a52e', rng, 'rgba(122,74,10,0.55)'); // hood
  blobEllipse(ctx, 2, -148, 19, 21, '#f4c49a', rng, 'rgba(140,84,44,0.45)'); // face
  // Hair: dark bob with a fringe and a side sweep.
  blob(ctx, [[-17, -152], [-15, -170], [4, -176], [20, -166], [21, -150], [12, -158], [2, -154], [-8, -158], [-14, -146]], '#4a2e22', rng);
  blob(ctx, [[-17, -154], [-19, -130], [-11, -128], [-10, -150]], '#4a2e22', rng);
  blob(ctx, [[14, -162], [21, -150], [19, -134], [13, -140]], '#5d3a2a', rng);
  // Eyes looking toward travel, brows set with purpose, small smile.
  ctx.fillStyle = '#241a14';
  ctx.beginPath(); ctx.ellipse(9, -148, 2.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(18, -148, 2.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(10, -150, 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(19, -150, 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a2e22'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(5, -155); ctx.lineTo(13, -153.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(15, -154.6); ctx.lineTo(21, -155.6); ctx.stroke();
  // Nose, cheek blush, mouth.
  ctx.strokeStyle = 'rgba(160,96,52,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(15, -146); ctx.quadraticCurveTo(17.4, -141, 14.6, -140); ctx.stroke();
  ctx.fillStyle = 'rgba(232,130,110,0.5)';
  ctx.beginPath(); ctx.ellipse(5, -140, 5, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a4a3a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(12, -136, 5, 0.25, Math.PI - 0.7); ctx.stroke();
  // Ear and a tiny brass earring.
  blobEllipse(ctx, -8, -146, 4, 5.4, '#eda97e', rng);
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath(); ctx.arc(-8, -139, 2.2, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

/** One leg: trouser, striped sock and a wellington boot, swinging. */
function drawLeg(ctx, hipX, hipY, swing, trouser, boot, rng) {
  const kneeX = hipX + swing * 7;
  const footX = hipX + swing * 16;
  const lift = Math.max(0, swing) * 7;
  ctx.strokeStyle = trouser;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.quadraticCurveTo(kneeX, hipY + 26, footX, -16 - lift);
  ctx.stroke();
  // Striped sock peeking above the boot.
  ctx.strokeStyle = '#c73e3e';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(footX - swing * 2, -24 - lift);
  ctx.lineTo(footX, -15 - lift);
  ctx.stroke();
  ctx.strokeStyle = '#f6ecd2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(footX - swing * 1.4, -20 - lift);
  ctx.lineTo(footX - swing * 0.6, -17 - lift);
  ctx.stroke();
  // Boot with a toe pointing the way she walks.
  blob(ctx, [
    [footX - 7, -18 - lift], [footX + 6, -18 - lift], [footX + 7, -5 - lift],
    [footX + 17, -3 - lift], [footX + 17, 0 - lift], [footX - 7, 0 - lift],
  ], boot, rng, 'rgba(40,20,8,0.6)', 1.4);
  ctx.fillStyle = 'rgba(255,230,180,0.35)';
  ctx.fillRect(footX - 5, -17 - lift, 3.4, 12);
}

/** One raincoat sleeve with cuff and a small hand, swinging as she walks. */
function drawArm(ctx, shoulderX, shoulderY, swing, sleeve, rng) {
  const elbowX = shoulderX + swing * 16;
  const handX = shoulderX + swing * 26 + 3;
  const handY = shoulderY + 46 - Math.abs(swing) * 6;
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.quadraticCurveTo(elbowX, shoulderY + 24, handX, handY - 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122,74,10,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - 2, handY - 10);
  ctx.lineTo(handX + 1, handY - 4);
  ctx.stroke();
  blobEllipse(ctx, handX + 1, handY + 2, 6, 7, '#f4c49a', rng, 'rgba(140,84,44,0.4)');
}

/** Depth scale from feet y: nearer the viewer, slightly larger. */
export function depthScale(y) {
  return 0.88 + ((y - 492) / 104) * 0.24;
}
