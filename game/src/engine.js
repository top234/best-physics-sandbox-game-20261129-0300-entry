// WRECKYARD engine: hand-written verlet particle physics.
// Bodies are particles + distance constraints (constraints hold particle
// OBJECTS, so removing a part never breaks indices). A constraint carries
// a break strain; overload snaps it with a crack (the step reports the
// break points in E.snapped). No external library.
import { WORLD } from './config.js';

export function createEngine() {
  return {
    particles: [],   // {x,y,px,py,inv,r,fixed,kind,partId,lift,motor,spin,dead}
    constraints: [], // {a,b,rest,stiff,break,type,stress,damage,slack}
    snapped: [],     // {x,y,type} broken this step
    time: 0,
  };
}

export function addParticle(E, x, y, opts = {}) {
  const p = {
    x, y, px: x - (opts.vx || 0) / 60, py: y - (opts.vy || 0) / 60,
    inv: opts.fixed ? 0 : 1 / (opts.mass || 1),
    r: opts.r || 6, fixed: !!opts.fixed, kind: opts.kind || 'dot',
    partId: opts.partId ?? -1, lift: opts.lift || 0, motor: !!opts.motor,
    spin: 0, dead: false,
  };
  E.particles.push(p);
  return p;
}

export function addConstraint(E, pa, pb, opts = {}) {
  const dx = pb.x - pa.x, dy = pb.y - pa.y;
  const c = {
    a: pa, b: pb, rest: opts.rest ?? Math.hypot(dx, dy), stiff: opts.stiff ?? 1,
    break: opts.break ?? 0.3, type: opts.type || 'rod',
    stress: 0, damage: 0, slack: opts.type === 'rope',
  };
  E.constraints.push(c);
  return c;
}

function groundAt(G, x) {
  if (G.challenge === 'bridge') {
    const [g0, g1] = G.gap;
    // Pit floor: a ball that misses the bridge lands in the pit (visible,
    // grabbable) instead of falling forever and slingshotting back.
    if (x > g0 && x < g1) return 690;
  }
  return WORLD.groundY;
}

export function stepEngine(E, G, dt) {
  const g = G.gravityMode === 'low' ? WORLD.lowGravity
    : G.gravityMode === 'flip' ? -WORLD.gravity : WORLD.gravity;
  const wind = G.wind;
  const sub = WORLD.substeps;
  const h = dt / sub;
  E.snapped.length = 0;
  for (let s = 0; s < sub; s++) {
    for (const p of E.particles) {
      if (p.fixed || p.inv === 0) continue;
      const vx = (p.x - p.px) * 0.995, vy = (p.y - p.py) * 0.995;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * WORLD.windMax * p.inv * h * h * 60;
      p.y += vy + (g - p.lift) * h * h;
      if (p.motor) p.spin += h * 9;
    }
    for (let it = 0; it < WORLD.constraintIters; it++) {
      for (const c of E.constraints) {
        const pa = c.a, pb = c.b;
        const dx = pb.x - pa.x, dy = pb.y - pa.y;
        const d = Math.hypot(dx, dy);
        if (d === 0) continue;
        const strain = (d - c.rest) / c.rest;
        c.stress = Math.abs(strain);
        if (c.slack && strain < 0) continue; // rope only pulls
        const diff = (d - c.rest) / d;
        const w = pa.inv + pb.inv;
        if (w === 0) continue;
        const k = c.type === 'spring' ? 0.35 : 1.0 * c.stiff;
        const off = diff * k;
        pa.x += dx * off * (pa.inv / w);
        pa.y += dy * off * (pa.inv / w);
        pb.x -= dx * off * (pb.inv / w);
        pb.y -= dy * off * (pb.inv / w);
      }
    }
    for (let i = E.constraints.length - 1; i >= 0; i--) {
      const c = E.constraints[i];
      if (c.break >= 9) continue;
      if (c.stress > c.break) {
        c.damage += c.stress - c.break;
        if (c.damage > 0.05) {
          E.snapped.push({ x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2, type: c.type });
          E.constraints.splice(i, 1);
        }
      } else c.damage = Math.max(0, c.damage - 0.01);
    }
    for (const p of E.particles) {
      if (p.inv === 0) continue;
      const gy = groundAt(G, p.x);
      if (p.y + p.r > gy) { p.y = gy - p.r; p.py = p.y + (p.y - p.py) * -0.25; }
      if (p.y - p.r < 8) p.y = 8 + p.r;
      if (p.x - p.r < 8) p.x = 8 + p.r;
      if (p.x + p.r > WORLD.width - 8) p.x = WORLD.width - 8 - p.r;
    }
    for (let i = 0; i < E.particles.length; i++) {
      const a = E.particles[i];
      for (let j = i + 1; j < E.particles.length; j++) {
        const b = E.particles[j];
        if (a.inv === 0 && b.inv === 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < min * min) {
          const d = Math.sqrt(d2), push = (min - d) / d;
          const w = a.inv + b.inv;
          if (w === 0) continue;
          a.x -= dx * push * (a.inv / w);
          a.y -= dy * push * (a.inv / w);
          b.x += dx * push * (b.inv / w);
          b.y += dy * push * (b.inv / w);
        }
      }
    }
  }
  E.time += dt;
}

// Remove a whole part: drop its particles and any constraint touching them.
export function removePart(E, partId) {
  E.constraints = E.constraints.filter((c) => c.a.partId !== partId && c.b.partId !== partId);
  E.particles = E.particles.filter((p) => p.partId !== partId);
}
