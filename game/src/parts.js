// WRECKYARD parts: factories that turn a tool + a point into physics bodies.
// Beam ends snap ("weld") to any nearby particle, so structures join up.
import { PART_TYPES } from './config.js';
import { addParticle, addConstraint, removePart } from './engine.js';

function nearestParticle(E, x, y, maxD, excludeId) {
  let best = null, bd = maxD;
  for (const p of E.particles) {
    if (p.partId === excludeId) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// A foreign particle within maxD of (x,y) — for welding crossings instead
// of spawning a coincident twin that the solver would blast apart.
function snapNear(E, x, y, maxD, excludeId) {
  let best = null, bd = maxD;
  for (const p of E.particles) {
    if (p.partId === excludeId) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function endpoint(E, G, x, y, mass, kind) {
  const snap = nearestParticle(E, x, y, 26, -1);
  if (snap) return snap;
  return addParticle(E, x, y, { mass, kind, partId: G.nextId, r: 7 });
}

export function spawnPart(G, kind, x, y, opts = {}) {
  const E = G.engine, T = PART_TYPES[kind];
  const id = G.nextId++;
  const part = { id, kind, pts: [], meta: {} };
  const mk = (px, py, o) => addParticle(E, px, py, { ...o, partId: id });
  if (kind === 'wood' || kind === 'steel') {
    // Segmented beam: particles every ~32px, chained by rods plus a
    // skip-one rod that resists bending — so balls roll ON the beam
    // instead of falling between its two end particles.
    const len = opts.len || T.len;
    const ang = opts.angle ?? 0;
    const n = Math.max(2, Math.round(len / 24) + 1);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let prev = null;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = x + (t - 0.5) * len * dx, py = y + (t - 0.5) * len * dy;
      let pt, snapped = null;
      if (i === 0 || i === n - 1) {
        const before = E.particles.length;
        pt = endpoint(E, G, px, py, T.mass, kind);
        // endpoint() reuses a nearby particle when it welds (no new one).
        if (E.particles.length === before) snapped = pt;
      } else pt = mk(px, py, { mass: T.mass / n, kind, r: 8 });
      pt.partId = id;
      part.pts.push(pt);
      if (snapped) (part._snaps = part._snaps || []).push({ joint: snapped, end: i === 0 ? 'first' : 'last' });
      if (prev) addConstraint(E, prev, pt, { type: 'rod', break: T.break, stiff: 1 });
      if (part.pts.length >= 3) addConstraint(E, part.pts[part.pts.length - 3], pt, { type: 'rod', break: T.break, stiff: 1 });
      if (part.pts.length >= 4) addConstraint(E, part.pts[part.pts.length - 4], pt, { type: 'rod', break: T.break, stiff: 1 });
      prev = pt;
    }
    // Triangle-brace each welded joint against hinging.
    for (const sn of part._snaps || []) {
      const second = sn.end === 'first' ? part.pts[1] : part.pts[part.pts.length - 2];
      if (!second) continue;
      for (const c of E.constraints) {
        const other = c.a === sn.joint ? c.b : c.b === sn.joint ? c.a : null;
        if (other && other.partId !== id && other !== second) {
          addConstraint(E, second, other, { type: 'rod', break: T.break, stiff: 1 });
          break;
        }
      }
    }
    delete part._snaps;
    part.meta = { w: T.w, len };
  } else if (kind === 'wheel') {
    const p = mk(x, y, { mass: T.mass, kind, r: T.r, motor: true });
    part.pts = [p]; part.meta = { r: T.r };
  } else if (kind === 'ball') {
    const p = mk(x, y, { mass: T.mass, kind, r: T.r });
    part.pts = [p]; part.meta = { r: T.r };
  } else if (kind === 'balloon') {
    const p = mk(x, y, { mass: T.mass, kind, r: T.r, lift: T.lift });
    part.pts = [p]; part.meta = { r: T.r };
    // Tie the balloon to whatever it was dropped on.
    const anchor = nearestParticle(E, x, y + T.r + 10, 60, id);
    if (anchor) addConstraint(E, p, anchor, { type: 'rope', break: T.break, rest: 46 });
  } else if (kind === 'crate') {
    const s = T.size / 2;
    const c = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([ox, oy]) => snapNear(E, x + ox, y + oy, 12, id) || mk(x + ox, y + oy, { mass: T.mass / 4, kind, r: 8 }));
    for (let i = 0; i < 4; i++) addConstraint(E, c[i], c[(i + 1) % 4], { type: 'rod', break: 0.6 });
    addConstraint(E, c[0], c[2], { type: 'rod', break: 9 });
    addConstraint(E, c[1], c[3], { type: 'rod', break: 9 });
    part.pts = c; part.meta = { size: T.size };
  } else if (kind === 'rope') {
    // opts.x2/y2: chain from (x,y) to (x2,y2).
    const x2 = opts.x2 ?? x, y2 = opts.y2 ?? y;
    const dist = Math.hypot(x2 - x, y2 - y);
    const n = Math.max(2, Math.round(dist / 26));
    let prev = endpoint(E, G, x, y, T.mass, kind);
    prev.partId = id;
    part.pts = [prev];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const px = x + (x2 - x) * t, py = y + (y2 - y) * t;
      const p = i === n ? endpoint(E, G, px, py, T.mass, kind) : mk(px, py, { mass: T.mass, kind, r: 4 });
      p.partId = id;
      addConstraint(E, prev, p, { type: 'rope', break: T.break });
      prev = p; part.pts.push(p);
    }
  } else if (kind === 'spring') {
    const x2 = opts.x2 ?? x + 90, y2 = opts.y2 ?? y;
    const a = endpoint(E, G, x, y, T.mass, kind);
    const b = endpoint(E, G, x2, y2, T.mass, kind);
    a.partId = id; b.partId = id;
    const rest = Math.hypot(x2 - x, y2 - y) * 0.75;
    addConstraint(E, a, b, { type: 'spring', break: T.break, rest });
    part.pts = [a, b]; part.meta = { rest };
  }
  G.parts.push(part);
  G.score += 5;
  return part;
}

// Part under a world point (for erase / grab).
export function partAt(G, x, y) {
  let best = null, bd = Infinity;
  for (const part of G.parts) {
    for (const pt of part.pts) {
      const d = Math.hypot(pt.x - x, pt.y - y);
      const tol = (part.meta.r || part.meta.size / 2 || 16) + 14;
      if (d < tol && d < bd) { best = part; bd = d; }
    }
    // Beam middle: allow grabbing the middle of a long beam too.
    if ((part.kind === 'wood' || part.kind === 'steel') && part.pts.length === 2) {
      const [a, b] = part.pts;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < 22 && d < bd) { best = part; bd = d; }
    }
  }
  return best;
}

export function removePartById(G, id) {
  removePart(G.engine, id);
  G.parts = G.parts.filter((p) => p.id !== id);
}
