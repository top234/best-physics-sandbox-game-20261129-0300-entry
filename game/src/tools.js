// SKYHOOK toolbar + build actions: what a click or drag does.
// One job: turn pointer input into parts, erases and grabs.
import { CFG, PART_DEFS } from './config.js';
import * as Parts from './parts.js';

export const DRAG_TOOLS = new Set(['wood', 'steel', 'rope', 'spring']);

export class Toolbar {
  constructor() { this.selected = 'wood'; this.slots = PART_DEFS; }
  select(id) { if (this.slots.some(s => s.id === id)) this.selected = id; }
  selectByKey(key) {
    const d = this.slots.find(s => s.key === key);
    if (d) this.selected = d.id;
  }
  // pixel rect of a toolbar slot, for hit-testing and drawing
  slotRect(i) {
    const n = this.slots.length;
    const w = (CFG.W - 24) / n;
    return { x: 12 + i * w, y: CFG.H - CFG.TOOLBAR_H + 8, w: w - 6, h: CFG.TOOLBAR_H - 16 };
  }
  hit(x, y) {
    for (let i = 0; i < this.slots.length; i++) {
      const r = this.slotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return this.slots[i].id;
    }
    return null;
  }
}

// Place one part for the current tool. Returns the new part or null.
export function placePart(engine, toolId, x1, y1, x2, y2) {
  switch (toolId) {
    case 'wood': return Parts.spawnWood(engine, x1, y1, x2, y2);
    case 'steel': return Parts.spawnSteel(engine, x1, y1, x2, y2);
    case 'balloon': return Parts.spawnBalloon(engine, x1, y1);
    case 'prop': return Parts.spawnProp(engine, x1, y1);
    case 'rocket': return Parts.spawnRocket(engine, x1, y1);
    case 'cannon': return Parts.spawnCannon(engine, x1, y1);
    case 'wheel': return Parts.spawnWheel(engine, x1, y1);
    case 'rope': return Parts.spawnRope(engine, x1, y1, x2, y2);
    case 'spring': return Parts.spawnSpring(engine, x1, y1, x2, y2);
    case 'crate': return Parts.spawnCrate(engine, x1, y1);
    default: return null;
  }
}

// Nearest part to a point (for erase / grab).
export function partAt(engine, parts, x, y, maxD) {
  let best = null, bd = maxD || 34;
  for (const part of parts) {
    for (const p of part.particles) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      const rr = Math.max(bd, p.r + 6);
      if (d < rr && d < bd + p.r) { if (d - p.r < bd) { bd = d - p.r; best = part; } }
    }
  }
  return best;
}
