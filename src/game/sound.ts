import type { RoundWinner } from './types';

type TapVariant = 'default' | 'nav' | 'confirm';

/**
 * Rich Web Audio synthesizer with varied tactile feedback.
 *
 * STRICT FAIRNESS RULE:
 * `playCardReveal()` and `playCardHide()` deliberately accept NO role argument
 * and always synthesize the exact same waveform and timing for Obywatel,
 * Impostor, and Jester so nobody listening can ever infer another player's role.
 */
class SoundEffects {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  setMuted(value: boolean) {
    this.muted = value;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(options: {
    freq: number;
    endFreq?: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    delay?: number;
    attack?: number;
    filterFreq?: number;
  }) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const {
        freq,
        endFreq,
        duration,
        type = 'sine',
        gain: peakGain = 0.07,
        delay = 0,
        attack = 0.012,
        filterFreq,
      } = options;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, endFreq),
          start + duration
        );
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      if (filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, start);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  private playNoise(options: {
    duration: number;
    gain?: number;
    delay?: number;
    filterType?: BiquadFilterType;
    startFreq: number;
    endFreq?: number;
    q?: number;
  }) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const {
        duration,
        gain: peakGain = 0.04,
        delay = 0,
        filterType = 'bandpass',
        startFreq,
        endFreq,
        q = 1.6,
      } = options;

      const start = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(q, start);
      filter.frequency.setValueAtTime(startFreq, start);
      if (endFreq && endFreq !== startFreq) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(60, endFreq),
          start + duration
        );
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.025, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      source.start(start);
      source.stop(start + duration + 0.03);
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  /** Crisp dark-glass UI tap with subtle context-based tone variation. */
  playTap(variant: TapVariant = 'default') {
    if (variant === 'nav') {
      this.playTone({ freq: 390, endFreq: 520, duration: 0.065, type: 'triangle', gain: 0.045, filterFreq: 1600 });
      this.playNoise({ duration: 0.03, startFreq: 1900, endFreq: 2600, gain: 0.015 });
      return;
    }
    if (variant === 'confirm') {
      this.playTone({ freq: 440, endFreq: 660, duration: 0.09, type: 'triangle', gain: 0.055, filterFreq: 2200 });
      this.playTone({ freq: 660, duration: 0.14, type: 'sine', gain: 0.04, delay: 0.045 });
      return;
    }
    this.playTone({ freq: 520, endFreq: 420, duration: 0.055, type: 'triangle', gain: 0.045, filterFreq: 1800 });
    this.playNoise({ duration: 0.024, startFreq: 2400, gain: 0.012 });
  }

  /** Ascending / descending mechanical detent tick for player & impostor steppers. */
  playStepper(direction: 'up' | 'down') {
    if (direction === 'up') {
      this.playTone({ freq: 420, endFreq: 620, duration: 0.06, type: 'triangle', gain: 0.05, filterFreq: 2000 });
      this.playNoise({ duration: 0.025, startFreq: 1800, endFreq: 2900, gain: 0.016 });
    } else {
      this.playTone({ freq: 500, endFreq: 310, duration: 0.065, type: 'triangle', gain: 0.048, filterFreq: 1500 });
      this.playNoise({ duration: 0.025, startFreq: 1600, endFreq: 900, gain: 0.016 });
    }
  }

  /** Dual-blip switch toggle (distinct on vs off). */
  playToggle(enabled: boolean) {
    if (enabled) {
      this.playTone({ freq: 392, duration: 0.07, type: 'sine', gain: 0.05 });
      this.playTone({ freq: 587.33, duration: 0.11, type: 'triangle', gain: 0.055, delay: 0.045, filterFreq: 2200 });
    } else {
      this.playTone({ freq: 493.88, duration: 0.065, type: 'sine', gain: 0.045 });
      this.playTone({ freq: 329.63, duration: 0.1, type: 'triangle', gain: 0.04, delay: 0.045, filterFreq: 1400 });
    }
  }

  /** Soft glassy tick for selecting or deselecting word categories. */
  playCategoryToggle(selected: boolean) {
    if (selected) {
      this.playTone({ freq: 523.25, duration: 0.07, type: 'sine', gain: 0.045 });
      this.playTone({ freq: 659.25, duration: 0.09, type: 'sine', gain: 0.035, delay: 0.035 });
    } else {
      this.playTone({ freq: 392, endFreq: 293.66, duration: 0.075, type: 'sine', gain: 0.038 });
    }
  }

  /** Subtle swipe tick when switching between setup tabs. */
  playTabSwitch() {
    this.playNoise({ duration: 0.045, startFreq: 1400, endFreq: 3200, gain: 0.02, q: 2.2 });
    this.playTone({ freq: 460, endFreq: 560, duration: 0.05, type: 'sine', gain: 0.03 });
  }

  /** Atmospheric card-deal & low navy chord when launching a new round. */
  playRoundStart() {
    this.playNoise({ duration: 0.11, startFreq: 1200, endFreq: 2800, gain: 0.035, q: 1.4 });
    this.playNoise({ duration: 0.1, startFreq: 1500, endFreq: 2400, gain: 0.03, delay: 0.08, q: 1.4 });
    this.playTone({ freq: 146.83, duration: 0.42, type: 'triangle', gain: 0.075, filterFreq: 680 });
    this.playTone({ freq: 220, duration: 0.38, type: 'sine', gain: 0.05, delay: 0.05 });
    this.playTone({ freq: 293.66, duration: 0.4, type: 'triangle', gain: 0.045, delay: 0.1, filterFreq: 1200 });
  }

  /**
   * 100% IDENTICAL across Obywatel, Impostor, and Jester!
   * Takes ZERO parameters so no role clue can ever leak via audio.
   */
  playCardReveal() {
    // Realistic paper card flip whoosh
    this.playNoise({ duration: 0.12, startFreq: 900, endFreq: 3400, gain: 0.048, q: 1.5 });
    // Neutral deep obsidian crystalline chime
    this.playTone({ freq: 293.66, endFreq: 290, duration: 0.18, type: 'triangle', gain: 0.055, delay: 0.03, filterFreq: 1300 });
    this.playTone({ freq: 440, duration: 0.22, type: 'sine', gain: 0.042, delay: 0.065 });
  }

  /**
   * 100% IDENTICAL across Obywatel, Impostor, and Jester!
   */
  playCardHide() {
    this.playNoise({ duration: 0.1, startFreq: 2900, endFreq: 750, gain: 0.042, q: 1.5 });
    this.playTone({ freq: 310, endFreq: 180, duration: 0.11, type: 'sine', gain: 0.045, delay: 0.015 });
  }

  /** Sleek studio double-chime signaling the start of group discussion. */
  playDiscussionStart() {
    this.playTone({ freq: 329.63, duration: 0.2, type: 'triangle', gain: 0.06, filterFreq: 1400 });
    this.playTone({ freq: 493.88, duration: 0.28, type: 'sine', gain: 0.06, delay: 0.1 });
    this.playTone({ freq: 659.25, duration: 0.36, type: 'sine', gain: 0.045, delay: 0.19 });
  }

  /** Subtle upward chime when extending discussion timer by +30s. */
  playTimerExtend() {
    this.playTone({ freq: 440, duration: 0.09, type: 'triangle', gain: 0.055, filterFreq: 1800 });
    this.playTone({ freq: 587.33, duration: 0.14, type: 'sine', gain: 0.05, delay: 0.06 });
  }

  /** Clear triple chime when discussion timer hits 00:00. */
  playTimerEnd() {
    this.playTone({ freq: 587.33, duration: 0.18, type: 'triangle', gain: 0.08, filterFreq: 2000 });
    this.playTone({ freq: 440, duration: 0.22, type: 'triangle', gain: 0.08, delay: 0.16, filterFreq: 1800 });
    this.playTone({ freq: 587.33, duration: 0.42, type: 'sine', gain: 0.08, delay: 0.34 });
  }

  /**
   * 100% IDENTICAL whether voter picked a player, skipped, or guessed the secret word!
   * Takes ZERO parameters so no clue can ever leak via audio.
   */
  playVoteCast() {
    this.playTone({ freq: 392, endFreq: 440, duration: 0.08, type: 'triangle', gain: 0.052, filterFreq: 1700 });
    this.playNoise({ duration: 0.035, startFreq: 1800, endFreq: 2400, gain: 0.015 });
  }

  /** Neutral suspended chord when voting results in a tie. */
  playTieAlert() {
    this.playTone({ freq: 293.66, duration: 0.16, type: 'triangle', gain: 0.06, filterFreq: 1200 });
    this.playTone({ freq: 311.13, duration: 0.26, type: 'sine', gain: 0.05, delay: 0.11 });
  }

  /** Subtle suspense ping when opening the reveal confirmation dialog. */
  playModalOpen() {
    this.playTone({ freq: 246.94, endFreq: 220, duration: 0.14, type: 'triangle', gain: 0.055, filterFreq: 950 });
    this.playNoise({ duration: 0.06, startFreq: 1200, endFreq: 600, gain: 0.018 });
  }

  playModalCancel() {
    this.playTone({ freq: 360, endFreq: 240, duration: 0.08, type: 'sine', gain: 0.038 });
  }

  /** Dramatic unmask reveal hit once voting is over and Summary opens. */
  playImpostorReveal() {
    this.playNoise({ duration: 0.22, startFreq: 320, endFreq: 1800, gain: 0.045, q: 1.2 });
    this.playTone({ freq: 110, endFreq: 65, duration: 0.48, type: 'triangle', gain: 0.11, filterFreq: 420 });
    this.playTone({ freq: 164.81, duration: 0.34, type: 'sawtooth', gain: 0.038, delay: 0.06, filterFreq: 750 });
    this.playTone({ freq: 220, duration: 0.44, type: 'triangle', gain: 0.065, delay: 0.14, filterFreq: 1200 });
    this.playTone({ freq: 329.63, duration: 0.5, type: 'sine', gain: 0.045, delay: 0.22 });
  }

  /** Celebratory sting played on Summary only AFTER identities are public. */
  playWinnerAwarded(winner: RoundWinner) {
    if (winner === 'CITIZENS') {
      this.playTone({ freq: 392, duration: 0.16, type: 'triangle', gain: 0.06, filterFreq: 1900 });
      this.playTone({ freq: 493.88, duration: 0.16, type: 'triangle', gain: 0.06, delay: 0.08, filterFreq: 1900 });
      this.playTone({ freq: 587.33, duration: 0.34, type: 'sine', gain: 0.07, delay: 0.16 });
    } else if (winner === 'JESTER') {
      this.playTone({ freq: 440, duration: 0.12, type: 'triangle', gain: 0.06, filterFreq: 2000 });
      this.playTone({ freq: 523.25, duration: 0.12, type: 'triangle', gain: 0.06, delay: 0.075, filterFreq: 2000 });
      this.playTone({ freq: 659.25, duration: 0.12, type: 'triangle', gain: 0.06, delay: 0.15, filterFreq: 2100 });
      this.playTone({ freq: 783.99, duration: 0.34, type: 'sine', gain: 0.065, delay: 0.22 });
    } else {
      this.playTone({ freq: 196, duration: 0.18, type: 'triangle', gain: 0.075, filterFreq: 900 });
      this.playTone({ freq: 246.94, duration: 0.18, type: 'triangle', gain: 0.07, delay: 0.09, filterFreq: 1000 });
      this.playTone({ freq: 293.66, duration: 0.38, type: 'triangle', gain: 0.075, delay: 0.18, filterFreq: 1200 });
    }
  }

  /** Crisp deck-riffle sweep for clearing names, resetting scores, or resetting word pool. */
  playReset() {
    this.playNoise({ duration: 0.06, startFreq: 2600, endFreq: 1100, gain: 0.025 });
    this.playNoise({ duration: 0.06, startFreq: 2100, endFreq: 850, gain: 0.022, delay: 0.05 });
    this.playTone({ freq: 420, endFreq: 260, duration: 0.14, type: 'sine', gain: 0.045, delay: 0.03 });
  }
}

export const soundFX = new SoundEffects();
