import { useSyncExternalStore } from "react";

// Display preferences live under their own key, so the game save is never touched.
const KEY = "bookingit.theme";

export type ThemeName = "light" | "dark";
export type MotionPref = "auto" | "full" | "reduced";
export interface Prefs { theme: ThemeName; themeSet: boolean; contrast: boolean; motion: MotionPref }

const DEFAULTS: Prefs = { theme: "light", themeSet: false, contrast: false, motion: "auto" };

function read(): Prefs {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!t) return DEFAULTS;
    return {
      theme: t.themeSet && (t.theme === "dark" || t.theme === "light") ? t.theme : "light",
      themeSet: t.themeSet === true && (t.theme === "dark" || t.theme === "light"),
      contrast: t.contrast === true,
      motion: t.motion === "full" || t.motion === "reduced" ? t.motion : "auto",
    };
  } catch { return DEFAULTS; }
}

let prefs: Prefs = read();
const listeners = new Set<() => void>();
const mq = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

/** True when decorative animation should be skipped (the app's own setting wins over the device setting). */
export function motionReduced(): boolean {
  return document.documentElement.dataset.motion === "reduced";
}

function apply() {
  const d = document.documentElement;
  d.dataset.theme = prefs.theme;
  if (prefs.contrast) d.dataset.contrast = "high"; else delete d.dataset.contrast;
  d.dataset.motion = prefs.motion === "auto" ? (mq?.matches ? "reduced" : "full") : prefs.motion;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", prefs.contrast ? "#000000" : prefs.theme === "dark" ? "#09050f" : "#e9e0ff");
}

function set(next: Prefs) {
  prefs = next;
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* storage blocked: the choice lasts for this visit */ }
  apply();
  listeners.forEach((l) => l());
}

export const setTheme = (theme: ThemeName) => set({ ...prefs, theme, themeSet: true });
export const setContrast = (contrast: boolean) => set({ ...prefs, contrast });
export const setMotion = (motion: MotionPref) => set({ ...prefs, motion });

mq?.addEventListener?.("change", () => { if (prefs.motion === "auto") apply(); });
apply();

export const usePrefs = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => prefs);
