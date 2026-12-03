import type { Mood } from "./moods";

// Generative ambient sound, made entirely with the Web Audio API: no audio files.
// A mood is a quiet drone, a room tone, optional textures (wind, rain, cicadas) and sparse random
// sounds (page turns, clock ticks, chimes, an owl, creaks, fire crackle). Moods crossfade into each other.

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(l: T[]): T => l[Math.floor(Math.random() * l.length)];

interface Group {
  out: GainNode;
  quiet: () => void; // stop making new sounds
  dispose: () => void; // stop and free everything
}

export class Ambient {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private analyser!: AnalyserNode;
  private group: Group | null = null;
  private mood: Mood | null = null;
  private white: AudioBuffer | null = null;
  private brown: AudioBuffer | null = null;
  private rushOn = false;
  private pulseTimer = 0;
  private hooked = false;
  private paused = false; // true while the tab is hidden: the once-a-second sync must not wake the sound
  playing = false;

  get moodId() { return this.mood?.id ?? null; }
  get state() { return this.ctx?.state ?? "none"; }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 4;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      master.connect(comp);
      comp.connect(ctx.destination);
      comp.connect(analyser);
      this.ctx = ctx; this.master = master; this.analyser = analyser;
      this.white = this.makeNoise(ctx, false);
      this.brown = this.makeNoise(ctx, true);
      return ctx;
    } catch { return null; }
  }

  private makeNoise(ctx: AudioContext, brown: boolean): AudioBuffer {
    const len = ctx.sampleRate * 6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  /** Start, or move to, a mood. Safe to call every second. */
  play(mood: Mood, volume: number, rush: boolean) {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === "suspended" && !this.paused) { void ctx.resume().catch(() => {}); this.hookGesture(); }
    this.master.gain.setTargetAtTime(Math.pow(volume, 2) * 0.9, ctx.currentTime, 0.25);
    if (this.mood?.id !== mood.id) {
      const old = this.group;
      this.mood = mood;
      this.group = this.build(ctx, mood);
      this.group.out.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
      if (old) {
        old.quiet();
        old.out.gain.setTargetAtTime(0, ctx.currentTime, 1.2);
        window.setTimeout(() => old.dispose(), 6000);
      }
    }
    this.playing = true;
    this.setRush(rush);
  }

  stop() {
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    this.setRush(false);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
    const g = this.group;
    this.group = null;
    this.mood = null;
    if (g) { g.quiet(); window.setTimeout(() => g.dispose(), 2000); }
  }

  /** Pause while the tab is hidden, and pick up again when it returns. */
  pause() { this.paused = true; void this.ctx?.suspend().catch(() => {}); }
  resume() { this.paused = false; if (this.playing) void this.ctx?.resume().catch(() => {}); }

  /** Browsers only start audio after a click or key press, so wait for the first one. */
  private hookGesture() {
    if (this.hooked) return;
    this.hooked = true;
    const go = () => { void this.ctx?.resume().catch(() => {}); };
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
  }

  /** The Reading Rush adds a gentle pulse of notes. */
  private setRush(on: boolean) {
    if (on === this.rushOn) return;
    this.rushOn = on;
    window.clearInterval(this.pulseTimer);
    if (!on) return;
    this.pulseTimer = window.setInterval(() => {
      const ctx = this.ctx, m = this.mood, g = this.group;
      if (!ctx || !m || !g || ctx.state !== "running") return;
      this.tone(ctx, g.out, hz(m.root + 12 + pick(m.scale)), "triangle", 0.045, 0.01, 0.4);
    }, 520);
  }

  /** The current loudness of the mix, 0 to 1. Used for the on-screen meter and by tests. */
  level(): number {
    if (!this.ctx || !this.playing || this.ctx.state !== "running") return 0;
    const buf = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    return Math.sqrt(sum / buf.length);
  }

  // ---------- small building blocks ----------
  private tone(ctx: AudioContext, dest: AudioNode, freq: number, type: OscillatorType, peak: number, attack: number, decay: number, filter?: number) {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    let node: AudioNode = o;
    if (filter) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filter; o.connect(f); node = f; }
    node.connect(g).connect(dest);
    o.start(t0);
    o.stop(t0 + attack + decay + 0.05);
  }

  private burst(ctx: AudioContext, dest: AudioNode, kind: BiquadFilterType, freq: number, q: number, peak: number, dur: number, delay = 0, sweepTo?: number) {
    if (!this.white) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.white;
    const f = ctx.createBiquadFilter();
    f.type = kind;
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.linearRampToValueAtTime(sweepTo, t0 + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t0, rand(0, 4), dur + 0.05);
  }

  // ---------- one mood ----------
  private build(ctx: AudioContext, mood: Mood): Group {
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master);
    const sources: AudioScheduledSourceNode[] = [];
    const cancels: (() => void)[] = [];
    let tock = false;
    const keep = <T extends AudioScheduledSourceNode>(n: T) => { n.start(); sources.push(n); return n; };
    const loopNoise = (buf: AudioBuffer) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s; };
    const lfo = (rate: number, depth: number, target: AudioParam) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = rate; g.gain.value = depth;
      o.connect(g).connect(target);
      keep(o);
    };

    // room tone: a very quiet, low hush
    const toneF = ctx.createBiquadFilter(); toneF.type = "lowpass"; toneF.frequency.value = 520;
    const toneG = ctx.createGain(); toneG.gain.value = mood.hush * 0.5;
    keep(loopNoise(this.brown!)).connect(toneF).connect(toneG).connect(out);

    // drone: a slow chord whose brightness drifts
    const droneF = ctx.createBiquadFilter(); droneF.type = "lowpass"; droneF.frequency.value = mood.warmth; droneF.Q.value = 0.7;
    const droneG = ctx.createGain(); droneG.gain.value = 0.11;
    droneF.connect(droneG).connect(out);
    mood.chord.forEach((n, i) => {
      for (const [type, detune] of [["sine", -6], ["triangle", 7]] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = hz(mood.root + n - (i === 0 ? 12 : 0));
        o.detune.value = detune;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.3 : 0.15;
        o.connect(g).connect(droneF);
        keep(o);
      }
    });
    lfo(0.06, mood.warmth * 0.25, droneF.frequency);
    lfo(0.04, 0.035, droneG.gain);

    // textures
    const { rain, wind, shimmer } = mood.beds;
    if (rain) {
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 5200; f.Q.value = 0.5;
      const g = ctx.createGain(); g.gain.value = rain * 0.07;
      keep(loopNoise(this.white!)).connect(f).connect(g).connect(out);
      lfo(0.3, rain * 0.012, g.gain);
    }
    if (wind) {
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 1.4;
      const g = ctx.createGain(); g.gain.value = wind * 0.1;
      keep(loopNoise(this.brown!)).connect(f).connect(g).connect(out);
      lfo(0.07, 260, f.frequency);
      lfo(0.05, wind * 0.04, g.gain);
    }
    if (shimmer) {
      const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 6500;
      const g = ctx.createGain(); g.gain.value = shimmer * 0.02;
      keep(loopNoise(this.white!)).connect(f).connect(g).connect(out);
      lfo(38, shimmer * 0.018, g.gain); // the buzzing flutter of cicadas
    }

    // sparse sounds
    const e = mood.events;
    const sounds: Record<keyof typeof e, () => void> = {
      chime: () => {
        const f = hz(mood.root + 24 + pick(mood.scale));
        for (const [m, v] of [[1, 0.06], [2.01, 0.025], [3.98, 0.012]] as const) this.tone(ctx, out, f * m, "sine", v, 0.005, 2.6);
      },
      pluck: () => this.tone(ctx, out, hz(mood.root + 12 + pick(mood.scale)), "triangle", 0.07, 0.01, 1.1, 2600),
      pageTurn: () => this.burst(ctx, out, "bandpass", rand(1500, 2100), 0.8, 0.07, 0.2),
      clock: () => { tock = !tock; this.tone(ctx, out, tock ? 760 : 1000, "sine", 0.05, 0.001, 0.05); },
      owl: () => {
        const f = hz(mood.root + 19);
        this.tone(ctx, out, f, "sine", 0.09, 0.08, 0.45, 900);
        window.setTimeout(() => this.tone(ctx, out, f * 0.93, "sine", 0.09, 0.08, 0.5, 900), 650);
      },
      creak: () => {
        const t0 = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(hz(mood.root + 12), t0);
        o.frequency.exponentialRampToValueAtTime(hz(mood.root + 12) * 0.7, t0 + 0.9);
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; f.Q.value = 6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.035, t0 + 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
        o.connect(f).connect(g).connect(out);
        o.start(t0); o.stop(t0 + 1);
      },
      whisper: () => this.burst(ctx, out, "bandpass", 900, 6, 0.05, 1.4, 0, 1500),
      crackle: () => this.burst(ctx, out, "highpass", rand(1800, 3200), 0.7, rand(0.02, 0.06), rand(0.015, 0.04)),
      scratch: () => { for (let i = 0; i < 3; i++) this.burst(ctx, out, "bandpass", 3500, 2, 0.04, 0.05, i * 0.09); },
    };
    for (const key of Object.keys(e) as (keyof typeof e)[]) {
      const rate = e[key];
      if (!rate) continue;
      let id = 0;
      const loop = () => {
        if (ctx.state === "running") sounds[key]();
        id = window.setTimeout(loop, Math.max(350, -Math.log(1 - Math.random()) * (60000 / rate)));
      };
      id = window.setTimeout(loop, rand(800, 3500));
      cancels.push(() => window.clearTimeout(id));
    }

    return {
      out,
      quiet: () => { cancels.forEach((c) => c()); },
      dispose: () => {
        cancels.forEach((c) => c());
        for (const s of sources) { try { s.stop(); } catch { /* already stopped */ } }
        out.disconnect();
      },
    };
  }
}

export const ambient = new Ambient();
