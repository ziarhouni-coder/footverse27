// Synthesized Web Audio API sound effects for crisp FootVerse 27 stadium feedback

class StadiumAudio {
  private ctx: AudioContext | null = null;
  public muted = false;
  public masterVolume = 0.85;
  public musicVolume = 0.4;
  public sfxVolume = 0.9;

  private get sfxGain(): number {
    return this.muted ? 0 : Math.max(0, Math.min(1, this.masterVolume * this.sfxVolume));
  }

  public applyVolumes(master: number, music: number, sfx: number, muted: boolean): void {
    this.masterVolume = Math.max(0, Math.min(1, master / 100));
    this.musicVolume = Math.max(0, Math.min(1, music / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfx / 100));
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.sfxGain <= 0.001 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public playKick(power = 0.6): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 135 + power * 55;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);

    gain.gain.setValueAtTime((0.24 + power * 0.14) * this.sfxGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playPost(power = 0.6): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [320, 485, 690];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'square' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.24);
      gain.gain.setValueAtTime((0.09 / (idx + 1)) * Math.max(0.4, power) * this.sfxGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  public playWall(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.055);
    gain.gain.setValueAtTime(0.09 * this.sfxGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playWhistle(kind: 'start' | 'end' = 'start'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bursts = kind === 'end' ? [0, 0.19, 0.38] : [0];
    const durations = kind === 'end' ? [0.14, 0.14, 0.42] : [0.32];

    bursts.forEach((offset, i) => {
      const dur = durations[i];
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2650, now + offset);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(34, now + offset);
      lfoGain.gain.setValueAtTime(90, now + offset);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.11 * this.sfxGain, now + offset + 0.025);
      gain.gain.setValueAtTime(0.09 * this.sfxGain, now + offset + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      lfo.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
      lfo.stop(now + offset + dur + 0.02);
    });
  }

  public playGoal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crowd roar swell (filtered noise)
    const bufferSize = ctx.sampleRate * 1.6;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.linearRampToValueAtTime(1250, now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(520, now + 1.55);
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24 * this.sfxGain, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.6);

    // Subtle celebration brass chord
    [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.04 + idx * 0.055);
      g.gain.setValueAtTime(0.001, now + 0.04 + idx * 0.055);
      g.gain.linearRampToValueAtTime(0.06, now + 0.09 + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68 + idx * 0.055);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.04 + idx * 0.055);
      osc.stop(now + 0.72 + idx * 0.055);
    });
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.03);
    gain.gain.setValueAtTime(0.05 * this.sfxGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }
}

export const sound = new StadiumAudio();
