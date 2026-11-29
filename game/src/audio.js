// WRECKYARD audio: everything synthesized with WebAudio — no audio files.
// A soft bass loop + blips, thuds, cracks, pops and a win fanfare.
export function createAudio() {
  const A = { ctx: null, muted: false, musicOn: false, nextNote: 0, step: 0 };
  A.ensure = function () {
    if (!A.ctx) {
      try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    }
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
  };
  A.tone = function (freq, dur, type, vol, slideTo) {
    if (!A.ctx || A.muted) return;
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(A.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  };
  A.noise = function (dur, vol, low) {
    if (!A.ctx || A.muted) return;
    const t = A.ctx.currentTime;
    const len = Math.floor(A.ctx.sampleRate * dur);
    const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = A.ctx.createBufferSource(); src.buffer = buf;
    const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low || 1200;
    const g = A.ctx.createGain(); g.gain.value = vol || 0.15;
    src.connect(f).connect(g).connect(A.ctx.destination);
    src.start(t);
  };
  A.sfx = function (name) {
    if (!A.ctx || A.muted) return;
    if (name === 'place') A.tone(520, 0.07, 'triangle', 0.10, 340);
    else if (name === 'click') A.tone(700, 0.05, 'square', 0.06);
    else if (name === 'erase') A.noise(0.12, 0.12, 900);
    else if (name === 'crack') { A.noise(0.18, 0.22, 2400); A.tone(140, 0.16, 'sawtooth', 0.10, 60); }
    else if (name === 'thud') { A.tone(90, 0.12, 'sine', 0.16, 45); A.noise(0.06, 0.08, 500); }
    else if (name === 'pop') A.tone(600, 0.14, 'sine', 0.14, 1200);
    else if (name === 'fanfare') {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => A.tone(f, 0.35, 'triangle', 0.14), i * 110));
    }
  };
  // Tiny bass loop: called from the main loop, schedules one note per beat.
  A.musicTick = function () {
    if (!A.ctx || A.muted || !A.musicOn) return;
    const now = A.ctx.currentTime;
    if (now < A.nextNote) return;
    const bass = [110, 110, 130.8, 98][A.step % 4];
    A.tone(bass, 0.42, 'triangle', 0.05);
    if (A.step % 2 === 0) A.tone(bass * 2, 0.1, 'sine', 0.03);
    A.step++;
    A.nextNote = now + 0.42;
  };
  return A;
}
