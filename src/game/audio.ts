import { WeatherType } from './types';

const PENTATONIC_DAY = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
const PENTATONIC_NIGHT = [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33];

export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private paused = false;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private isNight = false;
  private weather: WeatherType = 'sunny';

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(paused ? 0.02 : 0.22, this.ctx.currentTime, 0.12);
    }
  }

  public setAtmosphere(isNight: boolean, weather: WeatherType): void {
    this.isNight = isNight;
    this.weather = weather;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;
      this.sfxGain.connect(this.masterGain);

      this.startAmbientLoop();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private startAmbientLoop(): void {
    if (this.musicTimer !== null) return;
    const tickMusic = () => {
      if (this.ctx && this.musicGain && !this.muted && !this.paused && this.ctx.state === 'running') {
        const scale = this.isNight ? PENTATONIC_NIGHT : PENTATONIC_DAY;
        const pattern = [0, 2, 4, 5, 3, 2, 4, 6, 1, 3, 5, 4];
        const note = scale[pattern[this.stepIdx % pattern.length] % scale.length];
        this.stepIdx++;

        // Soft ambient pluck
        this.playMusicNote(note, 1.8, 'sine', 0.18);
        if (this.stepIdx % 4 === 1) {
          // Warm bass pad fifth
          this.playMusicNote(note * 0.5, 3.4, 'triangle', 0.12);
        }
        if (this.weather === 'rain' && this.stepIdx % 2 === 0) {
          this.playRainDrop();
        }
      }
      const intervalMs = this.isNight ? 1350 : 1050;
      this.musicTimer = window.setTimeout(tickMusic, intervalMs);
    };
    this.musicTimer = window.setTimeout(tickMusic, 600);
  }

  private playMusicNote(freq: number, duration: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.isNight ? 900 : 1400, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(vol, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playRainDrop(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    const base = 900 + Math.random() * 700;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.07);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.035, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  private jitter(val: number, pct = 0.08): number {
    return val * (1 + (Math.random() * 2 - 1) * pct);
  }

  public playStep(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.jitter(125), now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.05);
    env.gain.setValueAtTime(0.07, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playPlant(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [220, 330].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.jitter(freq), now + i * 0.05);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + i * 0.05 + 0.12);
      env.gain.setValueAtTime(0.16, now + i * 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.16);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.18);
    });
  }

  public playWater(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [520, 680, 840].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.jitter(freq), now + i * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + i * 0.045 + 0.11);
      env.gain.setValueAtTime(0.11, now + i * 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.14);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.15);
    });
  }

  public playWeedSnip(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(this.jitter(340), now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    env.gain.setValueAtTime(0.14, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playBloom(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      env.gain.setValueAtTime(0.15, now + i * 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.45);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.48);
    });
  }

  public playHarvest(combo: number): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchBoost = Math.min(1.5, 1 + (combo - 1) * 0.06);
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * pitchBoost, now + i * 0.04);
      env.gain.setValueAtTime(0.16, now + i * 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.25);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.28);
    });
  }

  public playDiscover(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99, 987.77].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      env.gain.setValueAtTime(0.18, now + i * 0.075);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.55);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.6);
    });
  }

  public playUpgrade(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [329.63, 440, 554.37, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      env.gain.setValueAtTime(0.18, now + i * 0.055);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.35);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.38);
    });
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
