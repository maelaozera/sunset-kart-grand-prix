# Sunset Kart Grand Prix

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/maelaozera/sunset-kart-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/maelaozera/sunset-kart-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer set on a tropical island circuit at golden hour.
Eight racers, three laps, one sunset: drift through palm-lined corners,
grab golden item boxes, and be first across the checkered finish line in
front of the grandstand.

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static file server). No network requests, no downloads, no build
step — everything is plain HTML, CSS and JavaScript modules.

| Input | Action |
| --- | --- |
| W A S D / Arrow keys | Accelerate, steer, brake and reverse |
| SHIFT (while turning) | Drift — release for a mini-turbo boost |
| SPACE / E / mouse click | Use the item in your slot |
| Mouse | Click menu buttons, pick your kart color |
| P | Pause |
| M | Mute / unmute sound |
| ENTER | Start race / race again |

## The race

- **8 racers** on a starting grid with a 3-2-1-GO countdown: you plus
  Mango Mia, Coral Kai, Palm Pablo, Violet Vale, Salsa Rosa, Lagoon Leo
  and Banana Bea, each with their own colors and driving skill.
- **3 laps** around a coastal spline circuit with red-and-white kerbs,
  a checkered start/finish line, direction chevrons and a grandstand.
- **Live race HUD**: big lap counter, position, race clock, best lap,
  an eight-row position tower, a track minimap with every kart, an item
  slot and a speedometer.
- **Off-track slowdown**: sand and grass drag your kart down, so the
  racing line matters. Kart-to-kart bumps are physical, too.
- **Drifting**: hold SHIFT through corners to charge sparks; release for
  a mini-turbo. AI rivals drift, brake for corners and rubber-band
  gently so the pack stays close.
- **Finish & podium**: first across the line wins, with confetti, a
  top-three podium and the full 1-8 results table.

## Items

Drive through a glowing golden `?` box to draw an item. Racers further
back draw stronger items.

- **★ Starfruit Turbo** — a juicy burst of speed with flame trails.
- **◉ Coconut Shield** — a bubble that blocks one slip or stun.
- **◠ Mango Peel** — dropped behind you; rivals who touch it spin out.
- **♪ Bubble Horn** — a shockwave that stuns every rival beside you.

## Sound

All audio is synthesized live with WebAudio: engine hum that follows
your speed, countdown beeps, pickup chimes, boost whooshes, horn blasts
and a finish fanfare. Press M to mute.

## Project layout

- `game/index.html` — page shell and canvas.
- `game/src/config.js` — palette, racers, items, tuning, math helpers.
- `game/src/track.js` — circuit spline, checkpoints, grid, decorations.
- `game/src/karts.js` — kart state, physics, drifting, AI, standings.
- `game/src/items.js` — item boxes, pickups and item effects.
- `game/src/input.js` — keyboard and mouse controls.
- `game/src/audio.js` — procedural WebAudio sound effects.
- `game/src/render.js` — ocean, island, circuit, karts and particles.
- `game/src/hud.js` — HUD, minimap, tower, menus and podium.
- `game/src/main.js` — game loop, state machine, screenshot poses.
- `screenshots/` — four posed frames from the real game
  (`?shot=race`, `?shot=grid`, `?shot=item`, `?shot=finish`).
- `main.ts` — packages `game/` + `screenshots/` and writes the dossier.

## License

MIT — see `LICENSE`.
