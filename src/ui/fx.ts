import { motionReduced } from "./theme";

// Small, capped particle bursts. Elements are created straight in the DOM and removed when their animation ends,
// so fast tapping never builds up work in React.
const MAX_LIVE = 28;
let live = 0;

export function burst(host: HTMLElement, x: number, y: number, count: number, colors: string[]) {
  if (motionReduced()) return;
  for (let i = 0; i < count && live < MAX_LIVE; i++) {
    const p = document.createElement("span");
    p.className = "particle";
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
    const dist = 50 + Math.random() * 70;
    p.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.cos(a) * dist).toFixed(0)}px;--dy:${(Math.sin(a) * dist).toFixed(0)}px;--rot:${Math.round((Math.random() - 0.5) * 540)}deg;--c:${colors[i % colors.length]}`;
    p.setAttribute("aria-hidden", "true");
    live++;
    const done = () => { if (p.isConnected) { p.remove(); live--; } };
    p.addEventListener("animationend", done);
    window.setTimeout(done, 1100);
    host.appendChild(p);
  }
}
