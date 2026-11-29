// SKYHOOK renderer: sky, machine, effects, HUD and toolbar.
// One job: draw the whole game so a screenshot reads at a glance.
import { CFG, PART_DEFS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawToolbarIcon(ctx, id, cx, cy, s, spin) {
  ctx.save(); ctx.translate(cx, cy);
  if (id === 'wood' || id === 'steel') {
    ctx.rotate(-0.5);
    ctx.fillStyle = id === 'wood' ? '#b5772f' : '#8fa3b8';
    ctx.fillRect(-s, -s * 0.28, s * 2, s * 0.56);
    ctx.strokeStyle = id === 'wood' ? '#7d4f1a' : '#5a6b7d'; ctx.lineWidth = 2;
    ctx.strokeRect(-s, -s * 0.28, s * 2, s * 0.56);
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
  } else if (id === 'balloon') {
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.25, s * 0.75, s * 0.9, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(-s * 0.25, -s * 0.55, s * 0.2, s * 0.35, -0.4, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#7d4f1a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, s * 0.6); ctx.lineTo(0, s * 1.05); ctx.stroke();
  } else if (id === 'prop') {
    ctx.fillStyle = '#ffc81e';
    ctx.save(); ctx.rotate(spin || 0.6);
    ctx.fillRect(-s, -s * 0.18, s * 2, s * 0.36);
    ctx.restore();
    ctx.fillStyle = '#5a6b7d'; ctx.beginPath(); ctx.arc(0, 0, s * 0.32, 0, 6.283); ctx.fill();
  } else if (id === 'rocket') {
    ctx.fillStyle = '#d7dee8'; roundRect(ctx, -s * 0.4, -s, s * 0.8, s * 1.5, 6); ctx.fill();
    ctx.strokeStyle = '#7c8896'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.5); ctx.lineTo(0, s * 1.25); ctx.lineTo(s * 0.4, s * 0.5); ctx.closePath(); ctx.fill();
  } else if (id === 'cannon') {
    ctx.fillStyle = '#2b2f36';
    ctx.beginPath(); ctx.arc(0, s * 0.3, s * 0.55, 0, 6.283); ctx.fill();
    ctx.save(); ctx.rotate(-0.7); ctx.fillRect(0, -s * 0.3, s * 1.3, s * 0.6); ctx.restore();
    ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(s * 0.9, -s * 0.75, s * 0.22, 0, 6.283); ctx.fill();
  } else if (id === 'wheel') {
    ctx.fillStyle = '#22262c'; ctx.beginPath(); ctx.arc(0, 0, s * 0.9, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffc81e'; ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#ffc81e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-s * 0.7, 0); ctx.lineTo(s * 0.7, 0); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.7); ctx.stroke();
  } else if (id === 'rope') {
    ctx.strokeStyle = '#e8d9a0'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(-s, -s * 0.5); ctx.quadraticCurveTo(0, s * 0.9, s, -s * 0.5); ctx.stroke();
  } else if (id === 'spring') {
    ctx.strokeStyle = '#37c8ab'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(-s, 0);
    for (let i = 0; i < 5; i++) ctx.lineTo(-s + (i + 0.5) * (2 * s / 5), (i % 2 ? -1 : 1) * s * 0.45);
    ctx.lineTo(s, 0); ctx.stroke();
  } else if (id === 'crate') {
    ctx.fillStyle = '#a06a2c'; ctx.fillRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6);
    ctx.strokeStyle = '#6b4313'; ctx.lineWidth = 3; ctx.strokeRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6);
    ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.8); ctx.lineTo(s * 0.8, s * 0.8); ctx.moveTo(s * 0.8, -s * 0.8); ctx.lineTo(-s * 0.8, s * 0.8); ctx.stroke();
  } else if (id === 'erase') {
    ctx.strokeStyle = '#e33e5f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.7); ctx.lineTo(s * 0.7, s * 0.7); ctx.moveTo(s * 0.7, -s * 0.7); ctx.lineTo(-s * 0.7, s * 0.7); ctx.stroke();
  } else if (id === 'grab') {
    ctx.strokeStyle = '#4aa3ff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, -s * 0.4); ctx.moveTo(0, s * 0.4); ctx.lineTo(0, s); ctx.moveTo(-s, 0); ctx.lineTo(-s * 0.4, 0); ctx.moveTo(s * 0.4, 0); ctx.lineTo(s, 0); ctx.stroke();
  }
  ctx.restore();
}

export function drawScene(ctx, S) {
  const { engine, parts, world, run, toolbar, cam } = S;
  const W = CFG.W, H = CFG.H;
  const shakeX = world.shake ? (Math.random() - 0.5) * world.shake * 14 : 0;
  const shakeY = world.shake ? (Math.random() - 0.5) * world.shake * 14 : 0;
  // ---- sky (screen space) ----
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#3f9be0'); sky.addColorStop(0.55, '#7ec8f7'); sky.addColorStop(1, '#cfeefb');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // ---- world space ----
  ctx.save();
  ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  // sun
  const sun = { x: cam.x - 420, y: cam.y - 260 };
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 62, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,74,.25)';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 92, 0, 6.283); ctx.fill();
  // clouds (behind machine)
  for (const c of world.clouds) {
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, 6.283);
    ctx.ellipse(c.x - c.rx * 0.5, c.y + 8, c.rx * 0.55, c.ry * 0.7, 0, 0, 6.283);
    ctx.ellipse(c.x + c.rx * 0.5, c.y + 8, c.rx * 0.55, c.ry * 0.7, 0, 0, 6.283);
    ctx.fill();
    if (c.solid) { ctx.fillStyle = 'rgba(120,160,200,.35)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + c.ry * 0.55, c.rx * 0.9, c.ry * 0.4, 0, 0, 6.283); ctx.fill(); }
  }
  // birds
  ctx.strokeStyle = '#2c4a63'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const b of world.birds) {
    const flap = Math.sin(b.ph) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 12, b.y + flap); ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 12, b.y + flap);
    ctx.stroke();
  }
  // golden rings
  for (const r of world.rings) {
    if (run.id !== 'rings') continue; // rings only belong to the RING RUN challenge
    ctx.save(); ctx.translate(r.x, r.y);
    ctx.strokeStyle = r.hit ? '#9be15d' : '#ffc81e'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, r.r, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r.r - 8, 0, 6.283); ctx.stroke();
    ctx.restore();
  }
  // launchpad
  ctx.fillStyle = '#8a5a22'; ctx.fillRect(520, CFG.GROUND_Y - 12, 260, 12);
  ctx.fillStyle = '#a06a2c'; ctx.fillRect(520, CFG.GROUND_Y - 12, 260, 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('LAUNCHPAD', 650, CFG.GROUND_Y + 34);
  // ground: green hill band + dirt
  ctx.fillStyle = '#58a83c'; ctx.fillRect(-400, CFG.GROUND_Y, 4800, 60);
  ctx.fillStyle = '#7a5230'; ctx.fillRect(-400, CFG.GROUND_Y + 60, 4800, 400);
  ctx.fillStyle = '#4c8f33';
  for (let x = -400; x < 4400; x += 90) { ctx.beginPath(); ctx.arc(x, CFG.GROUND_Y, 26, 0, 3.1416); ctx.fill(); }
  // wreckage on the grass
  for (const d of world.debris) {
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
    ctx.fillStyle = d.color; ctx.fillRect(-d.w / 2, -4, d.w, 8);
    ctx.restore();
  }
  // drag preview
  if (S.dragStart && S.dragNow) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(S.dragStart.x, S.dragStart.y); ctx.lineTo(S.dragNow.x, S.dragNow.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(S.dragStart.x, S.dragStart.y, 7, 0, 6.283); ctx.fill();
  }
  // constraints (links) with stress colour
  for (const c of engine.constraints) {
    if (c.dead) continue;
    const a = c.a, b = c.b;
    if (c.kind === 'rope') {
      ctx.strokeStyle = '#e8d9a0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 14, b.x, b.y); ctx.stroke();
    } else if (c.kind === 'spring') {
      ctx.strokeStyle = '#37c8ab'; ctx.lineWidth = 4;
      const n = 6; ctx.beginPath(); ctx.moveTo(a.x, a.y);
      for (let i = 1; i < n; i++) {
        const t = i / n, px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        const nx = -(b.y - a.y) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
        const ny = (b.x - a.x) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
        ctx.lineTo(px + nx * (i % 2 ? 8 : -8), py + ny * (i % 2 ? 8 : -8));
      }
      ctx.lineTo(b.x, b.y); ctx.stroke();
    } else {
      const stress = Math.min(1, c.stress / (c.breakStrain * 0.8));
      const col = stress > 0.66 ? '#ff2e2e' : stress > 0.33 ? '#ff9a1e' : (c.kind === 'beam' && c.part && c.part.type === 'steel' ? '#8fa3b8' : '#b5772f');
      ctx.strokeStyle = col; ctx.lineWidth = c.part && c.part.type === 'steel' ? 9 : 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      if (c.part && c.part.type === 'wood') {
        ctx.strokeStyle = '#7d4f1a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }
  // parts
  for (const part of parts) {
    for (const p of part.particles) {
      if (p.dead) continue;
      if (p.kind === 'balloon') {
        if (p.popped) continue;
        ctx.fillStyle = '#ff5a3c';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 34, 40, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        ctx.beginPath(); ctx.ellipse(p.x - 12, p.y - 16, 8, 14, -0.4, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#c22e16'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 34, 40, 0, 0, 6.283); ctx.stroke();
      } else if (p.kind === 'prop') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.fillStyle = '#ffc81e';
        ctx.save(); ctx.rotate(p.spin);
        ctx.fillRect(-30, -4, 60, 8);
        ctx.fillStyle = 'rgba(255,200,30,.35)'; ctx.fillRect(-34, -9, 68, 18);
        ctx.restore();
        ctx.fillStyle = '#5a6b7d'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#d7dee8'; ctx.fillRect(8, -6, 16, 12);
        ctx.restore();
      } else if (p.kind === 'rocket') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle + Math.PI / 2);
        ctx.fillStyle = '#d7dee8'; roundRect(ctx, -10, -20, 20, 40, 8); ctx.fill();
        ctx.strokeStyle = '#7c8896'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(0, -32); ctx.lineTo(10, -20); ctx.closePath(); ctx.fill();
        if (p.thrust > 0 && engine.running) {
          ctx.fillStyle = '#ff7a1a';
          ctx.beginPath(); ctx.moveTo(-8, 20); ctx.lineTo(0, 20 + 26 + Math.random() * 18); ctx.lineTo(8, 20); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffd94a';
          ctx.beginPath(); ctx.moveTo(-5, 20); ctx.lineTo(0, 20 + 16 + Math.random() * 10); ctx.lineTo(5, 20); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (p.kind === 'cannon') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.fillStyle = '#2b2f36'; ctx.fillRect(0, -8, 44, 16);
        ctx.fillStyle = '#101216'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(42, 0, 9, 0, 6.283); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'wheel') {
        ctx.fillStyle = '#22262c'; ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#ffc81e'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#ffc81e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x - 13, p.y); ctx.lineTo(p.x + 13, p.y); ctx.stroke();
      } else if (p.kind === 'ball') {
        ctx.fillStyle = '#3a3f46'; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, 3, 0, 6.283); ctx.fill();
      }
    }
    if (part.type === 'crate') {
      const ps = part.particles;
      ctx.fillStyle = '#a06a2c';
      ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y); ctx.lineTo(ps[1].x, ps[1].y); ctx.lineTo(ps[2].x, ps[2].y); ctx.lineTo(ps[3].x, ps[3].y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6b4313'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y); ctx.lineTo(ps[2].x, ps[2].y); ctx.moveTo(ps[1].x, ps[1].y); ctx.lineTo(ps[3].x, ps[3].y); ctx.stroke();
    }
  }
  // fx: smoke / dust / sparks / debris
  for (const f of world.fx) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    if (f.kind === 'smoke') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, 6.283); ctx.fill(); }
    else if (f.kind === 'dust') { ctx.fillStyle = '#c9b18a'; ctx.beginPath(); ctx.arc(f.x, f.y, f.size * 0.7, 0, 6.283); ctx.fill(); }
    else if (f.kind === 'spark') { ctx.fillStyle = '#ffd94a'; ctx.fillRect(f.x - 2, f.y - 2, 5, 5); }
    else if (f.kind === 'debris') { ctx.fillStyle = '#8a5a22'; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.life * 5); ctx.fillRect(-f.size / 2, -2, f.size, 4); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // ---- HUD (screen space) ----
  ctx.fillStyle = 'rgba(8,32,56,.82)'; roundRect(ctx, 10, 8, 560, 52, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = 'bold 26px Verdana';
  ctx.fillText('SKYHOOK', 24, 42);
  ctx.font = 'bold 17px Verdana'; ctx.fillStyle = '#ffd94a';
  ctx.fillText(run.def.name + (engine.running ? '  •  FLYING' : '  •  BUILD'), 190, 41);
  ctx.fillStyle = 'rgba(8,32,56,.82)'; roundRect(ctx, W - 430, 8, 420, 52, 12); ctx.fill();
  const c = world.machineCenter(parts);
  const alt = c ? world.altitudeMeters(c.y) : 0;
  const spd = c ? Math.round(Math.hypot(c.x - (S._lx || c.x), c.y - (S._ly || c.y)) * 60) : 0;
  S._lx = c ? c.x : 0; S._ly = c ? c.y : 0;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px Verdana'; ctx.textAlign = 'right';
  ctx.fillText('ALT ' + alt + ' m   SPD ' + spd + '   SCORE ' + run.score, W - 24, 42);
  // wind indicator
  const windPct = Math.round(engine.wind * 1000);
  ctx.fillStyle = 'rgba(8,32,56,.82)'; roundRect(ctx, 10, 68, 250, 40, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Verdana'; ctx.textAlign = 'left';
  ctx.fillText((engine.wind >= 0 ? 'WIND → ' : 'WIND ← ') + Math.abs(windPct), 22, 95);
  // challenge goal line
  ctx.fillStyle = 'rgba(8,32,56,.82)'; roundRect(ctx, W / 2 - 330, 68, 660, 40, 10); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 18px Verdana'; ctx.textAlign = 'center';
  let goalLine = run.def.goal;
  if (run.id === 'aloft') goalLine += '  —  ' + Math.floor(run.elapsed) + ' / 20 s';
  if (run.id === 'rings') goalLine += '  —  ' + run.ringsHit + ' / 3 rings';
  if (run.id === 'lifter') goalLine += '  —  hold ' + Math.max(0, 5 - Math.floor(run.hold)) + ' s';
  if (run.won) goalLine = '★ ' + run.message + '  +' + run.score + ' pts ★';
  ctx.fillText(goalLine, W / 2, 95);
  // part count + play state, bottom-left above toolbar
  ctx.fillStyle = 'rgba(8,32,56,.82)'; roundRect(ctx, 10, H - CFG.TOOLBAR_H - 44, 330, 34, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('PARTS ' + parts.length + '   [SPACE] ' + (engine.running ? 'PAUSE' : 'FLY!'), 22, H - CFG.TOOLBAR_H - 20);
  // ---- toolbar ----
  ctx.fillStyle = 'rgba(8,32,56,.92)'; ctx.fillRect(0, H - CFG.TOOLBAR_H, W, CFG.TOOLBAR_H);
  ctx.fillStyle = '#ffd94a'; ctx.fillRect(0, H - CFG.TOOLBAR_H, W, 4);
  for (let i = 0; i < toolbar.slots.length; i++) {
    const def = toolbar.slots[i], r = toolbar.slotRect(i);
    const sel = toolbar.selected === def.id;
    ctx.fillStyle = sel ? '#ffd94a' : 'rgba(255,255,255,.12)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke(); }
    drawToolbarIcon(ctx, def.id, r.x + r.w / 2, r.y + 26, 15, S.time * 0.9);
    ctx.fillStyle = sel ? '#123' : '#fff';
    ctx.font = 'bold 17px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(def.label, r.x + r.w / 2, r.y + r.h - 12);
    ctx.fillStyle = sel ? '#123' : '#9fc6e8'; ctx.font = 'bold 12px Verdana';
    ctx.fillText(def.key.toUpperCase(), r.x + r.w - 12, r.y + 16);
  }
  // title banner (before first flight)
  if (S.showTitle) {
    ctx.fillStyle = 'rgba(8,32,56,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 72px Verdana';
    ctx.fillText('SKYHOOK', W / 2, 240);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Verdana';
    ctx.fillText('Build flying machines & crash them in the sky', W / 2, 292);
    ctx.font = 'bold 22px Verdana'; ctx.fillStyle = '#cfeefb';
    ctx.fillText('Pick a part below • drag beams between points • SPACE to fly', W / 2, 340);
    ctx.fillText('1-3 challenges: STAY ALOFT • RING RUN • HEAVY LIFTER  (keys 1/2/3 switch)', W / 2, 376);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 24px Verdana';
    ctx.fillText('Click anywhere to start building', W / 2, 440);
  }
  // help overlay
  if (S.showHelp) {
    ctx.fillStyle = 'rgba(8,32,56,.9)'; roundRect(ctx, W / 2 - 360, 130, 720, 400, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 28px Verdana';
    ctx.fillText('HOW TO PLAY', W / 2, 175);
    ctx.font = 'bold 19px Verdana'; ctx.textAlign = 'left';
    const lines = [
      'Drag WOOD / STEEL / ROPE / SPRING between two points.',
      'Click to drop BALLOON, PROP, ROCKET, CANNON, WHEEL, CRATE.',
      'Beams weld together where their ends meet.',
      'Red links are overloaded — they are about to SNAP.',
      'SPACE fly / pause   G gravity flip   W gust   F fire cannon',
      'B build   C clear   R reset   1-9 tools   M mute   H help',
      'Scroll to zoom. Drag empty sky to pan the camera.',
    ];
    lines.forEach((l, i) => ctx.fillText('•  ' + l, W / 2 - 330, 215 + i * 38));
  }
  // win banner
  if (run.won) {
    ctx.fillStyle = 'rgba(20,90,20,.88)'; roundRect(ctx, W / 2 - 300, 150, 600, 90, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 34px Verdana';
    ctx.fillText('★ CHALLENGE COMPLETE ★', W / 2, 192);
    ctx.font = 'bold 22px Verdana'; ctx.fillStyle = '#ffd94a';
    ctx.fillText(run.message + '   SCORE ' + run.score, W / 2, 224);
  }
}
export { roundRect };
