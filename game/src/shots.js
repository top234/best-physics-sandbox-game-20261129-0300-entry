// SKYHOOK staged shots: deterministic scenes for the four screenshots.
// One job: build a dramatic machine, run the physics, park the camera.
import { CFG } from './config.js';
import * as Parts from './parts.js';

function frame(engine, parts, x, y, w, h) {
  const tl = Parts.spawnWood(engine, x, y, x + w, y);
  const tr = Parts.spawnWood(engine, x + w, y, x + w, y - h);
  const tp = Parts.spawnWood(engine, x + w, y - h, x, y - h);
  const lf = Parts.spawnWood(engine, x, y - h, x, y);
  const dg = Parts.spawnWood(engine, x, y, x + w, y - h);
  return [tl, tr, tp, lf, dg].filter(Boolean);
}

export function buildFlyingMachine(engine, parts, cx, cy) {
  // cx,cy = centre of the frame. Returns the parts list.
  const made = frame(engine, parts, cx - 55, cy + 40, 110, 70);
  parts.push(...made);
  const b1 = Parts.spawnBalloon(engine, cx - 60, cy - 110);
  const b2 = Parts.spawnBalloon(engine, cx, cy - 130);
  const b3 = Parts.spawnBalloon(engine, cx + 60, cy - 110);
  parts.push(b1, b2, b3);
  const p1 = Parts.spawnProp(engine, cx - 75, cy + 10);
  const p2 = Parts.spawnProp(engine, cx + 75, cy + 10);
  if (p1) { p1.particles[0].angle = Math.PI; parts.push(p1); }
  if (p2) { p2.particles[0].angle = 0; parts.push(p2); }
  const r = Parts.spawnRocket(engine, cx, cy + 55);
  if (r) { r.particles[0].angle = -Math.PI / 2; r.particles[0].thrust = 2.0; parts.push(r); }
  const w1 = Parts.spawnWheel(engine, cx - 45, cy + 55);
  const w2 = Parts.spawnWheel(engine, cx + 45, cy + 55);
  if (w1) parts.push(w1);
  if (w2) parts.push(w2);
  return made;
}

export function weldNearby(engine, parts, x1, y1, x2, y2) {
  // connect two existing points with a rope (used to hang cargo)
  const rope = Parts.spawnRope(engine, x1, y1, x2, y2);
  if (rope) parts.push(rope);
  return rope;
}

// Run the engine N fixed steps, swallowing events into fx.
function runSteps(engine, world, n, emit) {
  for (let i = 0; i < n; i++) {
    engine.step(1 / 60, (e) => {
      if (e.type === 'snap') { world.addFx('spark', e.x, e.y, 10, 1); world.addFx('debris', e.x, e.y, 6, 1.2); }
      if (e.type === 'pop') { world.addFx('spark', e.x, e.y, 18, 1.5); }
      if (e.type === 'impact') { world.addFx('dust', e.x, e.y - 6, 8, 1); }
    });
    if (emit) emit(i);
  }
}

export function buildShot(engine, parts, world, run, cam, kind) {
  engine.clear(); parts.length = 0;
  world.fx = []; world.debris = [];
  engine.running = kind !== 'build';
  let camTarget = { x: 650, y: 330 };
  if (kind === 'flight') {
    buildFlyingMachine(engine, parts, 900, 330);
    engine.running = true;
    runSteps(engine, world, 150, (i) => {
      if (i % 6 === 0) {
        const c = world.machineCenter(parts);
        if (c) world.addFx('smoke', c.x - 90, c.y + 30, 2, 0.6);
      }
    });
    camTarget = { x: 900, y: 300 };
    cam.zoom = 1;
  } else if (kind === 'crash') {
    buildFlyingMachine(engine, parts, 900, 330);
    engine.running = true;
    runSteps(engine, world, 120);
    // tear the machine apart: snap its frame links, pop one balloon
    let snapped = 0;
    for (const c of engine.constraints) {
      if (!c.dead && c.kind === 'beam' && snapped < 4) { c.dead = true; world.addFx('spark', (c.a.x + c.b.x) / 2, (c.a.y + c.b.y) / 2, 16, 1.8); snapped++; }
    }
    for (const p of engine.particles) {
      if (p.kind === 'balloon' && !p.popped) { p.popped = true; world.addFx('spark', p.x, p.y, 20, 1.6); break; }
    }
    world.shake = 1;
    runSteps(engine, world, 45, (i) => {
      if (i % 4 === 0) world.addFx('debris', 900 + (Math.random() - 0.5) * 160, 330, 2, 1.4);
    });
    camTarget = { x: 900, y: 330 };
    cam.zoom = 1;
  } else if (kind === 'build') {
    // half-built machine on the launchpad, tools ready, sim paused
    frame(engine, parts, 595, 600, 110, 70);
    const b1 = Parts.spawnBalloon(engine, 590, 470);
    const b2 = Parts.spawnBalloon(engine, 710, 470);
    if (b1) parts.push(b1);
    if (b2) parts.push(b2);
    const pr = Parts.spawnProp(engine, 770, 570);
    if (pr) parts.push(pr);
    const wh = Parts.spawnWheel(engine, 610, 615);
    if (wh) parts.push(wh);
    const cr = Parts.spawnCrate(engine, 830, 610);
    if (cr) parts.push(cr);
    engine.running = false;
    camTarget = { x: 680, y: 380 };
    cam.zoom = 1.05;
  } else { // rings
    buildFlyingMachine(engine, parts, 1420, 360);
    const crate = Parts.spawnCrate(engine, 1420, 520);
    if (crate) {
      parts.push(crate);
      weldNearby(engine, parts, 1420, 400, 1420, 494);
    }
    world.rings[0].hit = true; run.ringsHit = 1;
    engine.running = true;
    runSteps(engine, world, 90, (i) => {
      if (i % 6 === 0) {
        const c = world.machineCenter(parts);
        if (c) world.addFx('smoke', c.x - 90, c.y + 30, 2, 0.6);
      }
    });
    camTarget = { x: 1560, y: 330 };
    cam.zoom = 1;
  }
  cam.x = camTarget.x; cam.y = camTarget.y; cam.clamp();
  return camTarget;
}
export { CFG };
