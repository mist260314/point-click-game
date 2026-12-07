// audio.js — every sound synthesized with Web Audio; no audio files.
// Rain hiss, fire crackle, sea wash, clicks, pickup chimes, the unlock
// clunk, the lamp whoosh, a success chord and a gentle music-box loop.
// Audio starts on the first user gesture (browser policy) and M mutes.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambience = null;
    this.scene = '';
    this.musicTimer = 0;
    this.noteIndex = 0;
  }

  /** Create the context on first gesture; safe to call repeatedly. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  /** Looping filtered noise buffer: rain, fire and sea share the trick. */
  noiseSource() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04; // brown-ish rumble under the hiss
      data[i] = (white * 0.55 + last * 2.4) * 0.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  /** Crossfade ambience when the scene changes: fire, rain/sea, dawn. */
  setScene(scene) {
    if (!this.ctx || scene === this.scene) return;
    this.scene = scene;
    if (this.ambience) {
      const old = this.ambience;
      old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
      setTimeout(() => { try { old.src.stop(); } catch { /* already stopped */ } }, 1600);
    }
    const ctx = this.ctx;
    const src = this.noiseSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    if (scene === 'cottage') {
      filter.type = 'lowpass'; filter.frequency.value = 520; // muffled fire + rain on roof
      gain.gain.setTargetAtTime(0.16, ctx.currentTime, 0.8);
    } else if (scene === 'cliff') {
      filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 0.45;
      gain.gain.setTargetAtTime(0.20, ctx.currentTime, 0.8);
      // Slow sea swell on the filter.
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 320;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
    } else if (scene === 'lens') {
      filter.type = 'bandpass'; filter.frequency.value = 640; filter.Q.value = 0.7;
      gain.gain.setTargetAtTime(0.12, ctx.currentTime, 0.8);
    } else {
      filter.type = 'lowpass'; filter.frequency.value = 760; // calm dawn harbour
      gain.gain.setTargetAtTime(0.08, ctx.currentTime, 0.8);
    }
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start();
    this.ambience = { src, gain };
    if (scene === 'cottage') this.crackleLoop();
  }

  /** Random fire pops while in the cottage. */
  crackleLoop() {
    if (!this.ctx || this.scene !== 'cottage') return;
    this.tone(90 + Math.random() * 160, 0.05, 'triangle', 0.05);
    setTimeout(() => this.crackleLoop(), 90 + Math.random() * 420);
  }

  /** One oscillator note with a soft envelope. */
  tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  /** Short filtered noise burst: splash, whoosh, page, clunk body. */
  burst(dur, freq, vol = 0.2, type = 'bandpass', slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const src = this.noiseSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start();
    src.stop(ctx.currentTime + dur + 0.05);
  }

  /** Play a named game event sound. */
  play(event) {
    if (!this.ctx) return;
    switch (event) {
      case 'click': this.tone(660, 0.07, 'triangle', 0.10); break;
      case 'pickup':
        this.tone(880, 0.16, 'sine', 0.16);
        this.tone(1318, 0.24, 'sine', 0.14, 0.09);
        break;
      case 'chime':
        this.tone(1568, 0.4, 'sine', 0.12);
        this.tone(2093, 0.5, 'sine', 0.08, 0.07);
        break;
      case 'unlock':
        this.tone(196, 0.16, 'square', 0.10, 0, 130);
        this.burst(0.14, 420, 0.22, 'lowpass');
        this.tone(523, 0.22, 'triangle', 0.12, 0.13);
        break;
      case 'clunk':
        this.tone(140, 0.14, 'square', 0.10, 0, 92);
        this.burst(0.1, 300, 0.16, 'lowpass');
        break;
      case 'splash': this.burst(0.5, 1100, 0.20, 'bandpass', 420); break;
      case 'whoosh': this.burst(0.9, 380, 0.26, 'bandpass', 2400); break;
      case 'fire': this.burst(0.6, 700, 0.14, 'lowpass', 300); break;
      case 'rain': this.burst(0.8, 1800, 0.10, 'highpass'); break;
      case 'page': this.burst(0.22, 2600, 0.10, 'highpass', 1400); break;
      case 'meow':
        this.tone(620, 0.34, 'sawtooth', 0.045, 0, 880);
        this.tone(880, 0.22, 'sawtooth', 0.04, 0.2, 540);
        break;
      case 'chord':
        for (const [f, d] of [[392, 0], [523, 0.12], [659, 0.24], [784, 0.36], [1046, 0.52]]) {
          this.tone(f, 1.5, 'sine', 0.13, d);
          this.tone(f * 2, 0.9, 'sine', 0.035, d);
        }
        break;
      case 'ending':
        this.play('chord');
        this.burst(1.6, 500, 0.16, 'bandpass', 2600);
        break;
      default: break;
    }
  }

  /**
   * Music-box arpeggio: a slow keeper's lullaby in C major pentatonic,
   * called from the frame loop; sparse notes over the ambience.
   */
  tickMusic(dt, scene) {
    if (!this.ctx || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    const scale = scene === 'dawn'
      ? [523, 659, 784, 1046, 784, 659, 587, 659]
      : [392, 523, 659, 587, 523, 440, 392, 440];
    const note = scale[this.noteIndex % scale.length];
    this.noteIndex += 1;
    this.tone(note, 1.1, 'sine', 0.055);
    this.tone(note * 3, 0.5, 'sine', 0.012);
    this.musicTimer = scene === 'dawn' ? 0.62 : 0.95;
  }
}
