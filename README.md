[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/mist260314/point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/mist260314/point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# THE LAST LANTERN

A hand-painted point-and-click adventure for the make.fun competition
"Make the best point and click game".

A storm has drowned the lamp on Gull Rock, and a ship is due at midnight.
You are **Wren**, the lighthouse keeper's apprentice in a yellow raincoat,
supervised by **Miso** the cat. Find the brass key hidden in the teapot,
fill the oil can at the cliff barrel, fetch the crank handle from the
supply crate, unlock the lighthouse, oil the gears, fit the crank, strike
a match, and turn — before the ship finds the rocks.

## Play

Serve the `game/` folder with any static server, or:

```
node serve.ts        # then open http://localhost:8080
```

- **Click** to walk; click a glowing hotspot to walk over and use it.
- **Click an inventory item**, then a hotspot, to use the item there.
  Click a selected item again to examine it. Right-click / Esc deselects.
- **A/D or arrow keys** walk, **E** interacts with the nearest hotspot,
  **1–8** select inventory items, **H** asks Miso for a hint, **M** mutes.
- Three keepsakes are hidden for score: a marble, a shell and a feather.

Everything is procedural: painted Canvas 2D scenes (cottage, cliff, lens
room, dawn), a walk-cycled character, and synthesized Web Audio (rain,
fire, sea, music box). No external assets, no network requests.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/state.js` — scenes, hotspots, puzzle chain, dialogue, hints
- `game/src/scenes.js` — the four painted places and their animation
- `game/src/art.js` — painter's toolbox, Miso, inventory icons
- `game/src/character.js` — Wren and her walk cycle
- `game/src/hud.js` — objective banner, inventory shelf, dialogue box
- `game/src/audio.js` — synthesized ambience and effects
- `game/src/main.js` — engine: input, frame loop, `?shot=` posing
- `main.ts` — hands `game/` + `screenshots/` to `/output` with a dossier

Screenshot poses: `?shot=start|cliff|lens|end&seed=1` (see `shots.json`).
Licensed under the MIT License (see `LICENSE`).
