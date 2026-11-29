# WRECKYARD — Build, Break & Bounce Physics Sandbox

[![WRECKYARD](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/top234/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/top234/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox set in a warm construction yard. Build towers, bridges and motor cars from beams, wheels, balloons, ropes and springs — then run the simulation and watch them stand, wobble, snap apart or drive away. Hand-written verlet physics (particles + breakable distance constraints), vector art, synthesized WebAudio sound. No libraries, no external assets, no network requests.

## How to play

Open `game/index.html` (or run `node serve.ts` and visit http://localhost:8080).

- **Drag** to place wood / steel beams, ropes and springs (drag from one point to another).
- **Click** to spawn motor wheels, balloons, iron balls and crates.
- **Drag a part while the sim runs** to grab and throw it.
- **Right-click** (or `E`) to erase a part. **Scroll** to zoom.
- **Space** — run / pause the simulation.
- **1–8** — pick a part in the toolbar. **B** — build mode. **C** — clear all. **R** — reset. **H** — help. **M** — mute.
- **G** — gravity: normal / low / flipped. **W** — wind: calm / right / left.

## Parts

| Part | Behaviour |
|---|---|
| Wood beam | Light, snaps under heavy load |
| Steel beam | Heavy, very strong |
| Motor wheel | Rolls and spins on its own — drive your cars |
| Balloon | Lifts whatever it is tied to |
| Rope | Pulls only, goes slack |
| Spring | Pushes and bounces |
| Iron ball | Heavy wrecker ball |
| Crate | Stackable box |

Beams weld automatically when their ends touch. Overloaded joints glow red, then **snap** with a crack, dust and a slow-motion beat.

## Challenges (1–3 stars each, +500 pts per star)

1. **Bridge the Gap** — bridge the pit so the iron ball rolls to the flag.
2. **Sky Tower** — build the tallest tower in 60 seconds and hold it 5 seconds.
3. **Launch Lab** — build a launcher and fling the iron ball into the target ring.
4. **Free Play** — no limits, just build and break.

## Tech

- `game/src/config.js` — tuning, part catalogue, challenges
- `game/src/engine.js` — verlet particles, constraints, collisions, joint snapping
- `game/src/parts.js` — part factories (beams weld on placement)
- `game/src/tools.js` — toolbar, build / erase / grab
- `game/src/world.js` — yard scenery, dust, challenge logic, stars
- `game/src/audio.js` — synthesized WebAudio SFX + bass loop
- `game/src/input.js` — mouse, keyboard, camera / zoom
- `game/src/render.js` — vector art, stress heat, HUD, toolbar, title screen
- `game/src/shots.js` — deterministic staged scenes for screenshots (`?shot=collapse|build|vehicle|bridge&seed=N`)
- `game/src/main.js` — state machine + fixed-timestep loop
