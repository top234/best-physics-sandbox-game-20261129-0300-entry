// SKYHOOK input: camera (pan / zoom / follow) and pointer + keyboard wiring.
// One job: turn raw browser events into game-space actions.
import { CFG, clamp } from './config.js';

export class Camera {
  constructor() { this.x = 640; this.y = 320; this.zoom = 1; }
  screenToWorld(sx, sy) {
    return { x: (sx - CFG.W / 2) / this.zoom + this.x, y: (sy - CFG.H / 2) / this.zoom + this.y };
  }
  worldToScreen(wx, wy) {
    return { x: (wx - this.x) * this.zoom + CFG.W / 2, y: (wy - this.y) * this.zoom + CFG.H / 2 };
  }
  follow(tx, ty, dt) {
    const k = 1 - Math.pow(0.02, dt);
    this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
    this.clamp();
  }
  clamp() {
    const vw = CFG.W / 2 / this.zoom, vh = CFG.H / 2 / this.zoom;
    this.x = clamp(this.x, vw - 200, 4000 - vw + 200);
    this.y = clamp(this.y, -1400 + vh, CFG.GROUND_Y + 120 - vh);
  }
  zoomAt(sx, sy, factor) {
    const before = this.screenToWorld(sx, sy);
    this.zoom = clamp(this.zoom * factor, 0.45, 2.2);
    const after = this.screenToWorld(sx, sy);
    this.x += before.x - after.x; this.y += before.y - after.y;
    this.clamp();
  }
}

export class Input {
  // hooks: onDown(wx,wy,sx,sy,button) onMove(wx,wy,sx,sy,down) onUp(wx,wy)
  //        onWheel(deltaY,sx,sy) onKey(code) onToolbar(id)
  constructor(canvas, cam, hooks) {
    this.canvas = canvas; this.cam = cam; this.hooks = hooks;
    this.down = false; this.button = 0; this.sx = 0; this.sy = 0;
  }
  _pos(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (CFG.W / r.width), y: (e.clientY - r.top) * (CFG.H / r.height) };
  }
  attach() {
    const cv = this.canvas, h = this.hooks;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => {
      const p = this._pos(e); this.down = true; this.button = e.button; this.sx = p.x; this.sy = p.y;
      const w = this.cam.screenToWorld(p.x, p.y);
      h.onDown(w.x, w.y, p.x, p.y, e.button);
    });
    cv.addEventListener('mousemove', e => {
      const p = this._pos(e); this.sx = p.x; this.sy = p.y;
      const w = this.cam.screenToWorld(p.x, p.y);
      h.onMove(w.x, w.y, p.x, p.y, this.down);
    });
    window.addEventListener('mouseup', e => {
      if (!this.down) return; this.down = false;
      const p = this._pos(e);
      const w = this.cam.screenToWorld(p.x, p.y);
      h.onUp(w.x, w.y, p.x, p.y, this.button);
    });
    cv.addEventListener('wheel', e => { e.preventDefault(); const p = this._pos(e); h.onWheel(e.deltaY, p.x, p.y); }, { passive: false });
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      h.onKey(e.code, e.key);
    });
  }
}
