import * as THREE from 'three';
import type { AudioSettings } from '../core/GameState';

/**
 * 100% procedural Web Audio API sound engine paired with Three.js AudioListener.
 * Synthesizes ambient tropical breeze/birdsong, pentatonic Sulawesi exploration
 * motifs, gravel footsteps, and UI/interaction audio with zero external audio 404s.
 */
export class AudioManager {
  public readonly listener: THREE.AudioListener;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;

  private ambientRunning = false;
  private windSource: AudioBufferSourceNode | null = null;
  private birdTimer: number | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private settings: AudioSettings;
  private mode: 'menu' | 'outdoor' | 'indoor' = 'menu';

  // Slendro/pelog-inspired warm pentatonic frequencies (Hz)
  private readonly scaleNotes = [220, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25];

  constructor(initialSettings: AudioSettings) {
    this.listener = new THREE.AudioListener();
    this.settings = { ...initialSettings };
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = this.listener.context ?? new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applySettings(this.settings);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    if (!this.ambientRunning) {
      this.startLoops();
    }
  }

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.ambientGain) return;
    const t = this.ctx.currentTime;
    const master = next.muted ? 0 : next.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, t, 0.04);
    this.musicGain.gain.setTargetAtTime(next.musicVolume * 0.35, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(next.sfxVolume * 0.65, t, 0.03);
    this.ambientGain.gain.setTargetAtTime(next.ambientVolume * 0.45, t, 0.06);
  }

  public setEnvironmentMode(mode: 'menu' | 'outdoor' | 'indoor'): void {
    this.mode = mode;
  }

  private startLoops(): void {
    if (!this.ctx || !this.ambientGain) return;
    this.ambientRunning = true;

    // Gentle filtered wind noise loop
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 1.6;
    }

    const wind = this.ctx.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.14;

    wind.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.ambientGain);
    wind.start();
    this.windSource = wind;

    // Periodic tropical bird chirps when outdoors
    this.birdTimer = window.setInterval(() => {
      if (this.mode === 'outdoor' && this.ctx?.state === 'running' && !this.settings.muted) {
        if (Math.random() < 0.6) {
          this.playBirdChirp();
        }
      }
    }, 3400);

    // Gentle plucked acoustic/bamboo atmospheric motif
    this.musicTimer = window.setInterval(() => {
      if (this.ctx?.state === 'running' && !this.settings.muted) {
        this.playMusicNote();
      }
    }, 1850);
  }

  private playMusicNote(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const pattern = [0, 2, 4, 3, 1, 5, 4, 2];
    const noteIdx = pattern[this.musicStep % pattern.length];
    this.musicStep++;

    const freq = this.scaleNotes[noteIdx] * (this.mode === 'menu' ? 0.5 : 1);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 1.7);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = 1900 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playFootstep(surface: 'gravel' | 'wood' = 'gravel'): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = surface === 'wood' ? 'triangle' : 'sine';
    const baseFreq = surface === 'wood' ? 115 : 145;
    osc.frequency.setValueAtTime(baseFreq * (0.92 + Math.random() * 0.16), now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.07);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playFlashlightClick(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.03);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playInteractChime(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.16, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.3);
    });
  }

  public playResonantTone(frequency: number): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playDiscoveryFanfare(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.5);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.52);
    });
  }

  public dispose(): void {
    if (this.birdTimer !== null) clearInterval(this.birdTimer);
    if (this.musicTimer !== null) clearInterval(this.musicTimer);
    try {
      this.windSource?.stop();
    } catch {
      // Ignore if already stopped
    }
    this.windSource = null;
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.ambientRunning = false;
  }
}
