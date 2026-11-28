class SoundEffects {
  private ctx: AudioContext | null = null;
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainValue = 0.08,
    delay = 0
  ) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Audio playback can fail silently in restricted environments
    }
  }

  playTap() {
    this.playTone(480, 0.06, 'triangle', 0.05);
  }

  playCardReveal(isImpostor: boolean) {
    if (isImpostor) {
      this.playTone(220, 0.14, 'sawtooth', 0.06, 0);
      this.playTone(185, 0.24, 'triangle', 0.07, 0.08);
    } else {
      this.playTone(440, 0.1, 'sine', 0.06, 0);
      this.playTone(587.33, 0.16, 'sine', 0.06, 0.07);
    }
  }

  playCardHide() {
    this.playTone(340, 0.07, 'sine', 0.04, 0);
    this.playTone(260, 0.08, 'sine', 0.04, 0.04);
  }

  playDiscussionStart() {
    this.playTone(392, 0.12, 'triangle', 0.06, 0);
    this.playTone(523.25, 0.18, 'triangle', 0.07, 0.09);
  }

  playImpostorReveal() {
    this.playTone(196, 0.16, 'triangle', 0.08, 0);
    this.playTone(233.08, 0.16, 'triangle', 0.08, 0.12);
    this.playTone(293.66, 0.32, 'sawtooth', 0.05, 0.24);
  }

  playTimeUp() {
    this.playTone(660, 0.15, 'square', 0.05, 0);
    this.playTone(660, 0.15, 'square', 0.05, 0.2);
    this.playTone(523.25, 0.3, 'square', 0.05, 0.4);
  }
}

export const soundFX = new SoundEffects();
