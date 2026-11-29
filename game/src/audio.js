// SKYHOOK sound: every effect and the music loop are synthesised WebAudio.
// No audio files. One job: make noise that matches what the eye sees.
export class AudioSys {
  constructor() { this.ctx = null; this.muted = false; this.musicTimer = null; this.step = 0; }
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return !!this.ctx;
  }
  setMuted(m) { this.muted = m; if (m) this.stopMusic(); else this.startMusic(); }
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, vol, low) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low || 900;
    const g = this.ctx.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start(t);
  }
  click() { this.tone(660, 0.06, 'square', 0.08); }
  snap() { this.noise(0.18, 0.3, 2400); this.tone(180, 0.12, 'sawtooth', 0.12, 60); }
  pop() { this.noise(0.12, 0.35, 3000); this.tone(520, 0.15, 'sine', 0.2, 90); }
  thud(mag) { this.noise(0.15, Math.min(0.4, 0.1 + mag * 0.03), 500); this.tone(90, 0.2, 'sine', 0.2, 45); }
  boom() { this.noise(0.5, 0.4, 700); this.tone(70, 0.5, 'sine', 0.3, 30); }
  shoot() { this.noise(0.1, 0.25, 1800); this.tone(300, 0.1, 'square', 0.1, 120); }
  ring() { this.tone(880, 0.25, 'sine', 0.18); this.tone(1320, 0.35, 'sine', 0.12); }
  fanfare() {
    if (!this.ctx || this.muted) return;
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.2), i * 130));
  }
  startMusic() {
    if (!this.ctx || this.muted || this.musicTimer) return;
    const scale = [262, 294, 330, 392, 440, 392, 330, 294];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      this.tone(scale[this.step % scale.length], 0.5, 'triangle', 0.045);
      this.step++;
    }, 420);
  }
  stopMusic() { if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; } }
}
