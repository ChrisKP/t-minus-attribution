import { PhaseId, SpeedMultiplier } from '../types/sim';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private holdOsc: OscillatorNode | null = null;
  private holdGain: GainNode | null = null;
  private lastTickRealMs = 0;

  public init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopHoldHum();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.init();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playTick(phase: PhaseId, speed: SpeedMultiplier = 1) {
    const ctx = this.ready();
    if (!ctx) return;
    // Real-time rate limiter so high time compression (5x / 10x) never buzzes harshly
    const realNowMs = performance.now();
    const minIntervalMs = speed >= 10 ? 450 : speed >= 5 ? 320 : 120;
    if (realNowMs - this.lastTickRealMs < minIntervalMs) return;
    this.lastTickRealMs = realNowMs;

    const now = ctx.currentTime;
    const volScale =
      speed >= 10 ? 0.34 : speed >= 5 ? 0.48 : speed >= 4 ? 0.55 : speed >= 2 ? 0.78 : 1;

    const triggerClick = (offset: number, freq: number, vol: number) => {
      const scaledVol = vol * volScale;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + offset + 0.018);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(scaledVol, now + offset + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.022);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now + offset);
      filter.Q.setValueAtTime(2.5, now + offset);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.026);
    };

    if (phase >= 5) {
      triggerClick(0, 1180, 0.03);
      triggerClick(0.09, 980, 0.018);
    } else if (phase === 4) {
      triggerClick(0, 880, 0.025);
    } else {
      triggerClick(0, 620, 0.016);
    }
  }

  public playTaskComplete() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.24);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playHotlineRing() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const pulse = (offset: number) => {
      [880, 660].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + offset + i * 0.07);
        gain.gain.setValueAtTime(0.0001, now + offset + i * 0.07);
        gain.gain.linearRampToValueAtTime(0.06, now + offset + i * 0.07 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + i * 0.07 + 0.065);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset + i * 0.07);
        osc.stop(now + offset + i * 0.07 + 0.07);
      });
    };

    pulse(0);
    pulse(0.22);
  }

  public startHoldHum() {
    const ctx = this.ready();
    if (!ctx) return;
    this.stopHoldHum();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.linearRampToValueAtTime(215, now + 2.0);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.linearRampToValueAtTime(640, now + 2.0);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.08);
    gain.gain.linearRampToValueAtTime(0.095, now + 2.0);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);

    this.holdOsc = osc;
    this.holdGain = gain;
  }

  public stopHoldHum() {
    if (this.holdOsc && this.holdGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.holdGain.gain.cancelScheduledValues(now);
        this.holdGain.gain.setValueAtTime(Math.max(this.holdGain.gain.value, 0.0001), now);
        this.holdGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        this.holdOsc.stop(now + 0.05);
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    this.holdOsc = null;
    this.holdGain = null;
  }

  public playClunk() {
    this.stopHoldHum();
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Low mechanical thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    // Metallic click burst
    const bufSize = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1600, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.08, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playKlaxon() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(330, now + 0.16);
    osc.frequency.setValueAtTime(440, now + 0.32);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(820, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
    gain.gain.setValueAtTime(0.05, now + 0.44);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }
}

export const soundEngine = new SoundEngine();
