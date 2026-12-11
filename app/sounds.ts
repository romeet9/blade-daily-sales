import { getPrefs } from "./settingsStore";

/* Interface sounds, synthesized with Web Audio (no files).
   One family: every sound = a tiny filtered-noise "click" (the physical feel) + a short soft sine tone.
   What changes per action is the tone's pitch and contour, so related actions sound related:
     press    tap · nav · tab                 (single tick; nav lower, tab crisper)
     reveal   open ↑ · close ↓                (short glide up / down)
     choose   select · toggleOn ↑ · toggleOff ↓
     outcome  confirm (two-note chime) · deny (low dull thud)
   Peak level stays low; Settings → General → Sound turns it off or quieter. */

export type Sound = "tap" | "nav" | "tab" | "open" | "close" | "select" | "toggleOn" | "toggleOff" | "confirm" | "deny";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let last = 0;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** The shared "click": 8–14 ms of band-passed noise. */
function click(out: AudioNode, at: number, freq: number, level: number, dur = 0.01) {
  const c = ctx!;
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = 1.4;
  const g = c.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(bp).connect(g).connect(out);
  src.start(at);
  src.stop(at + dur + 0.01);
}

/** The shared tone: sine (or triangle) gliding f1 → f2, 2 ms attack, exponential decay. */
function tone(out: AudioNode, at: number, f1: number, f2: number, dur: number, level: number, type: OscillatorType = "sine") {
  const c = ctx!;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f1, at);
  o.frequency.exponentialRampToValueAtTime(f2, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

export function play(s: Sound) {
  const p = getPrefs();
  if (!p.sounds || typeof window === "undefined") return;
  const now = performance.now();
  if (now - last < 35) return; // one sound per gesture
  last = now;
  if (process.env.NODE_ENV !== "production") document.documentElement.dataset.lastSound = s; // for tests
  const c = audio();
  const out = c.createGain();
  out.gain.value = p.soundVolume === "quiet" ? 0.05 : 0.1;
  out.connect(c.destination);
  const t = c.currentTime + 0.005;
  switch (s) {
    case "tap": click(out, t, 3200, 0.5); tone(out, t, 1250, 1000, 0.03, 0.35); break;
    case "nav": click(out, t, 2600, 0.45); tone(out, t, 880, 660, 0.045, 0.35); break;
    case "tab": click(out, t, 4200, 0.4); tone(out, t, 1500, 1400, 0.025, 0.25, "triangle"); break;
    case "open": click(out, t, 3000, 0.35); tone(out, t, 520, 820, 0.06, 0.3); break;
    case "close": click(out, t, 2400, 0.3); tone(out, t, 820, 520, 0.05, 0.25); break;
    case "select": click(out, t, 3600, 0.4); tone(out, t, 1320, 1320, 0.025, 0.25); tone(out, t + 0.035, 1760, 1760, 0.03, 0.22); break;
    case "toggleOn": click(out, t, 3400, 0.45); tone(out, t, 660, 990, 0.05, 0.3); break;
    case "toggleOff": click(out, t, 2600, 0.4); tone(out, t, 990, 660, 0.05, 0.28); break;
    case "confirm": click(out, t, 3200, 0.45); tone(out, t, 1046.5, 1046.5, 0.12, 0.28); tone(out, t + 0.06, 1568, 1568, 0.18, 0.24); break;
    case "deny": click(out, t, 900, 0.5, 0.014); tone(out, t, 220, 170, 0.08, 0.35); break;
  }
}

/** Decide which sound a press on `el` should make. */
function classify(el: Element): Sound | null {
  const hit = el.closest("button, a, [role=button], [role=tab], [role=option], [role=switch], [role=menuitem], .lm-item, .wtab, .po-row, .jd-row, .nav-item, label.search");
  if (!hit || hit.matches("[data-sound-preview]")) return null;
  if (hit.matches("label.search, input, textarea")) return null;
  if (hit.matches(":disabled, [aria-disabled=true]")) return "deny";
  if (hit.matches("[role=switch]")) return hit.getAttribute("aria-checked") === "true" ? "toggleOff" : "toggleOn";
  if (hit.matches(".lm-item, [role=option], [role=menuitem]")) return "select";
  if (hit.hasAttribute("aria-haspopup") || (hit.hasAttribute("aria-expanded") && !hit.matches("[role=tab]"))) return hit.getAttribute("aria-expanded") === "true" ? "close" : "open";
  if (hit.matches(".btn.primary")) return "confirm";
  if (hit.matches(".wtab, .vtab, [role=tab]")) return "tab";
  if (hit.hasAttribute("aria-expanded")) return hit.getAttribute("aria-expanded") === "true" ? "close" : "open";
  if (hit.matches(".st-close, .wtab-x, .fclear, [aria-label^='Close'], [aria-label^='Hide']")) return "close";
  if (hit.matches(".po-row, .nav-item, .crumb, .jd-link, .jd-link-btn, .jd-group")) return "nav";
  return "tap";
}

/** One listener for the whole app. Pointer-down, not click, so the sound lands with the finger. */
export function installSounds() {
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const s = classify(e.target as Element);
    if (s) play(s);
  };
  document.addEventListener("pointerdown", onDown, true);
  return () => document.removeEventListener("pointerdown", onDown, true);
}
