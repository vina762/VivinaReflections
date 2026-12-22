// Gentle optional Web Audio ambient drone used strictly when a visitor clicks Play on a sample episode
// without an uploaded audio URL yet. Always respects user gesture and cleans up cleanly on stop.

class GentlePreviewTone {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];

  start(): void {
    this.stop();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 1.2);
    gain.connect(ctx.destination);

    // Warm soft F major-like fifth chord (quiet contemplative ambient bed)
    const freqs = [174.61, 261.63, 329.63];
    const oscs = freqs.map((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.connect(gain);
      osc.start();
      return osc;
    });

    this.ctx = ctx;
    this.gain = gain;
    this.oscillators = oscs;
  }

  stop(): void {
    if (this.gain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.gain.gain.cancelScheduledValues(now);
        this.gain.gain.setValueAtTime(Math.max(this.gain.gain.value, 0.0001), now);
        this.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // Ignore teardown race
      }
    }
    const oscsToStop = this.oscillators;
    const ctxToClose = this.ctx;
    this.oscillators = [];
    this.gain = null;
    this.ctx = null;

    window.setTimeout(() => {
      oscsToStop.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Already stopped
        }
      });
      if (ctxToClose && ctxToClose.state !== 'closed') {
        ctxToClose.close().catch(() => {});
      }
    }, 300);
  }
}

export const previewTone = new GentlePreviewTone();

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
