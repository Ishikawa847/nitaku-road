// 効果音はすべてその場で合成する（音声ファイルは使わない）
export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;

  /** ブラウザの制限のため、最初のクリックやキー操作の中で呼ぶ */
  unlock(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.out = this.ctx.createGain();
      this.out.gain.value = this.muted ? 0 : 0.5;
      this.out.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume().catch(() => {});
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.01);
  }

  private tone(type: OscillatorType, from: number, to: number, at: number, len: number, vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  private hiss(freq: number, at: number, len: number, vol: number, type: BiquadFilterType = 'lowpass'): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noise;
    s.loop = true;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t);
    s.stop(t + len);
  }

  step(): void {
    this.hiss(900, 0, 0.05, 0.09, 'bandpass');
  }
  move(): void {
    this.tone('triangle', 420, 640, 0, 0.09, 0.16);
  }
  tick(): void {
    this.tone('square', 880, 880, 0, 0.07, 0.08);
  }
  start(): void {
    [392, 523, 659].forEach((f, i) => this.tone('triangle', f, f, i * 0.09, 0.2, 0.25));
  }
  pass(n: number): void {
    const k = 2 ** (n / 12);
    [523, 659, 784].forEach((f, i) => this.tone('triangle', f * k, f * k, i * 0.075, 0.28, 0.28));
  }
  wrong(): void {
    this.tone('sawtooth', 220, 140, 0, 0.35, 0.18);
  }
  collapse(): void {
    this.hiss(320, 0, 1.5, 0.9);
    this.hiss(1400, 0.05, 0.5, 0.3);
    this.tone('sine', 110, 36, 0, 0.9, 0.7);
    // 鶏の悲鳴
    for (let i = 0; i < 4; i++) this.tone('sawtooth', 760 + i * 60, 1250 - i * 90, 0.12 + i * 0.19, 0.15, 0.12);
  }
  clear(): void {
    [523, 523, 523, 698, 880, 1047].forEach((f, i) => this.tone('triangle', f, f, [0, 0.13, 0.26, 0.39, 0.6, 0.81][i]!, i === 5 ? 0.9 : 0.24, 0.3));
  }
}
