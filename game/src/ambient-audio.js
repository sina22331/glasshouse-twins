// ambient-audio.js — a glasshouse you can hear: slow pad chords, distant birdsong,
// water drops, and soft wooden chimes for finds. All synthesised with WebAudio;
// nothing is loaded, and the first click wakes the garden up.

export class GlasshouseAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.padTimer = null;
    this.chordStep = 0;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startPadLoop();
    this.scheduleBirdsong();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, this.ctx.currentTime + 0.25);
  }

  // A slow I–vi–IV–V drift in C, voiced as warm triangles through a lowpass.
  startPadLoop() {
    const chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]];
    const playChord = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      filter.connect(this.master);
      for (const freq of chords[this.chordStep % chords.length]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle'; osc.frequency.value = freq;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 2.4);
        gain.gain.linearRampToValueAtTime(0, t + 7.5);
        osc.connect(gain); gain.connect(filter);
        osc.start(t); osc.stop(t + 7.6);
      }
      this.chordStep += 1;
      this.padTimer = setTimeout(playChord, 6400);
    };
    playChord();
  }

  scheduleBirdsong() {
    const chirp = () => {
      if (this.ctx && !this.muted) {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const base = 2400 + Math.random() * 1400;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.2);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.018, t + 0.04);
        gain.gain.linearRampToValueAtTime(0, t + 0.24);
        osc.connect(gain); gain.connect(this.master);
        osc.start(t); osc.stop(t + 0.26);
      }
      setTimeout(chirp, 3800 + Math.random() * 7000);
    };
    setTimeout(chirp, 1800);
  }

  tone(freq, dur, gainPeak, type = 'sine', delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  findChime(streak) {
    const scale = [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5];
    const note = scale[Math.min(streak, scale.length - 1)];
    this.tone(note, 0.55, 0.16, 'sine');
    this.tone(note * 2, 0.3, 0.05, 'sine', 0.02);
    this.tone(1568, 0.4, 0.04, 'triangle', 0.06);
  }

  wrongThud() { this.tone(164.8, 0.28, 0.07, 'triangle'); this.tone(110, 0.34, 0.05, 'sine', 0.03); }
  hintBell() { this.tone(1318.5, 0.8, 0.09, 'sine'); this.tone(1975.5, 0.6, 0.04, 'sine', 0.08); }
  blinkTick() { this.tone(987.8, 0.09, 0.035, 'square'); }
  loupeSweep() { this.tone(739.99, 0.22, 0.05, 'sine'); this.tone(1108.7, 0.3, 0.04, 'sine', 0.09); }
  sceneClearFanfare() {
    [523.3, 659.3, 784.0, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.9, 0.12, 'triangle', i * 0.13));
  }
}
