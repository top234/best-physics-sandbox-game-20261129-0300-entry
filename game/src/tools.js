// WRECKYARD tools: toolbar selection, drag-to-place beams/ropes/springs,
// click-to-spawn, erase and grab. All tool state lives on G.tool.
import { TOOL_ORDER } from './config.js';
import { spawnPart, partAt, removePartById } from './parts.js';

export function createToolState() {
  return {
    selected: 'wood',   // current part kind
    mode: 'build',       // build | erase | grab
    dragStart: null,     // {x,y} world point where a drag began
    dragCur: null,       // current world point while dragging
    grabbed: null,       // particle being dragged during simulation
    grabOffset: null,
  };
}

export function selectTool(G, kind) {
  if (TOOL_ORDER.includes(kind)) { G.tool.selected = kind; G.tool.mode = 'build'; }
}

export function cycleTool(G, dir) {
  const i = TOOL_ORDER.indexOf(G.tool.selected);
  G.tool.selected = TOOL_ORDER[(i + dir + TOOL_ORDER.length) % TOOL_ORDER.length];
  G.tool.mode = 'build';
}

// Mouse down in world coordinates.
export function toolDown(G, x, y, button) {
  const t = G.tool;
  if (button === 2 || t.mode === 'erase') {
    const part = partAt(G, x, y);
    if (part) { removePartById(G, part.id); G.sfx('erase'); G.dust.push({ x, y, n: 8, color: '#c9a86a' }); }
    return;
  }
  if (G.simRunning && t.selected !== 'rope' && t.selected !== 'spring') {
    // Grab a part and drag it while the sim runs.
    const part = partAt(G, x, y);
    if (part) {
      t.grabbed = part.pts[0];
      t.grabOffset = { x: part.pts[0].x - x, y: part.pts[0].y - y };
      t.mode = 'grab';
      return;
    }
  }
  t.dragStart = { x, y };
  t.dragCur = { x, y };
}

export function toolMove(G, x, y) {
  const t = G.tool;
  if (t.grabbed) {
    // Drag the grabbed particle toward the cursor (strong spring pull).
    const p = t.grabbed;
    p.x = x + (t.grabOffset?.x || 0);
    p.y = y + (t.grabOffset?.y || 0);
    p.px = p.x; p.py = p.y;
    return;
  }
  if (t.dragStart) t.dragCur = { x, y };
}

export function toolUp(G, x, y) {
  const t = G.tool;
  if (t.grabbed) { t.grabbed = null; t.mode = 'build'; return; }
  if (!t.dragStart) return;
  const s = t.dragStart, kind = t.selected;
  const dist = Math.hypot(x - s.x, y - s.y);
  if (kind === 'wood' || kind === 'steel') {
    if (dist > 24) {
      const ang = Math.atan2(y - s.y, x - s.x);
      spawnPart(G, kind, (s.x + x) / 2, (s.y + y) / 2, { len: Math.min(260, Math.max(40, dist)), angle: ang });
      G.sfx('place');
    } else {
      spawnPart(G, kind, s.x, s.y, { angle: 0 });
      G.sfx('place');
    }
  } else if (kind === 'rope' || kind === 'spring') {
    if (dist > 30) { spawnPart(G, kind, s.x, s.y, { x2: x, y2: y }); G.sfx('place'); }
  } else {
    spawnPart(G, kind, x, y);
    G.sfx('place');
  }
  t.dragStart = null; t.dragCur = null;
}

export function clearAll(G) {
  G.engine.particles.length = 0;
  G.engine.constraints.length = 0;
  G.parts.length = 0;
  G.dust.length = 0;
  G.score = 0;
}
