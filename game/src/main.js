// main.js — engine for THE LAST LANTERN: canvas scaling, the frame loop,
// click-to-walk input, keyboard controls, scene fades and ?shot= posing.
// Rules live in state.js, painting in scenes.js/art.js/character.js,
// overlay in hud.js, sound in audio.js. This file only wires them up.

import {
  createGame, resetGame, introLines, say, tickDialogue, advanceDialogue,
  selectItem, hint, hotspotAt, nearestHotspot, walkTo, tickWalk, nudge,
  interact, applyShot, ITEMS, INVENTORY_Y, DIALOGUE_Y,
} from './state.js';
import { paintSceneStatic, drawSceneAnimated, sceneSignature } from './scenes.js';
import { drawWren, depthScale } from './character.js';
import {
  drawHotspotMarkers, drawObjective, drawButtons, drawDialogue,
  drawInventory, drawTitle, drawEndingCard, slotAt,
  HINT_BUTTON, MUTE_BUTTON, PLAY_AGAIN,
} from './hud.js';
import { drawItemIcon } from './art.js';
import { LanternAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');
const state = createGame(seed);
const audio = new LanternAudio();
let time = 0;
let fade = 0;
let hoverSlot = -1;
let mouse = { x: 640, y: 360 };
const keys = new Set();

if (shot && applyShot(state, shot)) {
  time = 2.4; // fixed phase: screenshots compose identically every load
} else {
  say(state, introLines());
  state.dialogue.shown = state.dialogue.text.length;
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let view = { scale: 1, ox: 0, oy: 0 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / 1280, canvas.height / 720);
  view = {
    scale,
    ox: (canvas.width - 1280 * scale) / 2,
    oy: (canvas.height - 720 * scale) / 2,
  };
}
window.addEventListener('resize', resize);
resize();

/** Screen pixels -> logical 1280x720 game coordinates. */
function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

// Pre-rendered static scene layer, rebuilt only when its signature flips.
let staticCanvas = null;
let staticSignature = '';
function staticLayer() {
  const sig = sceneSignature(state);
  if (sig !== staticSignature || !staticCanvas) {
    staticCanvas = document.createElement('canvas');
    staticCanvas.width = 1280;
    staticCanvas.height = 720;
    paintSceneStatic(staticCanvas.getContext('2d'), state, seed);
    staticSignature = sig;
  }
  return staticCanvas;
}

/** Run an interaction and route its events to sound and scene fades. */
function doInteract(hotspotId, usedItem) {
  const before = state.scene;
  const events = interact(state, hotspotId, usedItem);
  if (usedItem) state.selected = null;
  for (const event of events) {
    if (event === 'scene') {
      fade = 1;
      audio.setScene(state.scene);
    } else {
      audio.play(event);
    }
  }
  if (state.scene !== before) fade = Math.max(fade, 0.9);
  updateStatus();
}

function updateStatus() {
  if (status) {
    status.textContent = state.dialogue.active
      ? `${state.dialogue.who}: ${state.dialogue.text}`
      : 'The Last Lantern';
  }
}

function beginIfTitle() {
  if (!state.title) return false;
  state.title = false;
  say(state, introLines());
  audio.unlock();
  audio.setScene(state.scene);
  audio.play('chime');
  updateStatus();
  return true;
}

canvas.addEventListener('pointermove', (event) => {
  mouse = toGame(event);
  const h = mouse.y < INVENTORY_Y ? hotspotAt(state, mouse.x, mouse.y) : null;
  if (!shot) state.hoverId = h ? h.id : null;
  hoverSlot = slotAt(state, mouse.x, mouse.y);
  canvas.style.cursor = h || hoverSlot >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  state.selected = null;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toGame(event);
  mouse = p;
  audio.unlock();
  audio.setScene(state.scene);
  if (beginIfTitle()) return;
  if (event.button === 2) { state.selected = null; return; }

  // Ending card button.
  if (state.flags.ended
    && p.x >= PLAY_AGAIN.x && p.x <= PLAY_AGAIN.x + PLAY_AGAIN.w
    && p.y >= PLAY_AGAIN.y && p.y <= PLAY_AGAIN.y + PLAY_AGAIN.h) {
    resetGame(state);
    fade = 1;
    audio.setScene(state.scene);
    audio.play('chime');
    updateStatus();
    return;
  }
  // Hint and mute buttons.
  if (p.x >= HINT_BUTTON.x && p.x <= HINT_BUTTON.x + HINT_BUTTON.w
    && p.y >= HINT_BUTTON.y && p.y <= HINT_BUTTON.y + HINT_BUTTON.h) {
    hint(state);
    audio.play('meow');
    updateStatus();
    return;
  }
  if (p.x >= MUTE_BUTTON.x && p.x <= MUTE_BUTTON.x + MUTE_BUTTON.w
    && p.y >= MUTE_BUTTON.y && p.y <= MUTE_BUTTON.y + MUTE_BUTTON.h) {
    state.muted = audio.setMuted(!state.muted);
    return;
  }
  // Inventory shelf: select an item, or examine it on a second click.
  if (p.y >= INVENTORY_Y) {
    const slot = slotAt(state, p.x, p.y);
    const item = slot >= 0 ? state.inventory[slot] : null;
    if (item) {
      if (state.selected === item) {
        state.selected = null;
        say(state, [{ who: 'Wren', text: ITEMS[item].look }]);
      } else {
        selectItem(state, item);
        audio.play('click');
      }
      updateStatus();
    }
    return;
  }
  // Dialogue box: advance the line.
  if (state.dialogue.active && p.y >= DIALOGUE_Y && p.x >= 150 && p.x <= 1130) {
    advanceDialogue(state);
    audio.play('click');
    updateStatus();
    return;
  }
  // Hotspot: walk to its stand point, then interact on arrival.
  const h = hotspotAt(state, p.x, p.y);
  if (h) {
    const usedItem = state.selected;
    const dist = Math.hypot(h.standX - state.player.x, h.standY - state.player.y);
    if (dist < 34) {
      doInteract(h.id, usedItem);
    } else {
      state.pendingItem = usedItem;
      walkTo(state, h.standX, h.standY, h.id);
      audio.play('click');
    }
    return;
  }
  // Open ground: walk there (and let a click also finish the line).
  if (state.dialogue.active) advanceDialogue(state);
  walkTo(state, p.x, Math.max(p.y, 500));
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  audio.unlock();
  audio.setScene(state.scene);
  if (beginIfTitle() && key !== 'm') return;
  if (key === 'h') { hint(state); audio.play('meow'); }
  else if (key === 'm') state.muted = audio.setMuted(!state.muted);
  else if (key === 'escape') state.selected = null;
  else if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (state.flags.ended) { resetGame(state); fade = 1; audio.setScene(state.scene); }
    else advanceDialogue(state);
  } else if (key === 'e') {
    const h = nearestHotspot(state);
    if (h) {
      const dist = Math.hypot(h.standX - state.player.x, h.standY - state.player.y);
      if (dist < 60) doInteract(h.id, state.selected);
      else { state.pendingItem = state.selected; walkTo(state, h.standX, h.standY, h.id); }
    }
  } else if (/^[1-8]$/.test(key)) {
    selectItem(state, Number(key));
    audio.play('click');
  }
  updateStatus();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    time += dt;
    if (!state.title) {
      // Keyboard walking (A/D or arrows) nudges Wren directly.
      const dir = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
        - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      if (dir !== 0) nudge(state, dir, dt);
      else if (state.player.walking === false && state.player.pending === null) {
        // idle: nothing to advance but the clock below
      }
      const arrived = tickWalk(state, dt);
      if (arrived) {
        const usedItem = state.pendingItem || null;
        state.pendingItem = null;
        doInteract(arrived, usedItem);
      }
      tickDialogue(state, dt);
      audio.tickMusic(dt, state.scene);
    }
    fade = Math.max(0, fade - dt * 1.7);
  }

  // ---- draw ----
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.beginPath();
  ctx.rect(0, 0, 1280, 720);
  ctx.clip();
  ctx.drawImage(staticLayer(), 0, 0);
  drawSceneAnimated(ctx, state, time, seed);
  // Walk target ripple.
  if (state.player.walking && !shot) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,233,168,0.85)';
    ctx.lineWidth = 3;
    const r = 12 + Math.sin(time * 7) * 4;
    ctx.beginPath();
    ctx.ellipse(state.player.targetX, state.player.targetY, r, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const p = state.player;
  drawWren(ctx, p.x, p.y, p.phase, p.walking, p.facing, depthScale(p.y), time);
  drawEndingCard(ctx, state, time);
  drawHotspotMarkers(ctx, state, time);
  drawObjective(ctx, state, time);
  drawButtons(ctx, state);
  drawDialogue(ctx, state, time);
  drawInventory(ctx, state, time, hoverSlot);
  if (state.selected && !shot) {
    drawItemIcon(ctx, state.selected, mouse.x + 26, mouse.y + 22, time);
  }
  if (state.title) drawTitle(ctx, state, time);
  if (fade > 0) {
    ctx.fillStyle = `rgba(8,10,20,${(fade * 0.88).toFixed(3)})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  requestAnimationFrame(frame);
}
updateStatus();
requestAnimationFrame(frame);
