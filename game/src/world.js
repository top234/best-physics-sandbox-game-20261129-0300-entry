// WRECKYARD world: yard scenery, dust/spark effects, challenge setup and
// win checks, scoring and stars. Scenery is generated once per seed.
import { WORLD, CHALLENGES, rng } from './config.js';
import { spawnPart } from './parts.js';
import { addParticle } from './engine.js';

export function createWorld(seed) {
  const r = rng(seed || 7);
  const clouds = [];
  for (let i = 0; i < 6; i++) clouds.push({ x: r() * WORLD.width, y: 40 + r() * 130, s: 0.7 + r() * 0.9, v: 4 + r() * 7 });
  const crates = [];
  for (let i = 0; i < 5; i++) crates.push({ x: 60 + r() * 220, y: WORLD.groundY - 26 - (i % 2) * 52, s: 44 + r() * 14, rot: (r() - 0.5) * 0.2 });
  const tires = [];
  for (let i = 0; i < 4; i++) tires.push({ x: 1330 + r() * 200, y: WORLD.groundY - 18 - (i % 2) * 34, r: 20 + r() * 8 });
  return { seed, clouds, crates, tires, craneX: 1180 };
}

// Dust / spark bursts. Each burst: {x,y,n,color,life}
export function addBurst(G, x, y, n, color) {
  G.dust.push({ x, y, n, color, life: 1 });
}

export function updateDust(G, dt) {
  for (const d of G.dust) d.life -= dt * 1.4;
  G.dust = G.dust.filter((d) => d.life > 0);
  // Clouds drift.
  for (const c of G.scenery.clouds) { c.x += c.v * dt; if (c.x > WORLD.width + 120) c.x = -120; }
}

// --- Challenges ----------------------------------------------------------

export function startChallenge(G, id) {
  G.challenge = id;
  G.challengeState = { started: 0, won: false, stars: 0, holdT: 0, ballSpawned: false, t: 0 };
  G.gap = CHALLENGES[id]?.gap || [0, 0];
  G.target = CHALLENGES[id]?.target || null;
  G.flagX = CHALLENGES[id]?.flagX || 0;
  // Clear the yard, keep scenery.
  G.engine.particles.length = 0;
  G.engine.constraints.length = 0;
  G.parts.length = 0;
  G.dust.length = 0;
  if (id === 'bridge') {
    // Two fixed steel anchor posts at the gap edges — beams weld to them,
    // and the ball's path stays clear (crates on the path blocked it).
    const [g0, g1] = G.gap;
    addParticle(G.engine, g0, WORLD.groundY - 14, { fixed: true, kind: 'anchor', partId: -2, r: 9 });
    addParticle(G.engine, g1, WORLD.groundY - 14, { fixed: true, kind: 'anchor', partId: -2, r: 9 });
    spawnPart(G, 'ball', 600, WORLD.groundY - 22);
    G.message = 'Build a bridge across the gap, then press SPACE to roll the ball!';
  } else if (id === 'tower') {
    spawnPart(G, 'crate', 800, WORLD.groundY - 36);
    G.message = 'Build the tallest tower you can in 60 seconds!';
  } else if (id === 'launch') {
    spawnPart(G, 'ball', 240, WORLD.groundY - 22);
    spawnPart(G, 'spring', 300, WORLD.groundY - 40, { x2: 380, y2: WORLD.groundY - 90 });
    G.message = 'Build a launcher, then press SPACE and fling the ball into the ring!';
  } else {
    G.message = '';
  }
  G.screen = 'play';
}

export function towerHeight(G) {
  let top = WORLD.groundY;
  for (const p of G.engine.particles) if (p.y < top) top = p.y;
  return WORLD.groundY - top;
}

export function updateChallenge(G, dt) {
  const cs = G.challengeState;
  if (!cs || cs.won) return;
  cs.t += dt;
  if (G.challenge === 'bridge') {
    const ball = G.parts.find((p) => p.kind === 'ball');
    if (ball && ball.pts[0].x > G.flagX && ball.pts[0].y > WORLD.groundY - 60) {
      const used = G.parts.length;
      cs.stars = used <= 8 ? 3 : used <= 14 ? 2 : 1;
      winChallenge(G, `Bridge crossed! The ball reached the flag.`);
    }
  } else if (G.challenge === 'tower') {
    const h = towerHeight(G);
    G.bestHeight = Math.max(G.bestHeight || 0, h);
    if (cs.t > 60) { // time up: score the best height held
      cs.stars = h >= 420 ? 3 : h >= 300 ? 2 : h >= 180 ? 1 : 0;
      if (cs.stars > 0) winChallenge(G, `Tower held at ${Math.round(h)}px tall!`);
      else { G.message = 'Time! Tower too short — try again (R).'; cs.won = false; G.screen = 'play'; }
      return;
    }
    if (h >= 180) {
      cs.holdT += dt;
      if (cs.holdT >= 5) {
        cs.stars = h >= 420 ? 3 : h >= 300 ? 2 : 1;
        winChallenge(G, `Tower held 5s at ${Math.round(h)}px tall!`);
      }
    } else cs.holdT = 0;
  } else if (G.challenge === 'launch') {
    const ball = G.parts.find((p) => p.kind === 'ball');
    const t = G.target;
    if (ball && t && Math.hypot(ball.pts[0].x - t.x, ball.pts[0].y - t.y) < t.r) {
      cs.stars = G.parts.length <= 6 ? 3 : G.parts.length <= 10 ? 2 : 1;
      winChallenge(G, 'Bullseye! The ball landed in the target ring.');
    }
  }
}

function winChallenge(G, text) {
  const cs = G.challengeState;
  cs.won = true;
  G.score += cs.stars * 500;
  G.stars[G.challenge] = Math.max(G.stars[G.challenge] || 0, cs.stars);
  G.message = text + `  ★`.repeat(cs.stars) + `  +${cs.stars * 500} pts`;
  G.sfx('fanfare');
  addBurst(G, 800, 300, 40, '#ffd94a');
  G.slowmo = 0.6;
}
