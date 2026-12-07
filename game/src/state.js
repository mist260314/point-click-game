// state.js — the whole adventure as pure logic: scenes, hotspots, inventory,
// the puzzle chain, dialogue queue, objectives and Miso's hints.
// Nothing here touches the DOM, so headless tests drive the real game rules.
// Story: a storm has drowned the lamp on Gull Rock. Wren, the keeper's
// apprentice, and Miso the cat must relight it before the midnight ship
// reaches the rocks. Key in the teapot, oil in the barrel, crank in the
// crate, oil the gears, fit the crank, strike a match, turn — dawn.

import { clamp } from './rng.js';

export const W = 1280;
export const H = 720;
export const INVENTORY_Y = 644; // wooden shelf strip occupies 644..720
export const DIALOGUE_Y = 552; // dialogue box sits just above the shelf

/** Every carryable thing, with the line Wren says when you examine it. */
export const ITEMS = {
  matches: { name: 'Matches', look: 'Keeper\'s matches, dry as kindling. Three left. No pressure.' },
  watch: { name: 'Pocket Watch', look: 'Twenty to midnight. The ship is out there somewhere in the rain.' },
  brassKey: { name: 'Brass Key', look: 'Heavy, warm from the teapot. It smells faintly of Earl Grey.' },
  oilCan: { name: 'Oil Can', look: 'The keeper\'s oil can. Empty, and it rattles when I shake it.' },
  oilCanFull: { name: 'Oil Can (full)', look: 'Full of lamp oil. Sloshes like a tiny, helpful sea.' },
  crank: { name: 'Crank Handle', look: 'A crank handle, crusted with salt. It wants a machine to turn.' },
  shell: { name: 'Spiral Shell', look: 'A perfect spiral shell from the tide pool. It hums with the sea.' },
  feather: { name: 'Gull Feather', look: 'One white feather. The gull pretended not to notice.' },
  marble: { name: 'Glass Marble', look: 'A blue glass marble from under the rug. A tiny trapped ocean.' },
};

/**
 * Hotspots per scene: the clickable rectangle, where Wren stands to use it,
 * and the label tag shown on hover. Rectangles match the painted art in
 * scenes.js. `glint` is where the sparkle sits so screenshots read "usable".
 */
export const HOTSPOTS = {
  cottage: [
    { id: 'fireplace', label: 'Fireplace', x: 52, y: 168, w: 218, h: 312, standX: 300, standY: 548, glint: [160, 380] },
    { id: 'bookshelf', label: "Keeper's Log", x: 322, y: 104, w: 196, h: 336, standX: 420, standY: 548, glint: [420, 210] },
    { id: 'window', label: 'Round Window', x: 556, y: 76, w: 176, h: 176, standX: 644, standY: 540, glint: [644, 140] },
    { id: 'teapot', label: 'Teapot', x: 742, y: 300, w: 150, h: 110, standX: 790, standY: 552, glint: [818, 330] },
    { id: 'oilShelf', label: 'Oil Can', x: 938, y: 150, w: 150, h: 120, standX: 1000, standY: 548, glint: [1012, 196] },
    { id: 'cat', label: 'Miso the Cat', x: 952, y: 392, w: 168, h: 128, standX: 930, standY: 556, glint: [1036, 430] },
    { id: 'rug', label: 'Woven Rug', x: 500, y: 520, w: 300, h: 62, standX: 640, standY: 560, glint: [612, 548] },
    { id: 'door', label: 'Door to the Cliff', x: 1146, y: 138, w: 118, h: 392, standX: 1120, standY: 548, glint: [1162, 340] },
  ],
  cliff: [
    { id: 'cottage', label: 'Keeper\'s Cottage', x: 286, y: 168, w: 158, h: 140, standX: 360, standY: 520, glint: [364, 220] },
    { id: 'rowboat', label: 'Rowboat', x: 36, y: 368, w: 300, h: 158, standX: 220, standY: 548, glint: [180, 430] },
    { id: 'crate', label: 'Supply Crate', x: 356, y: 392, w: 186, h: 140, standX: 450, standY: 552, glint: [450, 440] },
    { id: 'barrel', label: 'Oil Barrel', x: 556, y: 378, w: 108, h: 156, standX: 610, standY: 552, glint: [610, 420] },
    { id: 'signpost', label: 'Signpost', x: 678, y: 248, w: 96, h: 280, standX: 726, standY: 552, glint: [726, 300] },
    { id: 'gull', label: 'Gull on a Post', x: 786, y: 300, w: 92, h: 190, standX: 832, standY: 552, glint: [832, 330] },
    { id: 'tidepool', label: 'Tide Pool', x: 120, y: 524, w: 268, h: 72, standX: 280, standY: 572, glint: [252, 552] },
    { id: 'lighthouseDoor', label: 'Lighthouse Door', x: 1002, y: 318, w: 128, h: 222, standX: 1066, standY: 552, glint: [1112, 432] },
  ],
  lens: [
    { id: 'logbook', label: 'Logbook Desk', x: 64, y: 372, w: 268, h: 160, standX: 220, standY: 552, glint: [198, 420] },
    { id: 'stormWindow', label: 'Storm Window', x: 92, y: 84, w: 220, h: 220, standX: 220, standY: 540, glint: [202, 180] },
    { id: 'lensGlass', label: 'Fresnel Lens', x: 452, y: 56, w: 376, h: 372, standX: 640, standY: 556, glint: [560, 160] },
    { id: 'lamp', label: 'The Lamp', x: 572, y: 176, w: 136, h: 150, standX: 640, standY: 556, glint: [640, 250] },
    { id: 'gears', label: 'Gear Mechanism', x: 500, y: 428, w: 280, h: 122, standX: 640, standY: 560, glint: [640, 486] },
    { id: 'tools', label: 'Hanging Tools', x: 952, y: 150, w: 240, h: 260, standX: 1060, standY: 552, glint: [1072, 260] },
    { id: 'stairs', label: 'Stairs Down', x: 1148, y: 380, w: 120, h: 170, standX: 1140, standY: 552, glint: [1208, 460] },
  ],
  dawn: [
    { id: 'ship', label: 'The Ship, Safe', x: 640, y: 268, w: 330, h: 190, standX: 560, standY: 556, glint: [800, 330] },
    { id: 'beamLamp', label: 'The Lit Lamp', x: 96, y: 120, w: 220, h: 260, standX: 340, standY: 556, glint: [206, 220] },
    { id: 'misoDawn', label: 'Miso the Cat', x: 392, y: 452, w: 150, h: 96, standX: 470, standY: 560, glint: [466, 486] },
    { id: 'sunrise', label: 'Sunrise', x: 980, y: 120, w: 260, h: 220, standX: 900, standY: 556, glint: [1110, 220] },
  ],
};

/** Where Wren may walk in each scene (feet position, logical pixels). */
export const WALK_BOUNDS = {
  cottage: { x0: 70, x1: 1210, y0: 500, y1: 592 },
  cliff: { x0: 60, x1: 1220, y0: 492, y1: 596 },
  lens: { x0: 70, x1: 1210, y0: 500, y1: 592 },
  dawn: { x0: 80, x1: 1200, y0: 500, y1: 592 },
};

/** A fresh game: cottage, matches and pocket watch already in the shelf. */
export function createGame(seed = 1) {
  return {
    seed,
    scene: 'cottage',
    title: true,
    muted: false,
    elapsed: 0,
    hintsUsed: 0,
    inventory: ['matches', 'watch'],
    selected: null,
    keepsakes: [],
    flags: {
      logRead: false, catTalked: false, keyTaken: false, oilCanTaken: false,
      crankTaken: false, oilFilled: false, doorUnlocked: false,
      gearsOiled: false, crankInstalled: false, lampLit: false,
      beamOn: false, ended: false,
    },
    player: { x: 640, y: 556, targetX: 640, targetY: 556, facing: 1, walking: false, phase: 0, pending: null },
    dialogue: { queue: [], who: '', text: '', shown: 0, active: false },
    hoverId: null,
    message: '',
  };
}

/** Reset to a brand-new game in place (Play Again), keeping seed and mute. */
export function resetGame(state) {
  const fresh = createGame(state.seed);
  fresh.muted = state.muted;
  fresh.title = false;
  Object.assign(state, fresh);
  say(state, introLines());
  return state;
}

export function introLines() {
  return [
    { who: 'Wren', text: 'The lamp went out in the storm… and the ship comes at midnight.' },
    { who: 'Miso', text: 'Mrrp. (Translation: then we had better relight it, keeper.)' },
  ];
}

/** Queue dialogue lines; the first starts typing immediately. */
export function say(state, lines) {
  const list = Array.isArray(lines) ? lines : [lines];
  state.dialogue.queue = list.map((l) => (typeof l === 'string' ? { who: 'Wren', text: l } : l));
  const first = state.dialogue.queue.shift();
  if (first) {
    state.dialogue.who = first.who;
    state.dialogue.text = first.text;
    state.dialogue.shown = 0;
    state.dialogue.active = true;
  } else {
    state.dialogue.active = false;
  }
}

/** Typewriter: reveal characters over time. Returns true while typing. */
export function tickDialogue(state, dt) {
  const d = state.dialogue;
  if (!d.active) return false;
  if (d.shown < d.text.length) {
    d.shown = Math.min(d.text.length, d.shown + dt * 58);
    return true;
  }
  return false;
}

/** Click / Space: finish the line, or move to the next, or close. */
export function advanceDialogue(state) {
  const d = state.dialogue;
  if (!d.active) return false;
  if (d.shown < d.text.length) { d.shown = d.text.length; return true; }
  const next = d.queue.shift();
  if (next) { d.who = next.who; d.text = next.text; d.shown = 0; }
  else { d.active = false; d.text = ''; d.who = ''; }
  return true;
}

export const has = (state, item) => state.inventory.includes(item);

export function give(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}

export function takeAway(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selected === item) state.selected = null;
}

/** Select / deselect an inventory item by id or by 1-based slot number. */
export function selectItem(state, itemOrSlot) {
  const item = typeof itemOrSlot === 'number' ? state.inventory[itemOrSlot - 1] : itemOrSlot;
  if (!item || !has(state, item)) return null;
  state.selected = state.selected === item ? null : item;
  return state.selected;
}

/** The current objective banner text, derived from puzzle progress. */
export function objective(state) {
  const f = state.flags;
  if (f.ended) return 'Objective: Watch the dawn. The ship is safe.';
  if (f.lampLit) return 'Objective: Turn the crank — set the beam sweeping!';
  if (f.crankInstalled) return 'Objective: Light the lamp with a match.';
  if (f.gearsOiled) return 'Objective: Fit the crank handle to the mechanism.';
  if (f.doorUnlocked) return 'Objective: Oil the gear mechanism in the lens room.';
  if (f.oilFilled && f.crankTaken && f.keyTaken) return 'Objective: Unlock the lighthouse door with the brass key.';
  if (f.keyTaken && f.oilCanTaken && !f.oilFilled) return 'Objective: Fill the oil can at the barrel on the cliff.';
  if (f.keyTaken && !f.crankTaken) return 'Objective: Search the cliff — the crank handle is missing.';
  if (!f.logRead && !f.catTalked) return 'Objective: Read the keeper\'s log — or ask Miso.';
  if (!f.keyTaken) return 'Objective: Find the lighthouse key. Where would the keeper hide it?';
  return 'Objective: Gather oil and the crank, then climb to the lens.';
}

/** Miso's hint for the current stage; counts against the hint tally. */
export function hint(state) {
  const f = state.flags;
  state.hintsUsed += 1;
  let text;
  if (f.ended) text = 'Mrrp. (We did it. Breakfast now, keeper.)';
  else if (f.lampLit) text = 'Mrow! (Turn the crank, Wren. Make the light dance.)';
  else if (f.crankInstalled) text = 'Mrrp. (A match, keeper. You have carried them all night.)';
  else if (f.gearsOiled) text = 'Mew. (The crank handle fits the square socket. Push it home.)';
  else if (f.doorUnlocked) text = 'Mrrp. (The gears are thirsty. Oil first, then the crank.)';
  else if (f.oilFilled && f.crankTaken) text = 'Mrow. (Brass key, lighthouse door. Even I know that one.)';
  else if (!f.keyTaken) text = 'Mrrp. (The keeper hides spare keys somewhere warm. Tea, anyone?)';
  else if (!f.oilCanTaken) text = 'Mew. (The oil can is on the cottage shelf. Take it before the rain.)';
  else if (!f.crankTaken) text = 'Mrrp. (Crates on the cliff hold more than salt fish, keeper.)';
  else if (!f.oilFilled) text = 'Mrow. (An empty can oils nothing. The barrel on the cliff is full.)';
  else text = 'Mrrp. (Key, oil, crank. The lighthouse door is waiting.)';
  say(state, [{ who: 'Miso', text }]);
  return text;
}

/** Topmost hotspot at a point in the current scene, or null. */
export function hotspotAt(state, x, y) {
  const list = HOTSPOTS[state.scene] || [];
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

/** Nearest hotspot to Wren (for the E key), within a generous radius. */
export function nearestHotspot(state) {
  let best = null;
  let bestDist = 340;
  for (const h of HOTSPOTS[state.scene] || []) {
    const d = Math.hypot(h.standX - state.player.x, (h.standY - state.player.y) * 2);
    if (d < bestDist) { bestDist = d; best = h; }
  }
  return best;
}

/** Send Wren walking; optionally interact with a hotspot on arrival. */
export function walkTo(state, x, y, pendingId = null) {
  const b = WALK_BOUNDS[state.scene];
  const p = state.player;
  p.targetX = clamp(x, b.x0, b.x1);
  p.targetY = clamp(y, b.y0, b.y1);
  p.pending = pendingId;
  p.walking = Math.hypot(p.targetX - p.x, p.targetY - p.y) > 4;
  if (p.targetX !== p.x) p.facing = p.targetX > p.x ? 1 : -1;
  return p.walking;
}

/** Advance walking; returns a hotspot id when Wren arrives to interact. */
export function tickWalk(state, dt) {
  const p = state.player;
  state.elapsed += dt;
  if (!p.walking) {
    // Already standing at the stand point: interact immediately.
    const pending = p.pending;
    p.pending = null;
    return pending;
  }
  const dx = p.targetX - p.x;
  const dy = p.targetY - p.y;
  const dist = Math.hypot(dx, dy);
  const step = 275 * dt;
  p.phase += dt * 11;
  if (dist <= step || dist < 3) {
    p.x = p.targetX; p.y = p.targetY; p.walking = false;
    const pending = p.pending;
    p.pending = null;
    return pending;
  }
  p.x += (dx / dist) * step;
  p.y += (dy / dist) * step;
  p.facing = dx >= 0 ? 1 : -1;
  return null;
}

/** Keyboard nudge (A/D/arrows): cancels click-to-walk, moves immediately. */
export function nudge(state, dir, dt) {
  const b = WALK_BOUNDS[state.scene];
  const p = state.player;
  p.pending = null;
  p.walking = true;
  p.facing = dir >= 0 ? 1 : -1;
  p.phase += dt * 11;
  p.x = clamp(p.x + dir * 250 * dt, b.x0, b.x1);
  p.targetX = p.x; p.targetY = p.y;
}

function collectKeepsake(state, item, lines, events) {
  if (!state.keepsakes.includes(item)) {
    state.keepsakes.push(item);
    give(state, item);
    events.push('chime');
  }
  say(state, lines);
}

/** Humorous refusal when the wrong item is used on a hotspot. */
function wrongItem(state, item, hotspotLabel) {
  const lines = {
    matches: `Lighting the ${hotspotLabel.toLowerCase()} on fire would solve nothing. Probably.`,
    watch: 'I hold the watch up to it. It ticks, unimpressed. Time is not the tool here.',
    brassKey: 'The brass key does not fit that. It barely fits my pocket.',
    oilCan: 'An empty oil can helps nothing here. It does make a fine drum, though.',
    oilCanFull: 'I am not pouring lamp oil on that. Miso would never forgive the smell.',
    crank: 'I wave the crank handle at it. Nothing turns. Yet.',
    shell: 'I listen to the shell instead. The sea says: try something else.',
    feather: 'I tickle it with the feather. It does not giggle. Moving on.',
    marble: 'The marble rolls in a small circle and comes back. Same as my idea.',
  };
  say(state, [{ who: 'Wren', text: lines[item] || 'That does not work here.' }]);
  return ['clunk'];
}

/**
 * Interact with a hotspot, optionally using a selected item.
 * Returns an array of event strings for sound and effects. Plain clicks
 * auto-use the right carried item; a wrong selected item gets a joke line
 * and never advances the puzzle by accident.
 */
export function interact(state, hotspotId, usedItem = null) {
  const f = state.flags;
  const events = [];
  const item = usedItem || state.selected;
  const label = (HOTSPOTS[state.scene].find((h) => h.id === hotspotId) || {}).label || 'that';
  const wrong = (correct) => item && !correct.includes(item);

  switch (hotspotId) {
    case 'bookshelf': {
      if (wrong([])) return wrongItem(state, item, label);
      f.logRead = true;
      say(state, [
        { who: "Keeper's Log", text: '"Storm took the lamp at dusk. Ship due at midnight — she must not find the rocks dark."' },
        { who: "Keeper's Log", text: '"Spare key in the teapot, oil can on the shelf, crank in the cliff crate. — E. Gull, keeper."' },
        { who: 'Wren', text: 'Teapot, shelf, crate. Thank you, Grandmother. Hold on, ship.' },
      ]);
      return ['page'];
    }
    case 'cat': case 'misoDawn': {
      if (wrong([])) return wrongItem(state, item, label);
      if (!f.catTalked) {
        f.catTalked = true;
        say(state, [
          { who: 'Miso', text: 'Mrrrow. (The lamp is out, the ship is coming, and you are still in your socks.)' },
          { who: 'Wren', text: 'Raincoat on, Miso. We relight it together. You supervise.' },
        ]);
      } else if (f.ended) {
        say(state, [{ who: 'Miso', text: 'Mrrp. (Dawn, a safe ship, and a keeper who did well. Breakfast.)' }]);
      } else {
        hint(state);
        return ['meow'];
      }
      return ['meow'];
    }
    case 'teapot': {
      if (wrong(['brassKey'])) return wrongItem(state, item, label);
      if (!f.keyTaken) {
        f.keyTaken = true;
        give(state, 'brassKey');
        say(state, [
          { who: 'Wren', text: 'Inside the teapot… a brass key! Grandmother, your filing system is a crime.' },
          { who: 'Miso', text: 'Mrrp. (Warm, dry, and nobody steals a teapot. Genius.)' },
        ]);
        return ['pickup'];
      }
      say(state, [{ who: 'Wren', text: 'Just tea leaves now. The key is safe in my pocket.' }]);
      return ['click'];
    }
    case 'oilShelf': {
      if (wrong([])) return wrongItem(state, item, label);
      if (!f.oilCanTaken) {
        f.oilCanTaken = true;
        give(state, 'oilCan');
        say(state, [{ who: 'Wren', text: 'The oil can. Empty — I will fill it at the barrel on the cliff.' }]);
        return ['pickup'];
      }
      say(state, [{ who: 'Wren', text: 'Jam, twine, and a tin of something labelled only "DO NOT".' }]);
      return ['click'];
    }
    case 'fireplace': {
      if (item === 'matches') { say(state, [{ who: 'Wren', text: 'The fire is already lit, and my matches are for the lamp.' }]); return ['click']; }
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [
        { who: 'Wren', text: 'Warm hands, brave heart. The kettle hums the keeper\'s old shanty.' },
        { who: 'Miso', text: 'Mrrp. (Five more minutes by the fire. No? Fine. Heroics.)' },
      ]);
      return ['fire'];
    }
    case 'window': case 'stormWindow': {
      if (wrong(['watch'])) return wrongItem(state, item, label);
      if (state.scene === 'lens') {
        say(state, [
          { who: 'Wren', text: 'There — the ship\'s lights, pitching in the swell. She is closer than I hoped.' },
          { who: 'Wren', text: 'Hold your course, captain. Your light is coming.' },
        ]);
      } else {
        say(state, [{ who: 'Wren', text: 'Rain like thrown gravel. Beyond it, the dark where the beam should be.' }]);
      }
      return ['rain'];
    }
    case 'rug': {
      if (wrong([])) return wrongItem(state, item, label);
      if (!state.keepsakes.includes('marble')) {
        collectKeepsake(state, 'marble', [{ who: 'Wren', text: 'Under the rug — my blue glass marble! A tiny ocean, for luck.' }], events);
        return events;
      }
      say(state, [{ who: 'Wren', text: 'Grandmother wove a gull into this rug. It judges my housekeeping.' }]);
      return ['click'];
    }
    case 'door': {
      state.scene = 'cliff';
      state.player.x = 360; state.player.y = 548; state.player.targetX = 360; state.player.targetY = 548;
      state.player.walking = false; state.player.pending = null;
      say(state, [{ who: 'Wren', text: 'Into the storm, then. Hood up. Miso, stay close to the wall.' }]);
      return ['scene', 'rain'];
    }
    case 'cottage': {
      state.scene = 'cottage';
      state.player.x = 1080; state.player.y = 548; state.player.targetX = 1080; state.player.targetY = 548;
      state.player.walking = false; state.player.pending = null;
      say(state, [{ who: 'Wren', text: 'Back inside, dripping on Grandmother\'s rug. Sorry, rug.' }]);
      return ['scene'];
    }
    case 'crate': {
      if (wrong([])) return wrongItem(state, item, label);
      if (!f.crankTaken) {
        f.crankTaken = true;
        give(state, 'crank');
        say(state, [
          { who: 'Wren', text: 'Salt fish, rope… and the crank handle! The mechanism\'s missing arm.' },
          { who: 'Miso', text: 'Mrrp. (I supervised. You are welcome.)' },
        ]);
        return ['pickup'];
      }
      say(state, [{ who: 'Wren', text: 'Only salt fish left. Miso is negotiating with one.' }]);
      return ['click'];
    }
    case 'barrel': {
      if (item && item !== 'oilCan' && item !== 'oilCanFull') return wrongItem(state, item, label);
      if (!f.oilCanTaken) {
        say(state, [{ who: 'Wren', text: 'A barrel of lamp oil, and nothing to carry it in. The can is in the cottage.' }]);
        return ['clunk'];
      }
      if (!f.oilFilled) {
        f.oilFilled = true;
        takeAway(state, 'oilCan');
        give(state, 'oilCanFull');
        say(state, [{ who: 'Wren', text: 'Filled to the brim. Careful now — this is the lamp\'s heartbeat.' }]);
        return ['splash', 'pickup'];
      }
      say(state, [{ who: 'Wren', text: 'The can is already full. Any more and I am the oil slick.' }]);
      return ['click'];
    }
    case 'lighthouseDoor': {
      if (f.doorUnlocked) {
        state.scene = 'lens';
        state.player.x = 1120; state.player.y = 552; state.player.targetX = 1120; state.player.targetY = 552;
        state.player.walking = false; state.player.pending = null;
        say(state, [{ who: 'Wren', text: 'Up the iron stairs, past a hundred years of keepers\' initials…' }]);
        return ['scene'];
      }
      if (item && item !== 'brassKey') return wrongItem(state, item, label);
      if (!has(state, 'brassKey')) {
        say(state, [
          { who: 'Wren', text: 'Locked fast. The brass key — Grandmother hides spares somewhere warm.' },
          { who: 'Miso', text: 'Mrrp. (Tea. Think tea, keeper.)' },
        ]);
        return ['clunk'];
      }
      f.doorUnlocked = true;
      state.scene = 'lens';
      state.player.x = 1120; state.player.y = 552; state.player.targetX = 1120; state.player.targetY = 552;
      state.player.walking = false; state.player.pending = null;
      say(state, [
        { who: 'Wren', text: 'The brass key turns like it remembers me. In we go, Miso.' },
        { who: 'Miso', text: 'Mrow. (Stairs. Of course there are stairs.)' },
      ]);
      return ['unlock', 'scene'];
    }
    case 'rowboat': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [
        { who: 'Wren', text: 'The rowboat rides the harbour chop, tied fast. Not tonight, old friend.' },
        { who: 'Wren', text: 'Tonight we save ships from the top of the rock, not the bottom.' },
      ]);
      return ['splash'];
    }
    case 'signpost': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [{ who: 'Wren', text: '"GULL ROCK — lamp lit nightly since 1874." Tonight, too. I promise.' }]);
      return ['click'];
    }
    case 'gull': {
      if (wrong([])) return wrongItem(state, item, label);
      if (!state.keepsakes.includes('feather')) {
        collectKeepsake(state, 'feather', [
          { who: 'Wren', text: 'Easy, Captain Gull… one white feather, freely given. Mostly.' },
          { who: 'Miso', text: 'Mrrp. (Diplomacy. I taught her that.)' },
        ], events);
        return events;
      }
      say(state, [{ who: 'Wren', text: 'The gull stares into the storm like it owes him money.' }]);
      return ['click'];
    }
    case 'tidepool': {
      if (wrong([])) return wrongItem(state, item, label);
      if (!state.keepsakes.includes('shell')) {
        collectKeepsake(state, 'shell', [{ who: 'Wren', text: 'In the tide pool — a perfect spiral shell, glinting like a held note.' }], events);
        return events;
      }
      say(state, [{ who: 'Wren', text: 'Anemones wave tiny green hands. Hello to you too.' }]);
      return ['splash'];
    }
    case 'gears': {
      if (f.lampLit && f.crankInstalled && !f.ended) {
        f.beamOn = true;
        f.ended = true;
        state.scene = 'dawn';
        state.player.x = 470; state.player.y = 556; state.player.targetX = 470; state.player.targetY = 556;
        state.player.walking = false; state.player.pending = null;
        say(state, [
          { who: 'Wren', text: 'Turn… turn… YES! The beam sweeps out over the water!' },
          { who: 'Wren', text: 'The ship is safe. Dawn breaks over Gull Rock.' },
          { who: 'Miso', text: 'Mrrp. (Keeper Wren. It has a ring to it.)' },
        ]);
        return ['whoosh', 'chord', 'ending'];
      }
      if (item === 'oilCanFull' || (!item && has(state, 'oilCanFull') && !f.gearsOiled)) {
        if (f.gearsOiled) { say(state, [{ who: 'Wren', text: 'The gears gleam, oiled and ready. No more needed.' }]); return ['click']; }
        f.gearsOiled = true;
        takeAway(state, 'oilCanFull');
        give(state, 'oilCan');
        state.selected = null;
        say(state, [{ who: 'Wren', text: 'Oil into every tooth of the gear. Hear that? It sighs with relief.' }]);
        return ['splash'];
      }
      if (item === 'crank' || (!item && has(state, 'crank') && f.gearsOiled && !f.crankInstalled)) {
        if (!f.gearsOiled) {
          say(state, [{ who: 'Wren', text: 'The crank would grind dry gears to ruin. Oil first, then crank.' }]);
          return ['clunk'];
        }
        if (f.crankInstalled) { say(state, [{ who: 'Wren', text: 'The crank sits snug in its socket, waiting for fire.' }]); return ['click']; }
        f.crankInstalled = true;
        takeAway(state, 'crank');
        say(state, [{ who: 'Wren', text: 'The crank handle slides home with a deep, happy clunk.' }]);
        return ['unlock'];
      }
      if (item) return wrongItem(state, item, label);
      if (!f.gearsOiled) say(state, [{ who: 'Wren', text: 'Dry as old bones. These gears need oil before anything turns.' }]);
      else if (!f.crankInstalled) say(state, [{ who: 'Wren', text: 'Oiled and gleaming, but the square socket is empty. It wants its crank.' }]);
      else if (!f.lampLit) say(state, [{ who: 'Wren', text: 'Crank fitted, gears oiled. Now the lamp needs a flame.' }]);
      else say(state, [{ who: 'Wren', text: 'One more turn sets the beam sweeping. Ready, Miso?' }]);
      return ['click'];
    }
    case 'lamp': {
      if (f.lampLit) { say(state, [{ who: 'Wren', text: 'It burns steady and gold. Now turn the crank, Wren.' }]); return ['fire']; }
      if (item && item !== 'matches') return wrongItem(state, item, label);
      if (!f.gearsOiled || !f.crankInstalled) {
        say(state, [
          { who: 'Wren', text: 'Not yet. A lit lamp that cannot turn is only half a lighthouse.' },
          { who: 'Wren', text: 'Oil the gears, fit the crank — then fire. Grandmother\'s order.' },
        ]);
        return ['clunk'];
      }
      f.lampLit = true;
      say(state, [
        { who: 'Wren', text: 'One match. Steady hands… there. THERE. The lamp catches!' },
        { who: 'Miso', text: 'Mrow! (Now the crank, keeper. Make it dance!)' },
      ]);
      return ['whoosh', 'fire'];
    }
    case 'lensGlass': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [
        { who: 'Wren', text: 'A hundred prism facets, each one a small held sunrise.' },
        { who: 'Wren', text: 'Polish later. Tonight it just has to shine.' },
      ]);
      return ['chime'];
    }
    case 'logbook': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [
        { who: 'Logbook', text: '"Order of lighting: oil the gears, fit the crank, strike the match, turn."' },
        { who: 'Wren', text: 'Oil, crank, match, turn. Written in Grandmother\'s sternest hand.' },
      ]);
      return ['page'];
    }
    case 'tools': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [{ who: 'Wren', text: 'Wrenches, twine, a hammer named Justice. Nothing I need tonight.' }]);
      return ['click'];
    }
    case 'stairs': {
      state.scene = 'cliff';
      state.player.x = 1066; state.player.y = 552; state.player.targetX = 1066; state.player.targetY = 552;
      state.player.walking = false; state.player.pending = null;
      say(state, [{ who: 'Wren', text: 'Down the iron stairs, rain drumming the tower like a kettle.' }]);
      return ['scene', 'rain'];
    }
    case 'ship': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [{ who: 'Wren', text: 'She answers with three long horn blasts. Safe. She is safe.' }]);
      return ['chord'];
    }
    case 'beamLamp': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [{ who: 'Wren', text: 'Our lamp, sweeping the calm harbour. Grandmother would approve.' }]);
      return ['chime'];
    }
    case 'sunrise': {
      if (wrong([])) return wrongItem(state, item, label);
      say(state, [{ who: 'Wren', text: 'Gold on the water, gulls stitching the sky. We did that, Miso.' }]);
      return ['chime'];
    }
    default:
      say(state, [{ who: 'Wren', text: 'Nothing to do there but admire the paintwork.' }]);
      return ['click'];
  }
}

/** Score for the ending card: keepsakes, speed and few hints all count. */
export function score(state) {
  const timeBonus = Math.max(0, 600 - Math.floor(state.elapsed)) * 2;
  return state.keepsakes.length * 250 + timeBonus + Math.max(0, 300 - state.hintsUsed * 60) + (state.flags.ended ? 1000 : 0);
}

/**
 * Deterministic posed scenes for screenshots (?shot=start|cliff|lens|end):
 * character placed, a dialogue line fully shown, inventory populated, one
 * hotspot label pinned, no title overlay. Returns false for unknown shots.
 */
export function applyShot(state, shot) {
  const f = state.flags;
  state.title = false;
  state.elapsed = 214;
  if (shot === 'start') {
    state.scene = 'cottage';
    Object.assign(f, { logRead: true, catTalked: true, keyTaken: true });
    state.inventory = ['matches', 'watch', 'brassKey'];
    state.player.x = 760; state.player.y = 556; state.player.facing = -1;
    state.hoverId = 'bookshelf';
    say(state, [{ who: 'Wren', text: 'The lamp is out and the ship comes at midnight — teapot key, oil can, crank. Go.' }]);
  } else if (shot === 'cliff') {
    state.scene = 'cliff';
    Object.assign(f, { logRead: true, catTalked: true, keyTaken: true, oilCanTaken: true, crankTaken: true, oilFilled: true });
    state.inventory = ['matches', 'watch', 'brassKey', 'oilCanFull', 'crank'];
    state.player.x = 880; state.player.y = 556; state.player.facing = 1;
    state.hoverId = 'lighthouseDoor';
    say(state, [{ who: 'Wren', text: 'Oil full, crank in hand. Now the brass key, and up the tower we go.' }]);
  } else if (shot === 'lens') {
    state.scene = 'lens';
    Object.assign(f, { logRead: true, catTalked: true, keyTaken: true, oilCanTaken: true, crankTaken: true, oilFilled: true, doorUnlocked: true });
    state.inventory = ['matches', 'watch', 'oilCanFull', 'crank'];
    state.player.x = 470; state.player.y = 556; state.player.facing = 1;
    state.hoverId = 'gears';
    say(state, [{ who: 'Wren', text: 'Oil the gears, fit the crank, strike the match, turn. Grandmother\'s order.' }]);
  } else if (shot === 'end') {
    state.scene = 'dawn';
    Object.assign(f, { logRead: true, catTalked: true, keyTaken: true, oilCanTaken: true, crankTaken: true, oilFilled: true, doorUnlocked: true, gearsOiled: true, crankInstalled: true, lampLit: true, beamOn: true, ended: true });
    state.inventory = ['matches', 'watch', 'shell'];
    state.keepsakes = ['shell'];
    state.player.x = 500; state.player.y = 556; state.player.facing = 1;
    state.hoverId = 'ship';
    say(state, [{ who: 'Wren', text: 'The ship is safe. Dawn breaks over Gull Rock.' }]);
  } else {
    return false;
  }
  state.player.targetX = state.player.x;
  state.player.targetY = state.player.y;
  state.player.walking = false;
  state.player.pending = null;
  state.dialogue.shown = state.dialogue.text.length; // fully typed for the shot
  state.dialogue.queue = [];
  return true;
}
