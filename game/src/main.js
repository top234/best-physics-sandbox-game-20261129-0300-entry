// WRECKYARD main: game state, UI hit-testing, fixed-timestep loop.
// Boot: read ?shot=, build the staged scene or the title screen, then run.
import { WORLD } from './config.js';
import { createEngine, stepEngine } from './engine.js';
import { createToolState, selectTool, clearAll } from './tools.js';
import { createWorld, updateDust, updateChallenge, startChallenge, addBurst } from './world.js';
import { createAudio } from './audio.js';
import { createCamera, bindInput, fitCamera, toggleSim } from './input.js';
import { render, toolbarLayout } from './render.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '11', 10) || 11;

const G = {
  engine: createEngine(),
  parts: [],
  nextId: 1,
  tool: createToolState(),
  camera: createCamera(),
  scenery: createWorld(seed),
  audio: createAudio(),
  dust: [],
  screen: 'title',
  showHelp: false,
  simRunning: false,
  speed: 1,
  gravityMode: 'normal',
  wind: 0,
  challenge: 'free',
  challengeState: null,
  gap: [0, 0],
  target: null,
  flagX: 0,
  score: 0,
  stars: { bridge: 0, tower: 0, launch: 0 },
  bestHeight: 0,
  message: '',
  slowmo: 0,
  shake: 0,
  mouse: { x: 800, y: 300 },
  shotMode: null,
  titleBtns: [],
  sfx(name) { G.audio.sfx(name); },
};
window.WRECKYARD = G; // exposed for headless checks + debugging

// --- UI hit-testing (screen space, backing pixels) -----------------------
G.uiHit = function (sx, sy, cw, ch) {
  if (G.screen === 'title' && G.titleBtns.length) {
    for (const b of G.titleBtns) {
      if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
        startChallenge(G, b.id);
        G.sfx('click');
        return true;
      }
    }
    return false;
  }
  for (const b of toolbarLayout(cw, ch)) {
    if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
      if (b.kind === 'part') selectTool(G, b.id);
      else if (b.id === 'play') toggleSim(G);
      else if (b.id === 'grav') G.gravityMode = G.gravityMode === 'normal' ? 'low' : G.gravityMode === 'low' ? 'flip' : 'normal';
      else if (b.id === 'wind') G.wind = G.wind === 0 ? 1 : G.wind === 1 ? -1 : 0;
      else if (b.id === 'erase') G.tool.mode = G.tool.mode === 'erase' ? 'build' : 'erase';
      else if (b.id === 'clear') clearAll(G);
      G.sfx('click');
      return true;
    }
  }
  return false;
};

// --- boot ---------------------------------------------------------------
function resize() {
  canvas.width = 1280;
  canvas.height = 720;
  fitCamera(G.camera, canvas.width, canvas.height);
}
resize();
bindInput(G, canvas);

if (shotName) {
  try { buildShot(G, shotName, seed); } catch (err) { console.error('shot failed', err); G.screen = 'play'; }
} else {
  startChallenge(G, 'free');
  G.screen = 'title';
}

// --- main loop -----------------------------------------------------------
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.audio.musicTick();
  // Slow-mo on big collapses, then ease back.
  const scale = G.slowmo > 0 ? 0.45 : 1;
  if (G.slowmo > 0) G.slowmo -= dt;
  G.shake = Math.max(0, (G.shake || 0) - dt * 26);
  const cam = G.camera;
  cam.zoom += (cam.tzoom - cam.zoom) * 0.12;
  cam.x += (cam.tx - cam.x) * 0.12;
  cam.y += (cam.ty - cam.y) * 0.12;
  if (G.simRunning) {
    acc += dt * G.speed * scale;
    const step = 1 / 60;
    let n = 0;
    while (acc >= step && n < 5) {
      stepEngine(G.engine, G, step);
      acc -= step;
      n++;
      // Snap feedback: dust + crack + shake.
      if (G.engine.snapped.length) {
        for (const s of G.engine.snapped) addBurst(G, s.x, s.y, 14, '#ffd94a');
        G.sfx('crack');
        G.shake = Math.min(10, (G.shake || 0) + 5);
        G.score += 2;
        if (G.engine.snapped.length >= 3) G.slowmo = 0.5;
      }
      updateChallenge(G, step);
    }
  }
  updateDust(G, dt);
  render(G, ctx, canvas.width, canvas.height);
}
requestAnimationFrame(frame);
