// SKYHOOK main: game loop, state machine, scoring and input wiring.
// One job: hold the whole game together and run it every frame.
import { CFG, PART_DEFS } from './config.js';
import { Engine } from './engine.js';
import { SkyWorld, ChallengeRun } from './world.js';
import { Toolbar, placePart, partAt, DRAG_TOOLS } from './tools.js';
import { Camera, Input } from './input.js';
import { drawScene } from './render.js';
import { AudioSys } from './audio.js';
import { buildShot, buildFlyingMachine } from './shots.js';
import { spawnCrate, fireCannon, erasePart } from './parts.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '20261129', 10);

const engine = new Engine();
const world = new SkyWorld(SEED);
const run = new ChallengeRun();
const toolbar = new Toolbar();
const cam = new Camera();
const audio = new AudioSys();

const S = {
  engine, parts: [], world, run, toolbar, cam, audio,
  time: 0, showTitle: !SHOT, showHelp: false, shot: SHOT || null,
  dragStart: null, dragNow: null, grabbed: null, grabOff: { x: 0, y: 0 },
  panStart: null, panCam: null, _lx: 0, _ly: 0, snapBurst: 0,
};

function onEngineEvent(e) {
  if (e.type === 'snap') {
    audio.snap();
    world.addFx('spark', e.x, e.y, 14, 1.4);
    world.addFx('debris', e.x, e.y, 5, 1.1);
    world.shake = Math.min(1, world.shake + 0.5);
    S.snapBurst++;
    if (S.snapBurst >= 3) { world.slowmo = 0.9; S.snapBurst = 0; }
  } else if (e.type === 'pop') {
    audio.pop();
    world.addFx('spark', e.x, e.y, 22, 1.6);
    world.shake = Math.min(1, world.shake + 0.3);
  } else if (e.type === 'impact') {
    audio.thud(e.mag);
    world.addFx('dust', e.x, e.y - 8, Math.min(18, 4 + e.mag), 1.2);
    if (e.mag > 6) {
      world.debris.push({ x: e.x + (Math.random() - 0.5) * 40, y: CFG.GROUND_Y - 2, rot: Math.random() * 3, w: 20 + Math.random() * 30, color: ['#b5772f', '#8fa3b8', '#ff5a3c'][Math.floor(Math.random() * 3)] });
      world.shake = Math.min(1, world.shake + 0.4);
    }
  } else if (e.type === 'thud') {
    audio.thud(e.mag * 0.5);
    world.addFx('dust', e.x, e.y - 6, 6, 1);
  }
}

function toggleFly() {
  engine.running = !engine.running;
  if (engine.running) {
    S.showTitle = false;
    audio.ensure(); audio.startMusic();
    for (const part of S.parts) {
      for (const p of part.particles) if (p.kind === 'rocket') p.thrust = 2.5;
    }
  }
}

function clearAll() {
  engine.clear(); S.parts.length = 0; world.fx = []; world.debris = [];
  world.rings.forEach(r => r.hit = false);
  run.reset(run.id);
}
function resetGame() { clearAll(); cam.x = 650; cam.y = 330; cam.zoom = 1; }
function nextChallenge() {
  const ids = ['free', 'aloft', 'rings', 'lifter'];
  const i = ids.indexOf(run.id);
  const nid = ids[(i + 1) % ids.length];
  clearAll();
  run.reset(nid);
  if (nid === 'lifter') { const c = spawnCrate(engine, 650, 560); if (c) S.parts.push(c); }
  if (nid === 'rings') world.rings.forEach(r => r.hit = false);
}
function fireAllCannons() {
  for (const part of S.parts) {
    if (part.type === 'cannon') {
      const ball = fireCannon(engine, part);
      if (ball) { audio.shoot(); world.addFx('smoke', ball.x, ball.y, 4, 0.7); }
    }
  }
}

// ---- input wiring ----
const input = new Input(canvas, cam, {
  onDown(wx, wy, sx, sy, button) {
    audio.ensure();
    if (sy > CFG.H - CFG.TOOLBAR_H) {
      const id = toolbar.hit(sx, sy);
      if (id) { toolbar.select(id); audio.click(); }
      return;
    }
    if (S.showTitle) { S.showTitle = false; audio.ensure(); audio.startMusic(); return; }
    if (button === 2) { // right click erases
      const part = partAt(engine, S.parts, wx, wy, 40);
      if (part) { erasePart(engine, part); S.parts.splice(S.parts.indexOf(part), 1); audio.click(); }
      return;
    }
    const tool = toolbar.selected;
    if (tool === 'erase') {
      const part = partAt(engine, S.parts, wx, wy, 40);
      if (part) { erasePart(engine, part); S.parts.splice(S.parts.indexOf(part), 1); audio.click(); }
      return;
    }
    if (tool === 'grab') {
      let best = null, bd = 46;
      for (const part of S.parts) for (const p of part.particles) {
        if (p.dead) continue;
        const d = Math.hypot(p.x - wx, p.y - wy);
        if (d < bd) { bd = d; best = p; }
      }
      if (best) { S.grabbed = best; S.grabOff = { x: best.x - wx, y: best.y - wy }; }
      else { S.panStart = { x: sx, y: sy }; S.panCam = { x: cam.x, y: cam.y }; }
      return;
    }
    if (DRAG_TOOLS.has(tool)) { S.dragStart = { x: wx, y: wy }; S.dragNow = { x: wx, y: wy }; return; }
    // click-to-spawn tools
    const part = placePart(engine, tool, wx, wy, wx, wy);
    if (part) {
      S.parts.push(part);
      audio.click();
      if (tool === 'prop' || tool === 'rocket') {
        // aim along the drag the player just made, else default
        const p = part.particles[0];
        if (tool === 'prop') p.angle = 0;
      }
    }
  },
  onMove(wx, wy, sx, sy, down) {
    if (S.dragStart) S.dragNow = { x: wx, y: wy };
    if (S.grabbed) {
      const p = S.grabbed;
      p.x = wx + S.grabOff.x; p.y = wy + S.grabOff.y;
      p.ox = p.x; p.oy = p.y;
    }
    if (S.panStart) {
      cam.x = S.panCam.x - (sx - S.panStart.x) / cam.zoom;
      cam.y = S.panCam.y - (sy - S.panStart.y) / cam.zoom;
      cam.clamp();
    }
  },
  onUp(wx, wy, sx, sy, button) {
    if (S.dragStart) {
      const tool = toolbar.selected;
      const d = Math.hypot(wx - S.dragStart.x, wy - S.dragStart.y);
      if (d > 14) {
        const part = placePart(engine, tool, S.dragStart.x, S.dragStart.y, wx, wy);
        if (part) { S.parts.push(part); audio.click(); }
      } else {
        // a plain click with a beam tool drops a short beam
        const part = placePart(engine, tool, wx - 39, wy, wx + 39, wy);
        if (part) { S.parts.push(part); audio.click(); }
      }
      S.dragStart = null; S.dragNow = null;
    }
    S.grabbed = null; S.panStart = null;
  },
  onWheel(dy, sx, sy) { cam.zoomAt(sx, sy, dy > 0 ? 0.9 : 1.11); },
  onKey(code, key) {
    audio.ensure();
    if (code === 'Space') { toggleFly(); return; }
    if (code === 'KeyG') { engine.gravityFlip *= -1; audio.click(); return; }
    if (code === 'KeyW') { engine.windTarget = (Math.random() < 0.5 ? -1 : 1) * CFG.WIND_MAX * 2.4; engine.windTimer = 3000; audio.noise(0.4, 0.2, 1200); return; }
    if (code === 'KeyF') { fireAllCannons(); return; }
    if (code === 'KeyB') { toolbar.select('wood'); return; }
    if (code === 'KeyC') { clearAll(); audio.click(); return; }
    if (code === 'KeyR') { resetGame(); return; }
    if (code === 'KeyH') { S.showHelp = !S.showHelp; return; }
    if (code === 'KeyM') { audio.setMuted(!audio.muted); return; }
    if (code === 'KeyN') { nextChallenge(); audio.click(); return; }
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4' || code === 'Digit5' || code === 'Digit6' || code === 'Digit7' || code === 'Digit8' || code === 'Digit9' || code === 'Digit0') {
      toolbar.selectByKey(key); audio.click(); return;
    }
    if (code === 'KeyX') { toolbar.select('erase'); return; }
  },
});
input.attach();

// ---- staged shots ----
if (SHOT) {
  const kind = ['flight', 'crash', 'build', 'rings'].includes(SHOT) ? SHOT : 'flight';
  if (kind === 'rings') run.reset('rings');
  buildShot(engine, S.parts, world, run, cam, kind);
  S.showTitle = false;
} else {
  // a starter machine on the launchpad so the first screen is never empty
  buildFlyingMachine(engine, S.parts, 650, 520);
}

let last = performance.now();
let smokeTimer = 0;
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  S.time += rawDt;
  const dt = world.slowmo > 0 ? rawDt * 0.35 : rawDt;
  // cannon cooldowns + iron-ball lifetime
  for (const part of S.parts) for (const p of part.particles) {
    if (p.cool > 0) p.cool -= dt;
    if (p.kind === 'ball' && p.life !== undefined) { p.life -= dt; if (p.life <= 0) p.dead = true; }
  }
  if (engine.running) {
    engine.step(dt, onEngineEvent);
    smokeTimer -= dt;
    if (smokeTimer <= 0) {
      smokeTimer = 0.12;
      for (const part of S.parts) for (const p of part.particles) {
        if (p.kind === 'prop') world.addFx('smoke', p.x - Math.cos(p.angle) * 26, p.y - Math.sin(p.angle) * 26, 1, 0.5);
        if (p.kind === 'rocket' && p.thrust > 0) world.addFx('smoke', p.x - Math.cos(p.angle) * 20, p.y - Math.sin(p.angle) * 20, 2, 0.8);
      }
    }
    run.update(dt, engine, S.parts, world);
    if (run.won && !S._fanfared) { S._fanfared = true; audio.fanfare(); }
    if (!run.won) S._fanfared = false;
    // camera follows the machine
    const c = world.machineCenter(S.parts);
    if (c && !SHOT) cam.follow(c.x, Math.min(c.y, 300), rawDt);
  }
  world.update(rawDt, engine);
  drawScene(ctx, S);
  if (!S._ready) { S._ready = true; window.__skyhookReady = true; }
  requestAnimationFrame(frame);
}
window.__skyhook = S;
window.__skyhookEngine = engine;
requestAnimationFrame(frame);
