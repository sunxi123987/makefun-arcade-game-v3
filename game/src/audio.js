// EMBERFALL — sound. One job: every beep, boom and bar of music, all synthesized.
// No audio files: WebAudio oscillators and filtered noise, built at runtime.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
    this.musicOn = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, cutoff) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  shoot() { this.tone(740, 0.07, 'triangle', 0.05, 420); }
  ember() { this.tone(1180, 0.09, 'sine', 0.08, 1760); }
  frostEmber() { this.tone(880, 0.12, 'sine', 0.09, 1760); this.tone(1320, 0.1, 'sine', 0.05, 1980); }
  kill() { this.noise(0.16, 0.16, 1400); this.tone(220, 0.12, 'square', 0.05, 55); }
  pointBlank() { this.tone(520, 0.1, 'square', 0.07, 1040); }
  hurt() { this.noise(0.25, 0.22, 700); this.tone(160, 0.3, 'sawtooth', 0.1, 60); }
  dash() { this.noise(0.12, 0.1, 2400); }
  pickup() { this.tone(660, 0.08, 'sine', 0.09); setTimeout(() => this.tone(990, 0.12, 'sine', 0.09), 70); }
  waveHorn() { this.tone(196, 0.35, 'triangle', 0.12, 392); setTimeout(() => this.tone(294, 0.3, 'triangle', 0.1), 120); }
  waveClear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.09), i * 90)); }
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.1), i * 160)); }

  // A slow lantern-lullaby: low drone plus a wandering pentatonic pluck.
  startMusic() { this.musicOn = true; }
  stopMusic() { this.musicOn = false; }
  musicTick(dt) {
    if (!this.musicOn || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.42;
    const scale = [220, 261.6, 293.7, 329.6, 392, 440];
    this.musicStep++;
    if (this.musicStep % 8 === 0) this.tone(110, 0.9, 'sine', 0.045);
    if (this.musicStep % 2 === 0) {
      const f = scale[(this.musicStep * 7 + 3) % scale.length];
      this.tone(f, 0.5, 'sine', 0.028);
    }
  }
}
