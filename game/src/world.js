// SKYHOOK world: sky dressing, clouds, birds, rings, debris particles,
// wind display and the three challenges + free play scoring.
import { CFG, CHALLENGES, clamp, mulberry32 } from './config.js';

export class SkyWorld {
  constructor(seed) {
    this.rng = mulberry32(seed || 12345);
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: this.rng() * 3800 + 100, y: 60 + this.rng() * 420,
        rx: 90 + this.rng() * 110, ry: 26 + this.rng() * 22,
        solid: i % 3 === 0, drift: 0.05 + this.rng() * 0.12, seed: this.rng() * 6.28,
      });
    }
    this.birds = [];
    for (let i = 0; i < 7; i++) {
      this.birds.push({ x: this.rng() * 3600, y: 80 + this.rng() * 260, v: 0.4 + this.rng() * 0.7, ph: this.rng() * 6.28 });
    }
    this.rings = [
      { x: 1500, y: 330, r: 52, hit: false },
      { x: 2100, y: 150, r: 52, hit: false },
      { x: 2750, y: 320, r: 52, hit: false },
    ];
    this.fx = [];        // smoke / dust / sparks / confetti
    this.debris = [];    // wreckage resting on the grass
    this.slowmo = 0;     // slow-motion timer after a big breakup
    this.shake = 0;
  }
  addFx(kind, x, y, n, spread) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * 6.283, s = (0.4 + this.rng() * 1.6) * (spread || 1);
      this.fx.push({ kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.4, life: 1, decay: 0.008 + this.rng() * 0.02, size: 3 + this.rng() * 7 });
    }
    if (this.fx.length > 500) this.fx.splice(0, this.fx.length - 500);
  }
  update(dt, engine) {
    for (const c of this.clouds) { c.x += c.drift * dt * 60; if (c.x > 4100) c.x = -200; }
    for (const b of this.birds) { b.x += b.v * dt * 60; b.ph += dt * 6; if (b.x > 4100) { b.x = -80; b.y = 80 + this.rng() * 260; } }
    for (const f of this.fx) {
      f.x += f.vx * dt * 60; f.y += f.vy * dt * 60;
      if (f.kind === 'smoke') { f.vy -= 0.008; f.vx *= 0.995; f.size += 0.12; }
      if (f.kind === 'dust') { f.vy += 0.02; f.vx *= 0.97; }
      if (f.kind === 'spark') { f.vy += 0.05; }
      if (f.kind === 'debris') { f.vy += 0.06; f.vx *= 0.99; if (f.y > CFG.GROUND_Y - 4) { f.y = CFG.GROUND_Y - 4; f.vy = 0; f.vx *= 0.9; } }
      f.life -= f.decay * dt * 60;
    }
    this.fx = this.fx.filter(f => f.life > 0);
    if (this.slowmo > 0) this.slowmo -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    // engine solid clouds = the solid ones, in world coords
    engine.clouds = this.clouds.filter(c => c.solid).map(c => ({ x: c.x, y: c.y, rx: c.rx, ry: c.ry }));
  }
  // Machine centre (average of live parts) for camera + challenge checks.
  machineCenter(parts) {
    let x = 0, y = 0, n = 0;
    for (const part of parts) for (const p of part.particles) {
      if (p.dead || p.kind === 'ball') continue;
      x += p.x; y += p.y; n++;
    }
    if (!n) return null;
    return { x: x / n, y: y / n, n };
  }
  altitudeMeters(y) { return Math.max(0, Math.round((CFG.GROUND_Y - y) / CFG.PIXELS_PER_METER)); }
}

// Challenge progress + stars. One job: decide when a challenge is won.
export class ChallengeRun {
  constructor() { this.reset('free'); }
  reset(id) {
    this.id = id;
    this.def = CHALLENGES.find(c => c.id === id) || CHALLENGES[0];
    this.elapsed = 0; this.hold = 0; this.ringsHit = 0;
    this.won = false; this.stars = 0; this.score = 0; this.bestAlt = 0;
    this.message = '';
  }
  update(dt, engine, parts, world) {
    if (this.won || !engine.running) return;
    const c = world.machineCenter(parts);
    if (!c) return;
    const alt = world.altitudeMeters(c.y);
    this.bestAlt = Math.max(this.bestAlt, alt);
    this.score = Math.max(this.score, alt * 10 + this.ringsHit * 500);
    if (this.id === 'aloft') {
      const airborne = alt > 25 && !parts.some(pt => pt.particles.some(p => p.grounded));
      this.elapsed = airborne ? this.elapsed + dt : 0;
      if (this.elapsed >= 20) this.finish(3, 'STAYED ALOFT 20s!');
    } else if (this.id === 'rings') {
      for (const r of world.rings) {
        if (!r.hit && Math.hypot(c.x - r.x, c.y - r.y) < r.r) {
          r.hit = true; this.ringsHit++; this.score += 500;
          world.addFx('spark', r.x, r.y, 26, 1.6);
        }
      }
      if (this.ringsHit >= 3) this.finish(3, 'ALL 3 RINGS!');
    } else if (this.id === 'lifter') {
      const crate = parts.find(p => p.type === 'crate');
      if (crate) {
        const cy = crate.particles.reduce((s, p) => s + p.y, 0) / crate.particles.length;
        const calt = world.altitudeMeters(cy);
        this.hold = calt >= 100 ? this.hold + dt : 0;
        if (this.hold >= 5) this.finish(3, 'CRATE HELD AT 100 m!');
      }
    } else {
      this.score = Math.max(this.score, alt * 10);
    }
  }
  finish(stars, msg) {
    this.won = true; this.stars = stars; this.message = msg;
    this.score += 1000;
  }
}
export function starsFor(run) { return run.won ? run.stars : 0; }
export { clamp };
