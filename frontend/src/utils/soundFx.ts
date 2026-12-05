/**
 * Subtle tactile Web Audio synthesizer for Nexora micro-interactions.
 * Fails silently when AudioContext is unavailable or blocked before user gesture.
 */

const STORAGE_KEY = 'nexora_sound_fx';

class SoundFxEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  constructor() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'off') this.enabled = false;
    } catch {
      // Ignore storage errors
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      if (!this.ctx) this.ctx = new Ctor();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.04, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  /** Crisp subtle click on drop or action trigger */
  public playTap() {
    this.tone(540, 0.07, 'triangle', 0.035, 0);
  }

  /** Rising two-note chime when peer link or transfer starts */
  public playStart() {
    this.tone(440, 0.1, 'sine', 0.035, 0);
    this.tone(660, 0.14, 'sine', 0.04, 0.06);
  }

  /** Harmonic triad when transfer & SHA-256 verification succeed */
  public playComplete() {
    this.tone(523.25, 0.14, 'sine', 0.04, 0);
    this.tone(659.25, 0.16, 'sine', 0.04, 0.07);
    this.tone(783.99, 0.24, 'triangle', 0.045, 0.14);
  }

  /** Low warning pulse on error */
  public playError() {
    this.tone(220, 0.16, 'sawtooth', 0.03, 0);
    this.tone(175, 0.22, 'sawtooth', 0.03, 0.1);
  }
}

export const soundFx = new SoundFxEngine();
