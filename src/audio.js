// Procedural WebAudio naval sound engine (zero external audio files).

export class SoundEngine {
  constructor(muted = false) {
    this.muted = !!muted;
    this.ctx = null;
    this.noiseBuf = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._buildNoise();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
  }

  _buildNoise() {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 1.2, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  _ready() {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return false;
    return true;
  }

  cannon(volume = 0.22, pitch = 1.0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    // Low punch oscillator
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(135 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);

    // Filtered blast noise
    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(950 * pitch, now);
      flt.frequency.exponentialRampToValueAtTime(180, now + 0.25);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(volume * 0.7, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(flt).connect(ng).connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.29);
    }
  }

  torpedo() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.35);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  splash() {
    if (!this._ready() || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(1400, now);
    flt.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(flt).connect(g).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.3);
  }

  explosion(big = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const dur = big ? 0.72 : 0.4;
    const vol = big ? 0.3 : 0.2;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(big ? 90 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(big ? 700 : 1100, now);
      flt.frequency.exponentialRampToValueAtTime(100, now + dur);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.9, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt).connect(ng).connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }
  }

  loot() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [587.3, 880, 1174.6].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0.11, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.2);
    });
  }

  shield() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  bossHorn() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [98, 146.8].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.value = 420;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.92, now + 0.85);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(flt).connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.92);
    });
  }

  victory() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      g.gain.setValueAtTime(0.15, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.42);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.45);
    });
  }

  // Deep whale-horn blast layered with a sub boom, used for boss arrivals and summons.
  bossArrival() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [55, 82.4, 110].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(300, now);
      flt.frequency.linearRampToValueAtTime(900, now + 0.6);
      osc.type = i === 0 ? "sine" : "sawtooth";
      osc.frequency.setValueAtTime(freq * 0.94, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.5);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(i === 0 ? 0.32 : 0.1, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
      osc.connect(flt).connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 2.2);
    });
    this._boom(now + 0.05, 0.5, 1.4);
  }

  _boom(at, volume = 0.4, dur = 1.0) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(900, at);
    flt.frequency.exponentialRampToValueAtTime(60, at + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(flt).connect(g).connect(this.ctx.destination);
    src.start(at);
    src.stop(at + dur + 0.05);
  }

  // Rising alarm chord for phase transitions; higher and harsher in later phases.
  phaseShift(phase = 2) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._boom(now, 0.55, 1.6);
    const root = phase >= 3 ? 73.4 : 87.3;
    [1, 1.2, 1.5, 2].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.value = 1400;
      osc.frequency.setValueAtTime(root * mult, now + i * 0.09);
      osc.frequency.linearRampToValueAtTime(root * mult * (phase >= 3 ? 0.9 : 1.06), now + 1.6);
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.09, now + i * 0.09 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(flt).connect(g).connect(this.ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + 1.9);
    });
    for (let k = 0; k < 3; k++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(phase >= 3 ? 620 : 520, now + 0.3 + k * 0.28);
      g.gain.setValueAtTime(0.035, now + 0.3 + k * 0.28);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5 + k * 0.28);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + 0.3 + k * 0.28);
      osc.stop(now + 0.52 + k * 0.28);
    }
  }

  // Warning klaxon before a broadside lands.
  broadsideWarn() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(880, now + k * 0.22);
      osc.frequency.linearRampToValueAtTime(660, now + k * 0.22 + 0.18);
      g.gain.setValueAtTime(0.07, now + k * 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + k * 0.22 + 0.2);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + k * 0.22);
      osc.stop(now + k * 0.22 + 0.22);
    }
  }

  // Compressed-air launch hiss plus sonar pings for homing torpedo salvos.
  torpedoLaunch() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.setValueAtTime(1800, now);
      flt.frequency.exponentialRampToValueAtTime(400, now + 0.5);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      src.connect(flt).connect(g).connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.6);
    }
    [0, 0.45].forEach((off) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1320, now + off);
      g.gain.setValueAtTime(0.06, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.4);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.42);
    });
  }
}
