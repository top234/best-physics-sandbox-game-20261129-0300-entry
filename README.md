# SKYHOOK — Build Flying Machines & Crash Them in the Sky

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/top234/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/top234/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox set in the sky. Build a flying machine from balloons,
wood and steel beams, propellers, rockets, cannons, wheels, ropes and springs,
then launch it — watch it soar, wobble, lose a balloon, and smash into pieces
on the green ground far below. The physics engine is hand-written (verlet
particles + distance constraints with breakable joints), all art is vector
shapes drawn in code, and all sound is synthesised WebAudio. No libraries,
no external assets, no network requests.

## How to play

Serve the game (`node serve.ts`) and open http://localhost:8080.

- **Build:** pick a part in the toolbar (or keys 1–9, 0, X, V). Drag WOOD,
  STEEL, ROPE or SPRING between two points; beams weld together where their
  ends meet. Click to drop a BALLOON, PROP, ROCKET, CANNON, WHEEL or CRATE.
- **Fly:** SPACE starts / pauses the simulation. Props push, rockets burst,
  balloons lift, cannons fire iron balls (F). Overloaded links turn red,
  then SNAP with a crack — balloons POP when shot or slammed.
- **Camera:** drag empty sky with the GRAB tool to pan, scroll to zoom.
- **Grab:** with the GRAB tool, drag any part while the machine is flying.

## Controls

| Key | Action |
| --- | --- |
| Mouse drag / click | Place beams, ropes, springs / spawn parts |
| Right-click / X (Erase) | Remove a part |
| V (Grab) | Drag parts while flying; drag empty sky to pan |
| Scroll | Zoom |
| SPACE | Fly / pause |
| G | Flip gravity |
| W | Strong wind gust |
| F | Fire all cannons |
| B | Build (wood) |
| C | Clear everything |
| R | Reset |
| N | Next challenge |
| H | Help |
| M | Mute |

## Parts

- **BALLOON** — lifts the machine; pops when shot or hit hard.
- **PROP** — spins and pushes in the direction it faces.
- **ROCKET** — a big burst of thrust with flame and smoke.
- **CANNON** — fires iron balls that can pop balloons (even your own).
- **WOOD** — light beam, snaps easily. **STEEL** — heavy, strong.
- **WHEEL** — landing gear that rolls. **ROPE** — pulls only, flexes.
- **SPRING** — bouncy connector. **CRATE** — heavy cargo to lift.

## Challenges (key N to switch)

1. **STAY ALOFT** — keep a machine in the air for 20 seconds.
2. **RING RUN** — fly through all 3 golden rings.
3. **HEAVY LIFTER** — lift the cargo crate to 100 m and hold it for 5 seconds.
4. **FREE PLAY** — no limits. Build anything, crash everything.

Wind gusts change through the flight (see the wind indicator) and can push
light machines around. Score grows with altitude, rings and challenge wins.

## Files

- `game/index.html`, `game/style.css` — page and layout.
- `game/src/config.js` — tuning, part catalogue, challenges.
- `game/src/engine.js` — verlet physics, constraints, collisions, snapping.
- `game/src/parts.js` — part factory (spawn / fire / erase).
- `game/src/tools.js` — toolbar and build actions.
- `game/src/world.js` — sky, clouds, birds, rings, effects, challenges.
- `game/src/audio.js` — synthesised SFX and music (WebAudio, no files).
- `game/src/input.js` — camera, pointer and keyboard.
- `game/src/render.js` — drawing, HUD, toolbar, title and help screens.
- `game/src/shots.js` — deterministic staged scenes (`?shot=flight|crash|build|rings`).
- `game/src/main.js` — game loop, state machine, scoring.
- `main.ts` — hands the entry in (copies game/ + screenshots/, writes dossier.json).
- `serve.ts` — tiny static server for local play.
