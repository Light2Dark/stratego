type SfxKind = "select" | "place" | "move" | "combat" | "win" | "lose" | "ui";

type AudioContextCtor = new () => AudioContext;

let ctx: AudioContext | null = null;
let muted = false;
let audioUnavailable = false;

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  const candidates: unknown[] = [win.AudioContext, win.webkitAudioContext];
  for (const candidate of candidates) {
    if (typeof candidate === "function") return candidate as AudioContextCtor;
  }
  return null;
}

function audio(): AudioContext | null {
  if (muted || audioUnavailable) return null;
  try {
    const AC = resolveAudioContextCtor();
    if (!AC) {
      audioUnavailable = true;
      return null;
    }
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    audioUnavailable = true;
    ctx = null;
    return null;
  }
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gain = 0.08,
  when = 0,
): void {
  try {
    const ac = audio();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Skip this tone only — do not latch audioUnavailable.
  }
}

export function setMuted(next: boolean): void {
  muted = next;
}

export function isMuted(): boolean {
  return muted;
}

export function playSfx(kind: SfxKind): void {
  switch (kind) {
    case "select":
      tone(520, 0.06, "triangle", 0.05);
      break;
    case "place":
      tone(280, 0.08, "sine", 0.07);
      tone(360, 0.06, "triangle", 0.04, 0.04);
      break;
    case "move":
      tone(220, 0.08, "sine", 0.055);
      tone(160, 0.1, "triangle", 0.035, 0.05);
      break;
    case "combat":
      tone(85, 0.16, "sawtooth", 0.1);
      tone(150, 0.12, "square", 0.055, 0.035);
      tone(55, 0.26, "triangle", 0.08, 0.07);
      tone(320, 0.06, "triangle", 0.03, 0.14);
      break;
    case "win":
      tone(440, 0.12, "triangle", 0.07);
      tone(554, 0.14, "triangle", 0.07, 0.1);
      tone(659, 0.2, "triangle", 0.08, 0.2);
      break;
    case "lose":
      tone(220, 0.2, "sine", 0.07);
      tone(165, 0.28, "triangle", 0.06, 0.12);
      break;
    case "ui":
      tone(600, 0.04, "sine", 0.04);
      break;
  }
}
