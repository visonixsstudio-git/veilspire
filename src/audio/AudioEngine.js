// Fully procedural WebAudio: ambient wind bed, day birdsong and the rush
// of air in flight. No external assets. Context resumes on first gesture.

export class AudioEngine {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(this.ctx.destination);

    const resume = () => {
      if (this.ctx.state === 'suspended') this.ctx.resume();
    };
    window.addEventListener('pointerdown', resume);
    window.addEventListener('keydown', resume);

    this._buildWind();
    this._birdTimer = 2;
  }

  _noiseBuffer(seconds = 2) {
    const len = this.ctx.sampleRate * seconds;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _buildWind() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(4);
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;
    src.connect(lp);
    lp.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
    // Slow LFO on filter for gusts
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();
  }

  // Rush of air while flying: a second, brighter noise bed on top of the
  // ambient wind, opened up by speed. Built lazily — most sessions never fly.
  _buildRush() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(4);
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.5;
    this.rushFilter = bp;
    this.rushGain = this.ctx.createGain();
    this.rushGain.gain.value = 0;
    src.connect(bp);
    bp.connect(this.rushGain);
    this.rushGain.connect(this.master);
    src.start();
  }

  // speed01 0..1; silent and free when not flying
  setFlightRush(speed01) {
    if (!speed01 && !this.rushGain) return;
    if (!this.rushGain) this._buildRush();
    const t = this.ctx.currentTime;
    // Ramp rather than jump, or toggling flight clicks
    this.rushGain.gain.setTargetAtTime(0.16 * speed01 * speed01, t, 0.12);
    this.rushFilter.frequency.setTargetAtTime(700 + speed01 * 1500, t, 0.18);
  }

  // dayness 0..1 controls bird likelihood; wind strength varies with weather later
  update(dt, dayness = 1) {
    this._birdTimer -= dt;
    if (this._birdTimer <= 0) {
      this._birdTimer = 3 + Math.random() * 9;
      if (this.ctx.state === 'running' && Math.random() < dayness * 0.85) this._chirp();
    }
  }

  _env(gainNode, t0, attack, peak, decay) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(peak, t0 + attack);
    g.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  }

  _chirp() {
    const t = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 4);
    const base = 2200 + Math.random() * 1800;
    for (let i = 0; i < notes; i++) {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      const g = this.ctx.createGain();
      o.connect(g);
      g.connect(this.master);
      const nt = t + i * (0.09 + Math.random() * 0.06);
      const f = base * (1 + (Math.random() - 0.3) * 0.25);
      o.frequency.setValueAtTime(f, nt);
      o.frequency.exponentialRampToValueAtTime(f * (1.1 + Math.random() * 0.3), nt + 0.06);
      this._env(g, nt, 0.012, 0.05 + Math.random() * 0.04, 0.09);
      o.start(nt);
      o.stop(nt + 0.2);
    }
  }
}
