// Tiny sound effects made with the Web Audio API, so the game needs no audio files.
export type Sfx = "click" | "buy" | "crate" | "jackpot" | "code" | "error" | "achieve";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch { return null; }
}

function note(freq: number, start: number, dur: number, type: OscillatorType = "triangle", vol = 0.12) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function play(kind: Sfx) {
  switch (kind) {
    case "click": note(520 + Math.random() * 80, 0, 0.07, "triangle", 0.07); break;
    case "buy": note(520, 0, 0.09); note(780, 0.07, 0.12); break;
    case "crate": [392, 494, 587, 784].forEach((f, i) => note(f, i * 0.08, 0.16)); break;
    case "jackpot": [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.09, 0.28, "square", 0.08)); break;
    case "code": note(660, 0, 0.1); note(880, 0.09, 0.1); note(1320, 0.18, 0.2); break;
    case "achieve": note(587, 0, 0.12); note(784, 0.1, 0.12); note(988, 0.2, 0.22); break;
    case "error": note(160, 0, 0.18, "sawtooth", 0.07); break;
  }
}
