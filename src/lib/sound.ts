import type { HeroClass } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private masterVolume = 0.75;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public setVolume(val: number) {
    this.masterVolume = Math.max(0, Math.min(1, val));
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    const scaledVol = Math.max(0.0001, volume * this.masterVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playKeystroke(combo = 0) {
    const jitter = 0.98 + Math.random() * 0.04;
    const pitchBoost = Math.min(240, combo * 8);
    this.tone((420 + pitchBoost) * jitter, (240 + pitchBoost * 0.4) * jitter, 0.045, 'triangle', 0.055);
  }

  public playComboBreak() {
    this.tone(240, 120, 0.16, 'sawtooth', 0.08);
    this.tone(160, 80, 0.2, 'triangle', 0.06, 0.04);
  }

  public playConsumable() {
    this.tone(587.33, 880, 0.16, 'sine', 0.09);
    this.tone(880, 1174.66, 0.2, 'triangle', 0.08, 0.06);
  }

  public playError() {
    this.tone(180, 95, 0.14, 'sawtooth', 0.09);
  }

  public playAttack(heroClass: HeroClass, isCrit = false) {
    if (heroClass === 'Mage') {
      this.tone(isCrit ? 880 : 620, isCrit ? 1320 : 320, 0.18, 'sine', 0.11);
      this.tone(320, 180, 0.15, 'triangle', 0.07, 0.03);
    } else if (heroClass === 'Tank') {
      this.tone(isCrit ? 260 : 190, 75, 0.18, 'square', 0.08);
      this.tone(480, 220, 0.12, 'triangle', 0.07);
    } else {
      this.tone(isCrit ? 420 : 300, 110, 0.16, 'sawtooth', 0.09);
      if (isCrit) {
        this.tone(840, 520, 0.18, 'triangle', 0.09, 0.04);
      }
    }
  }

  public playSpell() {
    const notes = [330, 440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.15, 0.25, 'sine', 0.08, idx * 0.045);
    });
  }

  public playEnemyHit() {
    this.tone(150, 55, 0.22, 'sawtooth', 0.11);
    this.tone(110, 45, 0.25, 'square', 0.06, 0.02);
  }

  public playCoin() {
    this.tone(987.77, 1318.51, 0.12, 'sine', 0.08);
    this.tone(1318.51, 1567.98, 0.16, 'sine', 0.08, 0.07);
  }

  public playVictory() {
    const melody = [523.25, 659.25, 783.99, 1046.5];
    melody.forEach((freq, i) => {
      this.tone(freq, freq, 0.28, 'triangle', 0.09, i * 0.1);
    });
  }

  public playLevelUp() {
    const melody = [440, 554.37, 659.25, 880, 1108.73];
    melody.forEach((freq, i) => {
      this.tone(freq, freq * 1.02, 0.34, 'sine', 0.09, i * 0.08);
    });
  }

  public playHeal() {
    this.tone(523.25, 783.99, 0.22, 'sine', 0.09);
    this.tone(659.25, 1046.5, 0.25, 'triangle', 0.07, 0.07);
  }

  public playOverdrive() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.tone(f, f * 1.08, 0.2, 'sawtooth', 0.055, i * 0.035);
    });
  }

  public playBossPhase() {
    this.tone(140, 55, 0.55, 'sawtooth', 0.13);
    this.tone(210, 82, 0.45, 'square', 0.08, 0.08);
  }

  public playShieldBlock() {
    this.tone(660, 420, 0.14, 'triangle', 0.09);
    this.tone(880, 620, 0.12, 'sine', 0.07, 0.03);
  }
}

export const soundEngine = new SoundEngine();
