// SKYHOOK part factory: every buildable piece is born here.
// A part owns its particles + constraints; the engine owns the motion.
import { Particle, Constraint } from './engine.js';
import { CFG, dist } from './config.js';

let NEXT_ID = 1;

export function makePart(type, particles, constraints, extra) {
  const part = { id: NEXT_ID++, type, particles, constraints, ...(extra || {}) };
  for (const p of particles) p.part = part;
  for (const c of constraints) c.part = part;
  return part;
}

// Weld a particle to the nearest existing particle of another part,
// so click-spawned pieces actually attach to the machine (a balloon whose
// anchor floats free, or a prop bolted to nothing, would just drift away).
export function weldNear(engine, p, maxD, exclude) {
  let best = null, bd = maxD || 110;
  for (const q of engine.particles) {
    if (q === p || q.dead || q.kind === 'ball') continue;
    if (exclude && exclude.includes(q)) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bd) { bd = d; best = q; }
  }
  if (!best) return null;
  return engine.addConstraint(new Constraint(p, best, 'beam', 0.5));
}

// Find an existing particle near (x,y) to weld onto, else null.
export function snapTarget(engine, x, y) {
  let best = null, bd = CFG.SNAP_DIST;
  for (const p of engine.particles) {
    if (p.dead || p.kind === 'ball') continue;
    const d = dist(x, y, p.x, p.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function spawnWood(engine, x1, y1, x2, y2) {
  const a = snapTarget(engine, x1, y1) || engine.addParticle(new Particle(x1, y1, 7, 1.0, 'point'));
  const b = snapTarget(engine, x2, y2) || engine.addParticle(new Particle(x2, y2, 7, 1.0, 'point'));
  if (a === b) return null;
  const c = engine.addConstraint(new Constraint(a, b, 'beam', 0.55));
  return makePart('wood', [a, b], [c]);
}
export function spawnSteel(engine, x1, y1, x2, y2) {
  const a = snapTarget(engine, x1, y1) || engine.addParticle(new Particle(x1, y1, 8, 2.4, 'point'));
  const b = snapTarget(engine, x2, y2) || engine.addParticle(new Particle(x2, y2, 8, 2.4, 'point'));
  if (a === b) return null;
  const c = engine.addConstraint(new Constraint(a, b, 'beam', 0.28));
  return makePart('steel', [a, b], [c]);
}
export function spawnBalloon(engine, x, y) {
  const p = engine.addParticle(new Particle(x, y, 34, 0.55, 'balloon'));
  const anchor = engine.addParticle(new Particle(x, y + 46, 5, 0.4, 'point'));
  const c = engine.addConstraint(new Constraint(p, anchor, 'rope', 0.9));
  const weld = weldNear(engine, anchor, 110, [p]);
  const cons = weld ? [c, weld] : [c];
  return makePart('balloon', [p, anchor], cons, { anchor });
}
export function spawnProp(engine, x, y) {
  const p = engine.addParticle(new Particle(x, y, 12, 1.1, 'prop'));
  p.angle = 0; // pushes right by default; player rotates with drag direction
  const weld = weldNear(engine, p, 110, []);
  return makePart('prop', [p], weld ? [weld] : []);
}
export function spawnRocket(engine, x, y) {
  const p = engine.addParticle(new Particle(x, y, 13, 1.6, 'rocket'));
  p.angle = -Math.PI / 2; p.thrust = 0;
  const weld = weldNear(engine, p, 110, []);
  return makePart('rocket', [p], weld ? [weld] : []);
}
export function spawnCannon(engine, x, y) {
  const p = engine.addParticle(new Particle(x, y, 14, 2.2, 'cannon'));
  p.angle = -Math.PI / 4; p.cool = 0;
  const weld = weldNear(engine, p, 110, []);
  return makePart('cannon', [p], weld ? [weld] : []);
}
export function spawnWheel(engine, x, y) {
  const p = engine.addParticle(new Particle(x, y, 17, 1.4, 'wheel'));
  const weld = weldNear(engine, p, 110, []);
  return makePart('wheel', [p], weld ? [weld] : []);
}
export function spawnRope(engine, x1, y1, x2, y2) {
  const a = snapTarget(engine, x1, y1) || engine.addParticle(new Particle(x1, y1, 4, 0.5, 'point'));
  const b = snapTarget(engine, x2, y2) || engine.addParticle(new Particle(x2, y2, 4, 0.5, 'point'));
  if (a === b) return null;
  const c = engine.addConstraint(new Constraint(a, b, 'rope', 1.2));
  return makePart('rope', [a, b], [c]);
}
export function spawnSpring(engine, x1, y1, x2, y2) {
  const a = snapTarget(engine, x1, y1) || engine.addParticle(new Particle(x1, y1, 6, 0.8, 'point'));
  const b = snapTarget(engine, x2, y2) || engine.addParticle(new Particle(x2, y2, 6, 0.8, 'point'));
  if (a === b) return null;
  const c = engine.addConstraint(new Constraint(a, b, 'spring', 0.9));
  return makePart('spring', [a, b], [c]);
}
export function spawnCrate(engine, x, y) {
  // a heavy box: 4 corner particles, 6 links (sides + diagonals)
  const s = 26, m = 3.2;
  const tl = engine.addParticle(new Particle(x - s, y - s, 7, m, 'corner'));
  const tr = engine.addParticle(new Particle(x + s, y - s, 7, m, 'corner'));
  const br = engine.addParticle(new Particle(x + s, y + s, 7, m, 'corner'));
  const bl = engine.addParticle(new Particle(x - s, y + s, 7, m, 'corner'));
  const cs = [
    new Constraint(tl, tr, 'beam', 0.3), new Constraint(tr, br, 'beam', 0.3),
    new Constraint(br, bl, 'beam', 0.3), new Constraint(bl, tl, 'beam', 0.3),
    new Constraint(tl, br, 'beam', 0.3), new Constraint(tr, bl, 'beam', 0.3),
  ];
  for (const c of cs) engine.addConstraint(c);
  const weld = weldNear(engine, tl, 110, [tl, tr, br, bl]);
  if (weld) cs.push(weld);
  return makePart('crate', [tl, tr, br, bl], cs);
}
export function fireCannon(engine, cannonPart) {
  const p = cannonPart.particles[0];
  if (!p || p.cool > 0) return null;
  p.cool = 1.6;
  const bx = p.x + Math.cos(p.angle) * 30, by = p.y + Math.sin(p.angle) * 30;
  const ball = engine.addParticle(new Particle(bx, by, 9, 2.0, 'ball'));
  ball.ox = bx - Math.cos(p.angle) * 14; ball.oy = by - Math.sin(p.angle) * 14;
  ball.life = 6;
  return ball;
}
// Remove a whole part (and orphaned particles it alone owned).
export function erasePart(engine, part) {
  for (const c of part.constraints) engine.removeConstraint(c);
  for (const p of part.particles) {
    const shared = engine.constraints.some(c => !c.dead && (c.a === p || c.b === p));
    const otherPart = engine.particles.some(q => q !== p && !q.dead && q.part && q.part !== part && false);
    if (!shared && !otherPart) engine.removeParticle(p);
    else if (p.part === part && p.kind !== 'point') engine.removeParticle(p);
  }
  engine.prune();
}
