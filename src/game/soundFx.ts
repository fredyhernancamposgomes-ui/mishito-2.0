export type SoundId =
  | 'chop'
  | 'mine'
  | 'pickup'
  | 'swing'
  | 'hit'
  | 'enemyKo'
  | 'playerHurt'
  | 'craft'
  | 'place'
  | 'telegraph'
  | 'nightHorn'
  | 'victory'
  | 'defeat'
  | 'step'
  | 'command'
  | 'pet'
  | 'ability'
  | 'summon'
  | 'chest';

export class SoundFx {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(id: SoundId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    switch (id) {
      case 'step':
        this.tone(ctx, 'triangle', 120 * pitchJitter, 70, 0.045, 0.03, now);
        break;
      case 'chop':
        this.tone(ctx, 'triangle', 220 * pitchJitter, 95, 0.08, 0.11, now);
        this.tone(ctx, 'square', 440 * pitchJitter, 180, 0.04, 0.04, now);
        break;
      case 'mine':
        this.tone(ctx, 'sine', 680 * pitchJitter, 420, 0.09, 0.1, now);
        this.tone(ctx, 'triangle', 980 * pitchJitter, 520, 0.06, 0.06, now + 0.02);
        break;
      case 'pickup':
        this.tone(ctx, 'sine', 520 * pitchJitter, 780, 0.08, 0.08, now);
        this.tone(ctx, 'sine', 780 * pitchJitter, 1040, 0.1, 0.07, now + 0.06);
        break;
      case 'swing':
        this.tone(ctx, 'sawtooth', 320 * pitchJitter, 110, 0.09, 0.06, now);
        break;
      case 'hit':
        this.tone(ctx, 'square', 180 * pitchJitter, 65, 0.1, 0.12, now);
        this.tone(ctx, 'triangle', 340 * pitchJitter, 140, 0.07, 0.08, now);
        break;
      case 'enemyKo':
        this.tone(ctx, 'triangle', 280 * pitchJitter, 90, 0.16, 0.13, now);
        this.tone(ctx, 'sine', 560 * pitchJitter, 840, 0.14, 0.08, now + 0.07);
        break;
      case 'playerHurt':
        this.tone(ctx, 'sawtooth', 160, 58, 0.18, 0.14, now);
        break;
      case 'craft':
        this.tone(ctx, 'triangle', 440, 554, 0.1, 0.09, now);
        this.tone(ctx, 'triangle', 554, 659, 0.12, 0.09, now + 0.08);
        this.tone(ctx, 'sine', 880, 880, 0.16, 0.08, now + 0.16);
        break;
      case 'place':
        this.tone(ctx, 'square', 150 * pitchJitter, 95, 0.09, 0.1, now);
        this.tone(ctx, 'triangle', 290 * pitchJitter, 220, 0.07, 0.08, now + 0.04);
        break;
      case 'telegraph':
        this.tone(ctx, 'sine', 240, 420, 0.22, 0.07, now);
        break;
      case 'nightHorn':
        this.tone(ctx, 'sawtooth', 146, 138, 0.55, 0.07, now);
        this.tone(ctx, 'triangle', 220, 208, 0.5, 0.05, now + 0.06);
        break;
      case 'victory':
        this.tone(ctx, 'triangle', 523, 523, 0.14, 0.1, now);
        this.tone(ctx, 'triangle', 659, 659, 0.14, 0.1, now + 0.12);
        this.tone(ctx, 'triangle', 784, 784, 0.16, 0.1, now + 0.24);
        this.tone(ctx, 'sine', 1046, 1046, 0.36, 0.11, now + 0.36);
        break;
      case 'defeat':
        this.tone(ctx, 'triangle', 330, 294, 0.18, 0.1, now);
        this.tone(ctx, 'triangle', 262, 196, 0.34, 0.1, now + 0.18);
        break;
      case 'command':
        this.tone(ctx, 'triangle', 460 * pitchJitter, 620, 0.08, 0.08, now);
        this.tone(ctx, 'sine', 690 * pitchJitter, 860, 0.09, 0.06, now + 0.05);
        break;
      case 'pet':
        this.tone(ctx, 'sine', 520, 740, 0.11, 0.07, now);
        this.tone(ctx, 'sine', 740, 960, 0.14, 0.06, now + 0.08);
        break;
      case 'ability':
        this.tone(ctx, 'triangle', 340 * pitchJitter, 680, 0.14, 0.1, now);
        this.tone(ctx, 'sine', 520 * pitchJitter, 1020, 0.18, 0.09, now + 0.06);
        break;
      case 'summon':
        this.tone(ctx, 'sine', 440, 554, 0.14, 0.09, now);
        this.tone(ctx, 'sine', 554, 659, 0.14, 0.09, now + 0.1);
        this.tone(ctx, 'triangle', 659, 880, 0.22, 0.1, now + 0.2);
        this.tone(ctx, 'sine', 1108, 1318, 0.3, 0.09, now + 0.32);
        break;
      case 'chest':
        this.tone(ctx, 'triangle', 587, 784, 0.1, 0.09, now);
        this.tone(ctx, 'sine', 880, 1174, 0.2, 0.09, now + 0.09);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
