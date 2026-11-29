// WRECKYARD input: mouse (place / erase / grab / zoom), keyboard shortcuts
// and the camera (pan + zoom). Screen <-> world conversion lives here.
import { WORLD, clamp } from './config.js';
import { selectTool, cycleTool, toolDown, toolMove, toolUp } from './tools.js';

export function createCamera() {
  return { x: 0, y: 0, zoom: 0.8, tx: 0, ty: 0, tzoom: 0.8 };
}

export function screenToWorld(cam, sx, sy, cw, ch) {
  return {
    x: (sx - cw / 2) / cam.zoom + cam.x + WORLD.width / 2,
    y: (sy - ch / 2) / cam.zoom + cam.y + WORLD.height / 2,
  };
}

export function fitCamera(cam, cw, ch) {
  cam.tzoom = Math.min(cw / WORLD.width, ch / WORLD.height) * 0.98;
  cam.zoom = cam.tzoom;
  cam.x = 0; cam.y = 0; cam.tx = 0; cam.ty = 0;
}

export function bindInput(G, canvas) {
  const cam = G.camera;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = (e.clientX - r.left) * (canvas.width / r.width);
    const sy = (e.clientY - r.top) * (canvas.height / r.height);
    return screenToWorld(cam, sx, sy, canvas.width, canvas.height);
  };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    G.audio.ensure();
    const r = canvas.getBoundingClientRect();
    const sx = (e.clientX - r.left) * (canvas.width / r.width);
    const sy = (e.clientY - r.top) * (canvas.height / r.height);
    // UI clicks (title buttons, toolbar) eat the event first.
    if (G.uiHit && G.uiHit(sx, sy, canvas.width, canvas.height)) return;
    const w = pos(e);
    toolDown(G, w.x, w.y, e.button);
  });
  canvas.addEventListener('mousemove', (e) => {
    const w = pos(e);
    G.mouse = w;
    toolMove(G, w.x, w.y);
  });
  canvas.addEventListener('mouseup', (e) => {
    const w = pos(e);
    toolUp(G, w.x, w.y);
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.tzoom = clamp(cam.tzoom * (e.deltaY < 0 ? 1.12 : 0.89), 0.45, 2.2);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    G.audio.ensure();
    if (k === ' ') { e.preventDefault(); toggleSim(G); }
    else if (k >= '1' && k <= '8') selectTool(G, ['wood', 'steel', 'wheel', 'balloon', 'rope', 'spring', 'ball', 'crate'][+k - 1]);
    else if (k === 'b') G.tool.mode = 'build';
    else if (k === 'e') G.tool.mode = G.tool.mode === 'erase' ? 'build' : 'erase';
    else if (k === 'c') { import('./tools.js').then((m) => m.clearAll(G)); }
    else if (k === 'r') resetYard(G);
    else if (k === 'g') G.gravityMode = G.gravityMode === 'normal' ? 'low' : G.gravityMode === 'low' ? 'flip' : 'normal';
    else if (k === 'w') G.wind = G.wind === 0 ? 1 : G.wind === 1 ? -1 : 0;
    else if (k === 'h') G.showHelp = !G.showHelp;
    else if (k === 'm') { G.audio.muted = !G.audio.muted; }
    else if (k === 'tab') { e.preventDefault(); cycleTool(G, 1); }
    else if (k === 'escape') { G.screen = G.screen === 'title' ? 'play' : 'title'; }
  });
}

export function toggleSim(G) {
  G.simRunning = !G.simRunning;
  G.sfx('click');
  if (G.simRunning) G.audio.musicOn = true;
}

export function resetYard(G) {
  // Re-run the current challenge setup (or clear free play).
  import('./world.js').then((m) => m.startChallenge(G, G.challenge));
}
