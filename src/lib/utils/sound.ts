class SoundManager {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
  }

  private playNote(freq: number, type: OscillatorType, duration: number, delay = 0, volume = 0.1) {
    try {
      this.initCtx();
      if (!this.ctx) return;

      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);

      gain.gain.setValueAtTime(volume, this.ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + delay + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(this.ctx.currentTime + delay);
      osc.stop(this.ctx.currentTime + delay + duration);
    } catch (e) {
      console.warn("Audio playback issue:", e);
    }
  }

  // 1. Purchase sound (Arpeggio)
  playPurchase() {
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      this.playNote(freq, "sine", 0.6, i * 0.08, 0.12);
    });
  }

  // 2. Navigation sound (Soft transit chime)
  playNavigation() {
    this.playNote(196.00, "triangle", 0.18, 0, 0.06);
    this.playNote(293.66, "sine", 0.15, 0.06, 0.05);
  }

  // 3. Login sound (Double chime)
  playLogin() {
    this.playNote(523.25, "sine", 0.35, 0, 0.08);
    this.playNote(659.25, "sine", 0.5, 0.1, 0.1);
  }

  // 4. Click action sound (Clean pop/click)
  playClick() {
    this.playNote(440, "sine", 0.1, 0, 0.04);
  }

  // 5. Mic toggle sound
  playMic(on: boolean) {
    if (on) {
      this.playNote(587.33, "sine", 0.08, 0, 0.06);
      this.playNote(783.99, "sine", 0.12, 0.05, 0.06);
    } else {
      this.playNote(783.99, "sine", 0.08, 0, 0.06);
      this.playNote(587.33, "sine", 0.12, 0.05, 0.06);
    }
  }

  // 6. Success confirmation sound
  playSuccess() {
    this.playNote(523.25, "sine", 0.15, 0, 0.08);
    this.playNote(659.25, "sine", 0.3, 0.08, 0.08);
  }

  // 7. Notification chime sound
  playNotification() {
    this.playNote(587.33, "sine", 0.2, 0, 0.08);
    this.playNote(880.00, "sine", 0.4, 0.08, 0.08);
  }

  // 8. Error alert sound (Low tone buzz)
  playError() {
    this.playNote(220.00, "sawtooth", 0.25, 0, 0.1);
    this.playNote(180.00, "sawtooth", 0.35, 0.1, 0.1);
  }
}

export const sound = new SoundManager();
