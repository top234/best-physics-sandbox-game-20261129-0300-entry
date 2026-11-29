// WRECKYARD staged shots: ?shot=collapse|build|vehicle|bridge&seed=N renders
// a deterministic mid-action scene from the game itself, for screenshots.
import { WORLD, rng } from './config.js';
import { spawnPart } from './parts.js';
import { stepEngine } from './engine.js';
import { startChallenge, addBurst } from './world.js';

function preStep(G, frames) {
  for (let i = 0; i < frames; i++) stepEngine(G.engine, G, 1 / 60);
}

function beamRow(G, y, x0, x1, kind, r) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    spawnPart(G, kind, x, y + (r() - 0.5) * 6, { angle: (r() - 0.5) * 0.12, len: 130 });
  }
}

export function buildShot(G, name, seed) {
  const r = rng(seed || 11);
  G.shotMode = name;
  G.screen = 'play';
  G.showHelp = false;
  G.simRunning = true;
  G.audio.musicOn = false;
  if (name === 'collapse') {
    // Tall tower, mid-collapse: stacked crates + beams, leaning, ball smashing in.
    G.challenge = 'free'; G.gap = [0, 0];
    for (let lvl = 0; lvl < 6; lvl++) {
      const y = WORLD.groundY - 30 - lvl * 62;
      const lean = lvl * 7;
      spawnPart(G, 'crate', 800 + lean, y);
      spawnPart(G, 'crate', 800 + lean + 58, y);
      beamRow(G, y - 34, 760 + lean, 900 + lean, lvl % 2 ? 'wood' : 'steel', r);
    }
    const ball = spawnPart(G, 'ball', 560, 180);
    ball.pts[0].px = ball.pts[0].x - 9; // incoming velocity
    spawnPart(G, 'wheel', 1050, WORLD.groundY - 60);
    spawnPart(G, 'wheel', 1150, WORLD.groundY - 26);
    spawnPart(G, 'balloon', 300, 220); // free balloon drifting up
    preStep(G, 62);
    addBurst(G, 820, 420, 26, '#c9a86a');
    addBurst(G, 700, 500, 18, '#e8d199');
    G.slowmo = 0.5;
  } else if (name === 'build') {
    // Half-finished house frame: posts + top/mid beams + steel diagonal,
    // every joint welded to a shared particle, so the frame stands as one.
    G.challenge = 'free'; G.gap = [0, 0];
    spawnPart(G, 'wood', 660, 560, { angle: Math.PI / 2, len: 160 });
    spawnPart(G, 'wood', 800, 560, { angle: Math.PI / 2, len: 160 });
    spawnPart(G, 'wood', 730, 480, { angle: 0, len: 140 });
    spawnPart(G, 'wood', 730, 560, { angle: 0, len: 140 });
    spawnPart(G, 'steel', 730, 560, { angle: -0.85, len: 212 });
    spawnPart(G, 'balloon', 980, 260); // free balloon drifting up
    spawnPart(G, 'crate', 950, WORLD.groundY - 36);
    const w = spawnPart(G, 'wheel', 1060, WORLD.groundY - 26);
    w.pts[0].px = w.pts[0].x - 4;
    const b = spawnPart(G, 'ball', 1150, 300);
    b.pts[0].px = b.pts[0].x - 2;
    preStep(G, 14);
    // Ghost beam being dragged onto the frame — the build interaction.
    G.tool.dragStart = { x: 660, y: 480 };
    G.tool.dragCur = { x: 800, y: 430 };
    G.tool.selected = 'wood';
    addBurst(G, 1060, WORLD.groundY - 20, 10, '#c9a86a');
  } else if (name === 'vehicle') {
    // Motor car mid-jump: spawned airborne with matched speed, so the loose
    // assembly flies as one piece (free fall acts on every part equally).
    G.challenge = 'free'; G.gap = [0, 0];
    spawnPart(G, 'crate', 500, WORLD.groundY - 36);
    spawnPart(G, 'crate', 500, WORLD.groundY - 92);
    const mark = G.engine.particles.length; // car particles start here
    spawnPart(G, 'wood', 650, 320, { angle: 0, len: 150 });
    spawnPart(G, 'steel', 650, 302, { angle: 0, len: 90 });
    spawnPart(G, 'wheel', 595, 356);
    spawnPart(G, 'wheel', 705, 356);
    // Matched rightward speed on every car particle (verlet substeps double
    // the stored offset, so 5/step here flies at ~10/step).
    for (let i = mark; i < G.engine.particles.length; i++) G.engine.particles[i].px = G.engine.particles[i].x - 5;
    spawnPart(G, 'balloon', 350, 280); // free balloon drifting up
    spawnPart(G, 'ball', 1250, WORLD.groundY - 100);
    preStep(G, 24);
    addBurst(G, 560, WORLD.groundY - 100, 16, '#c9a86a');
  } else if (name === 'bridge') {
    // Player bridge complete: beams welded end-to-end (endpoints within
    // snap range), anchored to both crates, ball rolling across to the flag.
    startChallenge(G, 'bridge');
    for (const cx of [800, 920, 1045]) {
      spawnPart(G, 'wood', cx, WORLD.groundY - 14, { angle: 0, len: 130 });
    }
    // Pier: two crates on the pit floor propping the bridge mid-span.
    spawnPart(G, 'crate', 875, 662);
    spawnPart(G, 'crate', 925, 662);
    const w = spawnPart(G, 'wheel', 660, WORLD.groundY - 28);
    w.pts[0].px = w.pts[0].x - 3;
    const ball = G.parts.find((p) => p.kind === 'ball');
    if (ball) { ball.pts[0].x = 790; ball.pts[0].y = WORLD.groundY - 38; ball.pts[0].px = ball.pts[0].x - 6; ball.pts[0].py = ball.pts[0].y; }
    preStep(G, 26);
    addBurst(G, 790, WORLD.groundY - 30, 10, '#c9a86a');
  }
  G.message = '';
  // Freeze at the staged instant (the screenshot is taken ~2s after load):
  // without this the tower finishes collapsing and the car lands first.
  // The bridge shot keeps running: the ball needs the live second to
  // roll across and trigger the win banner.
  if (name !== 'bridge') {
    G.simRunning = false;
    for (const d of G.dust) d.life = 3;
  }
}
