// Web Audio API synthesizer for mobile audio unlock, realistic phone ringtone,
// and festive jingle-bell connect chime without external MP3 assets.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private ringInterval: number | null = null;
  private activeNodes: Set<AudioNode> = new Set();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  /**
   * Must be called synchronously inside the "Call Santa" button onClick handler
   * to unlock mobile Chrome and iOS Safari audio autoplay policies.
   */
  unlockOnUserGesture(): void {
    try {
      const ctx = this.ensureContext();
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        // Play an inaudible 1-sample buffer to unlock Web Audio on iOS Safari
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const silent = new SpeechSynthesisUtterance('');
        silent.volume = 0;
        silent.rate = 1;
        window.speechSynthesis.speak(silent);
      }
    } catch {
      // Ignore audio unlock errors on restricted headless browsers
    }
  }

  private playRingBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const scheduleTone = (startOffset: number, duration: number) => {
      const gain = ctx.createGain();
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();

      oscA.type = 'sine';
      oscB.type = 'sine';
      // Classic warm ringback cadence (440 Hz + 480 Hz)
      oscA.frequency.setValueAtTime(440, now + startOffset);
      oscB.frequency.setValueAtTime(480, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.08, now + startOffset + 0.03);
      gain.gain.setValueAtTime(0.08, now + startOffset + duration - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(ctx.destination);

      this.activeNodes.add(oscA);
      this.activeNodes.add(oscB);
      this.activeNodes.add(gain);

      oscA.start(now + startOffset);
      oscB.start(now + startOffset);
      oscA.stop(now + startOffset + duration + 0.02);
      oscB.stop(now + startOffset + duration + 0.02);

      oscA.onended = () => {
        this.activeNodes.delete(oscA);
        this.activeNodes.delete(oscB);
        this.activeNodes.delete(gain);
      };
    };

    // Double-pulse phone ring cadence inside 2.5s window
    scheduleTone(0.02, 0.42);
    scheduleTone(0.62, 0.42);
  }

  startRingtone(): void {
    this.stopRingtone();
    this.playRingBurst();
    this.ringInterval = window.setInterval(() => {
      this.playRingBurst();
    }, 1700);
  }

  stopRingtone(): void {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    this.stopActiveNodes();
  }

  playJingleConnectChime(): void {
    this.stopRingtone();
    try {
      navigator.vibrate?.([80, 40, 80]);
    } catch {
      // Ignore if vibrate API unsupported
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    // Soft festive jingle-bell notes: E5, G5, C6
    const notes = [
      { freq: 659.25, delay: 0.0, dur: 0.35 },
      { freq: 783.99, delay: 0.11, dur: 0.38 },
      { freq: 1046.5, delay: 0.22, dur: 0.65 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delay);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(note.freq * 2, now + note.delay);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.18, now + note.delay);

      gain.gain.setValueAtTime(0.0001, now + note.delay);
      gain.gain.exponentialRampToValueAtTime(0.11, now + note.delay + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.delay + note.dur);

      osc.connect(gain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(ctx.destination);

      this.activeNodes.add(osc);
      this.activeNodes.add(harmonic);
      this.activeNodes.add(gain);

      osc.start(now + note.delay);
      harmonic.start(now + note.delay);
      osc.stop(now + note.delay + note.dur + 0.03);
      harmonic.stop(now + note.delay + note.dur + 0.03);

      osc.onended = () => {
        this.activeNodes.delete(osc);
        this.activeNodes.delete(harmonic);
        this.activeNodes.delete(gain);
      };
    }
  }

  private stopActiveNodes(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Node already stopped
      }
    }
    this.activeNodes.clear();
  }

  stopAll(): void {
    this.stopRingtone();
  }
}

export const audioEngine = new AudioEngine();
