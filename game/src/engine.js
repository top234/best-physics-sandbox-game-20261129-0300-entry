// SKYHOOK physics engine: verlet particles + distance constraints.
// Hand-written, no libraries. One job: move points, keep links, break them.
import { CFG, clamp } from './config.js';

export class Particle {
  constructor(x, y, r, mass, kind) {
    this.x = x; this.y = y; this.ox = x; this.oy = y;
    this.r = r; this.m = mass; this.inv = mass > 0 ? 1 / mass : 0;
    this.kind = kind || 'point';   // point | balloon | prop | wheel | ball | corner
    this.dead = false; this.grounded = false;
    this.vx = 0; this.vy = 0;
    this.lift = 0; this.thrust = 0; this.angle = -Math.PI / 2;
    this.popped = false; this.spin = 0; this.cool = 0;
  }
}

export class Constraint {
  constructor(a, b, kind, breakStrain) {
    this.a = a; this.b = b; this.kind = kind; // beam | weld | rope | spring
    this.rest = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    this.breakStrain = breakStrain;           // strain above this snaps
    this.stress = 0; this.dead = false;
  }
}

export class Engine {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.events = [];        // {type,x,y,mag} consumed by the game each frame
    this.running = false;
    this.time = 0;
    this.wind = 0;           // -1..1, changes slowly
    this.windTimer = 0;
    this.gravityFlip = 1;
  }
  addParticle(p) { this.particles.push(p); return p; }
  addConstraint(c) { this.constraints.push(c); return c; }
  removeParticle(p) { p.dead = true; }
  removeConstraint(c) { c.dead = true; }
  prune() {
    this.particles = this.particles.filter(p => !p.dead);
    this.constraints = this.constraints.filter(c => !c.dead);
  }
  clear() { this.particles = []; this.constraints = []; this.events = []; this.time = 0; }

  step(dt, onEvent) {
    this.time += dt;
    // wind drifts slowly
    this.windTimer -= dt * 1000;
    if (this.windTimer <= 0) {
      this.windTimer = CFG.WIND_CHANGE_MS;
      this.windTarget = (Math.random() * 2 - 1) * CFG.WIND_MAX;
    }
    if (this.windTarget === undefined) this.windTarget = 0.03;
    this.wind += (this.windTarget - this.wind) * 0.002;
    const g = CFG.GRAVITY * this.gravityFlip;
    for (const p of this.particles) {
      if (p.dead || p.inv === 0) continue;
      let ax = this.wind * (p.kind === 'balloon' ? 2.2 : 0.7);
      let ay = g;
      if (p.kind === 'balloon' && !p.popped) ay -= 3.6;           // balloon lift
      if (p.kind === 'prop' && this.running) {                    // propeller push
        ax += Math.cos(p.angle) * 0.30; ay += Math.sin(p.angle) * 0.30;
      }
      if (p.kind === 'rocket' && this.running && p.thrust > 0) { // rocket burst
        ax += Math.cos(p.angle) * 0.85; ay += Math.sin(p.angle) * 0.85;
        p.thrust -= dt;
      }
      const nx = p.x + (p.x - p.ox) * CFG.AIR_DRAG + ax * dt * dt * 60;
      const ny = p.y + (p.y - p.oy) * CFG.AIR_DRAG + ay * dt * dt * 60;
      p.vx = nx - p.x; p.vy = ny - p.y;
      p.ox = p.x; p.oy = p.y; p.x = nx; p.y = ny;
      if (p.kind === 'prop') p.spin += dt * 22;
    }
    // constraints
    for (let it = 0; it < CFG.CONSTRAINT_ITERS; it++) {
      for (const c of this.constraints) {
        if (c.dead) continue;
        const a = c.a, b = c.b;
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy) || 0.0001;
        const strain = (d - c.rest) / c.rest;
        c.stress = Math.abs(strain);
        if (c.kind === 'rope') { if (d <= c.rest) continue; }
        if (c.kind === 'spring') {
          const f = (d - c.rest) * 0.02;
          const ux = dx / d, uy = dy / d;
          const tot = a.inv + b.inv || 1;
          a.x += ux * f * (a.inv / tot) * 2; a.y += uy * f * (a.inv / tot) * 2;
          b.x -= ux * f * (b.inv / tot) * 2; b.y -= uy * f * (b.inv / tot) * 2;
          continue;
        }
        const diff = (d - c.rest) / d;
        const tot = a.inv + b.inv || 1;
        const fa = a.inv / tot, fb = b.inv / tot;
        a.x += dx * diff * fa; a.y += dy * diff * fa;
        b.x -= dx * diff * fb; b.y -= dy * diff * fb;
      }
    }
    // snap overloaded links
    for (const c of this.constraints) {
      if (c.dead) continue;
      const d = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
      const strain = Math.abs(d - c.rest) / c.rest;
      c.stress = strain;
      if (strain > c.breakStrain) {
        c.dead = true;
        const mx = (c.a.x + c.b.x) / 2, my = (c.a.y + c.b.y) / 2;
        this.events.push({ type: 'snap', x: mx, y: my, mag: strain });
      }
    }
    // particle-particle collisions (circles)
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i]; if (a.dead) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const rr = a.r + b.r; const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < rr * rr) {
          const d = Math.sqrt(d2), push = (rr - d) / d;
          const tot = a.inv + b.inv || 1;
          a.x -= dx * push * 0.5 * (a.inv / tot) * 2; a.y -= dy * push * 0.5 * (a.inv / tot) * 2;
          b.x += dx * push * 0.5 * (b.inv / tot) * 2; b.y += dy * push * 0.5 * (b.inv / tot) * 2;
          // iron ball pops balloons on a hard hit
          if ((a.kind === 'ball' && b.kind === 'balloon') || (b.kind === 'ball' && a.kind === 'balloon')) {
            const bal = a.kind === 'balloon' ? a : b;
            if (!bal.popped) { bal.popped = true; this.events.push({ type: 'pop', x: bal.x, y: bal.y, mag: 1 }); }
          }
        }
      }
    }
    // solid clouds: soft round platforms the machine can bump and split
    for (const p of ps) {
      if (p.dead) continue;
      for (const cl of this.clouds || []) {
        const dx = p.x - cl.x, dy = p.y - cl.y;
        const rx = cl.rx + p.r, ry = cl.ry + p.r;
        const q = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (q < 1 && q > 0.001) {
          const s = 1 / Math.sqrt(q);
          p.x = cl.x + dx * s; p.y = cl.y + dy * s;
        }
      }
    }
    // ground collision + landing impacts
    for (const p of ps) {
      if (p.dead) continue;
      p.grounded = false;
      if (p.y + p.r > CFG.GROUND_Y) {
        const impact = Math.abs(p.vy);
        p.y = CFG.GROUND_Y - p.r;
        p.oy = p.y + p.vy * 0.35;            // small bounce
        p.ox = p.x + (p.x - p.ox) * 0.82;    // ground friction
        p.grounded = true;
        if (impact > 3.2) this.events.push({ type: 'impact', x: p.x, y: CFG.GROUND_Y, mag: impact });
        if (p.kind === 'balloon' && impact > 4.5 && !p.popped) {
          p.popped = true; this.events.push({ type: 'pop', x: p.x, y: p.y, mag: 1 });
        }
        if (p.kind === 'ball' && impact > 1) { p.dead = true; this.events.push({ type: 'thud', x: p.x, y: CFG.GROUND_Y, mag: impact }); }
      }
      // side walls: keep the machine in the sky
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > 4000 - p.r) { p.x = 4000 - p.r; }
      if (p.y < -2600) { p.y = -2600; }
    }
    this.prune();
    if (onEvent) { for (const e of this.events) onEvent(e); this.events.length = 0; }
  }
}
