// 100% offline Web Audio API synthesizer for tactile cozy garden sound effects.

export class GardenAmbienceSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.buildPinkNoiseBuffer(this.ctx, 0.8);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  buildPinkNoiseBuffer(ctx, durationSec) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.7;
    }
    return buffer;
  }

  playWaterPour() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(1750, now + 0.18);
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.44);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.48);

    // Subtle droplet plink overtone
    this.playTone(760, 1120, 0.11, 'sine', 0.05, 0.08);
  }

  playWellRefill() {
    if (this.muted) return;
    this.unlock();
    this.playTone(340, 520, 0.14, 'sine', 0.09, 0);
    this.playTone(460, 740, 0.16, 'sine', 0.08, 0.09);
    this.playTone(620, 960, 0.18, 'triangle', 0.07, 0.18);
  }

  playTrowelDig() {
    if (this.muted) return;
    this.unlock();
    this.playTone(170, 82, 0.13, 'triangle', 0.14, 0);
    this.playFilteredRustle(480, 0.12, 0.1);
  }

  playSowSeed() {
    if (this.muted) return;
    this.unlock();
    this.playTone(540, 680, 0.07, 'sine', 0.07, 0);
    this.playTone(660, 810, 0.07, 'sine', 0.06, 0.055);
    this.playTone(780, 920, 0.08, 'triangle', 0.05, 0.11);
  }

  playHarvest(starred = false) {
    if (this.muted) return;
    this.unlock();
    const notes = starred ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq * 1.02, 0.19, 'triangle', 0.095, idx * 0.055);
    });
  }

  playCoinSell() {
    if (this.muted) return;
    this.unlock();
    this.playTone(987.77, 987.77, 0.12, 'sine', 0.08, 0);
    this.playTone(1318.51, 1318.51, 0.22, 'sine', 0.085, 0.07);
  }

  playCompost() {
    if (this.muted) return;
    this.unlock();
    this.playFilteredRustle(640, 0.22, 0.12);
    this.playTone(280, 390, 0.16, 'sine', 0.06, 0.04);
  }

  playShearsSnip() {
    if (this.muted) return;
    this.unlock();
    this.playTone(1420, 820, 0.06, 'square', 0.045, 0);
    this.playTone(1180, 640, 0.05, 'triangle', 0.04, 0.045);
  }

  playEndDayBell() {
    if (this.muted) return;
    this.unlock();
    // Warm twilight conservatory chime -> gentle dawn resolve
    this.playTone(392.0, 390.0, 0.42, 'sine', 0.09, 0);
    this.playTone(493.88, 492.0, 0.48, 'sine', 0.08, 0.14);
    this.playTone(587.33, 588.0, 0.56, 'triangle', 0.075, 0.28);
  }

  playUiClick() {
    if (this.muted) return;
    this.unlock();
    this.playTone(520, 600, 0.045, 'sine', 0.045, 0);
  }

  playSoftError() {
    if (this.muted) return;
    this.unlock();
    this.playTone(230, 175, 0.14, 'triangle', 0.08, 0);
  }

  playTone(freqStart, freqEnd, duration, type, volume, delay = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFilteredRustle(centerFreq, duration, volume) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerFreq;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }
}
