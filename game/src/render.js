// WRECKYARD render: warm yard scenery, chunky readable parts, stress heat,
// dust, HUD + toolbar, title / challenge / help screens. All vector art.
import { WORLD, PART_TYPES, TOOL_ORDER, CHALLENGES } from './config.js';

export function toolbarLayout(cw, ch) {
  const bw = 84, bh = 58, gap = 6, y = ch - bh - 10;
  const total = 8 * bw + 7 * gap + 24 + 5 * 76 + 4 * gap;
  let x = (cw - total) / 2;
  const btns = [];
  TOOL_ORDER.forEach((kind, i) => {
    btns.push({ id: kind, label: PART_TYPES[kind].name, key: String(i + 1), x, y, w: bw, h: bh, kind: 'part' });
    x += bw + gap;
  });
  x += 24;
  const acts = [
    { id: 'play', label: 'PLAY', key: 'Space' },
    { id: 'grav', label: 'GRAV', key: 'G' },
    { id: 'wind', label: 'WIND', key: 'W' },
    { id: 'erase', label: 'ERASE', key: 'E' },
    { id: 'clear', label: 'CLEAR', key: 'C' },
  ];
  for (const a of acts) {
    btns.push({ ...a, x, y, w: 76, h: bh, kind: 'act' });
    x += 76 + gap;
  }
  return btns;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function partStress(G, part) {
  let s = 0;
  for (const c of G.engine.constraints) {
    if (c.a.partId === part.id || c.b.partId === part.id) s = Math.max(s, c.stress / Math.max(0.05, c.break));
  }
  return Math.min(1, s);
}

function heatColor(base, stress) {
  if (stress < 0.45) return base;
  const t = (stress - 0.45) / 0.55;
  return `rgb(${Math.round(176 + (227 - 176) * t)},${Math.round(122 - 60 * t)},${Math.round(62 - 20 * t)})`;
}

export function render(G, ctx, cw, ch) {
  ctx.clearRect(0, 0, cw, ch);
  const shake = G.shake || 0;
  const sx = shake ? (Math.random() - 0.5) * shake : 0;
  const sy = shake ? (Math.random() - 0.5) * shake : 0;
  ctx.save();
  ctx.translate(cw / 2 + sx, ch / 2 + sy);
  ctx.scale(G.camera.zoom, G.camera.zoom);
  ctx.translate(-(WORLD.width / 2 + G.camera.x), -(WORLD.height / 2 + G.camera.y));
  drawSky(G, ctx);
  drawGround(G, ctx);
  drawFlagTarget(G, ctx);
  drawParts(G, ctx);
  drawDust(G, ctx);
  drawDragPreview(G, ctx);
  ctx.restore();
  drawHUD(G, ctx, cw, ch);
  if (G.screen === 'title') drawTitle(G, ctx, cw, ch);
  if (G.showHelp) drawHelp(G, ctx, cw, ch);
}

function drawSky(G, ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.groundY);
  grad.addColorStop(0, '#ffd98a');
  grad.addColorStop(0.55, '#ffb36b');
  grad.addColorStop(1, '#f08a5c');
  ctx.fillStyle = grad;
  ctx.fillRect(-80, -80, WORLD.width + 160, WORLD.groundY + 80);
  // Sun
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(1380, 110, 46, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.arc(1380, 110, 34, 0, 7); ctx.fill();
  // Clouds
  ctx.fillStyle = 'rgba(255,250,235,0.9)';
  for (const c of G.scenery.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 62 * c.s, 20 * c.s, 0, 0, 7);
    ctx.ellipse(c.x + 40 * c.s, c.y + 6, 44 * c.s, 16 * c.s, 0, 0, 7);
    ctx.fill();
  }
  // Crane in the background
  const cx = G.scenery.craneX;
  ctx.strokeStyle = '#8a6f4d'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, WORLD.groundY); ctx.lineTo(cx, 150); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(cx - 170, 190); ctx.lineTo(cx + 230, 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 150); ctx.lineTo(cx + 180, 210); ctx.stroke();
  ctx.strokeStyle = '#5d4a33'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx + 180, 210); ctx.lineTo(cx + 180, 300); ctx.stroke();
  ctx.fillStyle = '#5d4a33';
  ctx.fillRect(cx + 168, 300, 24, 18);
  // Background crates + tires
  for (const c of G.scenery.crates) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = '#b98a4e'; ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s);
    ctx.strokeStyle = '#7d5426'; ctx.lineWidth = 3; ctx.strokeRect(-c.s / 2, -c.s / 2, c.s, c.s);
    ctx.beginPath(); ctx.moveTo(-c.s / 2, -c.s / 2); ctx.lineTo(c.s / 2, c.s / 2); ctx.stroke();
    ctx.restore();
  }
  for (const t of G.scenery.tires) {
    ctx.fillStyle = '#26282e'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#3d4048'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 0.55, 0, 7); ctx.fill();
  }
}

function drawGround(G, ctx) {
  const gy = WORLD.groundY;
  if (G.challenge === 'bridge') {
    const [g0, g1] = G.gap;
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-80, gy, g0 + 80, 90);
    ctx.fillRect(g1, gy, WORLD.width - g1 + 80, 90);
    // Pit walls + dark depths, down to the pit floor at y=690
    ctx.fillStyle = '#2a1a0e';
    ctx.fillRect(g0, gy, g1 - g0, 60);
    ctx.fillStyle = '#4a2f18';
    ctx.fillRect(g0, gy, 10, 60); ctx.fillRect(g1 - 10, gy, 10, 60);
    ctx.fillStyle = '#6b4a28';
    ctx.fillRect(g0, 690, g1 - g0, 8);
  } else {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-80, gy, WORLD.width + 160, 90);
  }
  // Grass lip
  ctx.fillStyle = '#5da24a';
  if (G.challenge === 'bridge') {
    const [g0, g1] = G.gap;
    ctx.fillRect(-80, gy - 6, g0 + 80, 12);
    ctx.fillRect(g1, gy - 6, WORLD.width - g1 + 80, 12);
  } else ctx.fillRect(-80, gy - 6, WORLD.width + 160, 12);
  // Dirt texture dashes
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let x = 0; x < WORLD.width; x += 74) {
    ctx.fillRect(x + ((x * 7) % 40), gy + 26 + ((x * 13) % 34), 26, 6);
  }
}

function drawFlagTarget(G, ctx) {
  if (G.challenge === 'bridge') {
    // Steel anchor brackets at the gap edges.
    for (const ax of [G.gap[0], G.gap[1]]) {
      ctx.fillStyle = '#4d6178';
      ctx.fillRect(ax - 12, WORLD.groundY - 30, 24, 30);
      ctx.fillStyle = '#a9bccd';
      ctx.beginPath(); ctx.arc(ax, WORLD.groundY - 14, 5, 0, 7); ctx.fill();
    }
    const fx = G.flagX, gy = WORLD.groundY;
    ctx.strokeStyle = '#333'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx, gy - 120); ctx.stroke();
    ctx.fillStyle = '#22b573';
    ctx.beginPath(); ctx.moveTo(fx, gy - 120); ctx.lineTo(fx + 62, gy - 102); ctx.lineTo(fx, gy - 84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1d8a57';
    ctx.font = 'bold 20px sans-serif'; ctx.fillText('FINISH', fx - 6, gy - 132);
  }
  if (G.challenge === 'launch' && G.target) {
    const t = G.target;
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#e33f4e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 0.55, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e33f4e';
    ctx.beginPath(); ctx.arc(t.x, t.y, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.font = 'bold 20px sans-serif'; ctx.fillText('TARGET', t.x - 42, t.y - t.r - 12);
  }
}

function drawParts(G, ctx) {
  for (const part of G.parts) {
    const T = PART_TYPES[part.kind];
    const stress = partStress(G, part);
    ctx.save();
    if (part.kind === 'wood' || part.kind === 'steel') {
      // Full beam: first particle to LAST particle (not pts[1] — the
      // destructuring above used to draw only the first 24px segment).
      const a = part.pts[0], b = part.pts[part.pts.length - 1];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const len = Math.hypot(b.x - a.x, b.y - a.y), w = T.w;
      ctx.translate(mx, my); ctx.rotate(ang);
      // soft shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(-len / 2 + 4, -w / 2 + 6, len, w);
      ctx.fillStyle = heatColor(T.color, stress);
      rr(ctx, -len / 2, -w / 2, len, w, 4); ctx.fill();
      ctx.strokeStyle = T.dark; ctx.lineWidth = 2; ctx.stroke();
      // grain / rivets
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-len / 2 + 6, 0); ctx.lineTo(len / 2 - 6, 0); ctx.stroke();
      if (part.kind === 'steel') {
        ctx.fillStyle = T.light;
        for (const rx of [-len / 2 + 10, len / 2 - 10]) { ctx.beginPath(); ctx.arc(rx, 0, 3, 0, 7); ctx.fill(); }
      }
      if (stress > 0.45) { // strain glow
        ctx.strokeStyle = `rgba(255,60,40,${0.4 + stress * 0.5})`; ctx.lineWidth = 3;
        rr(ctx, -len / 2, -w / 2, len, w, 4); ctx.stroke();
      }
    } else if (part.kind === 'wheel') {
      const p = part.pts[0];
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(0, p.r - 2, p.r, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#22242a';
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a3d46';
      ctx.beginPath(); ctx.arc(0, 0, p.r * 0.62, 0, 7); ctx.fill();
      ctx.save(); ctx.rotate(p.spin || 0);
      ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * p.r * 0.55, Math.sin(a) * p.r * 0.55); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#f2c230';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
    } else if (part.kind === 'ball') {
      const p = part.pts[0];
      const grad = ctx.createRadialGradient(p.x - 7, p.y - 8, 3, p.x, p.y, p.r);
      grad.addColorStop(0, '#9aa2ac'); grad.addColorStop(1, '#2e3238');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(p.x - 7, p.y - 8, 6, 0, 7); ctx.fill();
    } else if (part.kind === 'balloon') {
      const p = part.pts[0];
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r + 26, 16, 4, 0, 0, 7); ctx.fill();
      const grad = ctx.createRadialGradient(p.x - 8, p.y - 10, 4, p.x, p.y, p.r + 6);
      grad.addColorStop(0, '#ff8a94'); grad.addColorStop(1, '#a01f2c');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 1.15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a01f2c';
      ctx.beginPath(); ctx.moveTo(p.x - 6, p.y + p.r * 1.1); ctx.lineTo(p.x + 6, p.y + p.r * 1.1); ctx.lineTo(p.x, p.y + p.r * 1.25); ctx.closePath(); ctx.fill();
    } else if (part.kind === 'crate') {
      const [a, b, c, d] = part.pts;
      const mx = (a.x + b.x + c.x + d.x) / 4, my = (a.y + b.y + c.y + d.y) / 4;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const s = part.meta.size;
      ctx.translate(mx, my); ctx.rotate(ang);
      ctx.fillStyle = heatColor(T.color, stress);
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = T.dark; ctx.lineWidth = 3; ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.beginPath(); ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(s / 2, s / 2); ctx.moveTo(s / 2, -s / 2); ctx.lineTo(-s / 2, s / 2); ctx.stroke();
    } else if (part.kind === 'rope') {
      ctx.strokeStyle = T.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      part.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    } else if (part.kind === 'spring') {
      const [a, b] = part.pts;
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
      ctx.strokeStyle = T.color; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      const coils = 6;
      for (let i = 1; i < coils; i++) {
        const t = i / coils;
        const off = (i % 2 === 0 ? 1 : -1) * 10;
        ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
      }
      ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.fillStyle = T.dark;
      ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, 7); ctx.arc(b.x, b.y, 5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}

function drawDust(G, ctx) {
  for (const d of G.dust) {
    ctx.save();
    const life = Math.min(1, Math.max(0, d.life));
    ctx.globalAlpha = life * 0.8;
    ctx.fillStyle = d.color;
    for (let i = 0; i < d.n; i++) {
      const a = (i / d.n) * Math.PI * 2 + d.life * 3;
      const r = (1 - life) * 46 + 4;
      const spread = 0.35 + 0.65 * (((i * 37) % 10) / 10);
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(a) * r * spread, d.y + Math.sin(a) * r * 0.6 * spread - (1 - life) * 20, 5 + life * 5, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawDragPreview(G, ctx) {
  const t = G.tool;
  if (!t.dragStart || !t.dragCur) return;
  const s = t.dragStart, c = t.dragCur;
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = PART_TYPES[t.selected].color;
  ctx.fillStyle = PART_TYPES[t.selected].color;
  ctx.lineWidth = 4;
  if (t.selected === 'wood' || t.selected === 'steel') {
    const ang = Math.atan2(c.y - s.y, c.x - s.x);
    const len = Math.hypot(c.x - s.x, c.y - s.y);
    ctx.translate((s.x + c.x) / 2, (s.y + c.y) / 2); ctx.rotate(ang);
    ctx.fillRect(-len / 2, -7, len, 14);
  } else {
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawHUD(G, ctx, cw, ch) {
  // Top-left: title + mode. Top-right: score / stars / parts.
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  rr(ctx, 12, 10, 250, 46, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('WRECKYARD', 24, 30);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(CHALLENGES[G.challenge]?.name || 'Free Play', 24, 50);
  const stars = [0, 1, 2, 3].map((n) => (G.stars[G.challenge] || 0) >= n + 1 ? '★' : '☆').slice(0, 3).join(' ');
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  rr(ctx, cw - 262, 10, 250, 46, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`Score ${G.score}`, cw - 250, 30);
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#ffd94a';
  ctx.fillText(`${stars}   Parts ${G.parts.length}`, cw - 250, 50);
  // Status line: gravity / wind / sim state (one line, top centre)
  const grav = { normal: 'Gravity: Normal', low: 'Gravity: Low', flip: 'Gravity: FLIPPED' }[G.gravityMode];
  const wind = G.wind === 0 ? 'Wind: calm' : G.wind === 1 ? 'Wind: →' : 'Wind: ←';
  const sim = G.simRunning ? '● SIM RUNNING' : '❚❚ PAUSED — Space to run';
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  const sw = 430;
  rr(ctx, (cw - sw) / 2, 10, sw, 30, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${sim}   ·   ${grav}   ·   ${wind}`, cw / 2, 30);
  ctx.textAlign = 'left';
  // Message banner (single line under the top bar)
  if (G.message) {
    ctx.font = 'bold 16px sans-serif';
    const mw = ctx.measureText(G.message).width + 28;
    ctx.fillStyle = 'rgba(20,16,10,0.65)';
    rr(ctx, (cw - mw) / 2, 48, mw, 30, 10); ctx.fill();
    ctx.fillStyle = '#ffe98a'; ctx.textAlign = 'center';
    ctx.fillText(G.message, cw / 2, 68);
    ctx.textAlign = 'left';
  }
  // Tower challenge timer
  if (G.challenge === 'tower' && G.challengeState && !G.challengeState.won) {
    const left = Math.max(0, 60 - G.challengeState.t);
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    rr(ctx, cw - 262, 62, 250, 34, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Time ${left.toFixed(0)}s   Height ${Math.round(G.bestHeight || 0)}px`, cw - 250, 84);
  }
  // Toolbar
  const btns = toolbarLayout(cw, ch);
  for (const b of btns) {
    const active = b.kind === 'part' && G.tool.selected === b.id && G.tool.mode === 'build';
    const on = b.id === 'play' ? G.simRunning : b.id === 'grav' ? G.gravityMode !== 'normal' : b.id === 'wind' ? G.wind !== 0 : b.id === 'erase' ? G.tool.mode === 'erase' : false;
    ctx.fillStyle = active || on ? '#ffd94a' : 'rgba(20,16,10,0.72)';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = active || on ? '#fff' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = active || on ? 3 : 1; ctx.stroke();
    if (b.kind === 'part') {
      ctx.fillStyle = PART_TYPES[b.id].color;
      rr(ctx, b.x + 8, b.y + 8, b.w - 16, 16, 4); ctx.fill();
    }
    ctx.fillStyle = active || on ? '#20180c' : '#fff';
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h - 10);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = active || on ? '#5d4a22' : 'rgba(255,255,255,0.6)';
    ctx.fillText(`[${b.key}]`, b.x + b.w / 2, b.y + 14);
    ctx.textAlign = 'left';
  }
  // Help hint, bottom-left corner
  ctx.fillStyle = 'rgba(20,16,10,0.5)';
  ctx.font = '12px sans-serif';
  ctx.fillText('Drag to place beams & ropes · Click to spawn · Right-click erase · H help', 14, ch - 76);
  ctx.restore();
}

function drawTitle(G, ctx, cw, ch) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,14,6,0.55)';
  ctx.fillRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('WRECKYARD', cw / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Build, Break & Bounce', cw / 2, 238);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('A physics sandbox: build towers, bridges and cars — then watch them collapse.', cw / 2, 276);
  // Challenge buttons
  const opts = [
    { id: 'free', label: 'FREE PLAY', sub: 'No limits' },
    { id: 'bridge', label: 'BRIDGE THE GAP', sub: 'Ball to the flag' },
    { id: 'tower', label: 'SKY TOWER', sub: 'Tallest in 60s' },
    { id: 'launch', label: 'LAUNCH LAB', sub: 'Hit the target' },
  ];
  const bw = 250, bh = 64, gap = 16;
  const total = opts.length * bw + (opts.length - 1) * gap;
  let x = (cw - total) / 2;
  G.titleBtns = [];
  for (const o of opts) {
    const y = 330;
    ctx.fillStyle = '#ffd94a';
    rr(ctx, x, y, bw, bh, 12); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#20180c';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(o.label, x + bw / 2, y + 28);
    ctx.font = '14px sans-serif';
    ctx.fillText(o.sub, x + bw / 2, y + 50);
    G.titleBtns.push({ id: o.id, x, y, w: bw, h: bh });
    x += bw + gap;
  }
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.fillText('Drag to place beams & ropes · Click to spawn wheels, balloons, balls · Space = run the sim', cw / 2, 440);
  ctx.fillText('1–8 pick a part · G gravity · W wind · E erase · C clear · H help · M mute', cw / 2, 466);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Click a challenge above to start — or press Space for Free Play', cw / 2, 510);
  ctx.restore();
}

function drawHelp(G, ctx, cw, ch) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,8,4,0.82)';
  rr(ctx, cw / 2 - 300, 90, 600, 420, 14); ctx.fill();
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HOW TO PLAY', cw / 2, 132);
  ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif'; ctx.textAlign = 'left';
  const lines = [
    'Mouse drag — place wood / steel beams, ropes, springs',
    'Mouse click — spawn wheels, balloons, iron balls, crates',
    'Drag a part while sim runs — grab and throw it',
    'Right-click / E — erase a part      Scroll — zoom',
    'Space — run / pause the simulation',
    'G — gravity normal / low / flipped      W — wind',
    '1–8 — pick a part      B — build      C — clear all',
    'R — reset challenge      H — close help      M — mute',
    '',
    'Beams glow red when overloaded — they snap!',
    'Motor wheels spin on their own. Balloons lift.',
    'Finish a challenge to earn stars and 500 pts each.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, cw / 2 - 272, 168 + i * 26));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('Press H to close', cw / 2, 490);
  ctx.restore();
}
