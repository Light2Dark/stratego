import air from "./samples/air.wav";
import bronze from "./samples/bronze.mp3";
import cannon from "./samples/cannon.mp3";
import rush from "./samples/rush.mp3";
import stone from "./samples/stone.wav";
import touch from "./samples/touch.wav";

const samples = { air, bronze, cannon, rush, stone, touch };
type Sample = keyof typeof samples;

function hit(sample: Sample, gain: number, rate = 1, delayMs = 0) {
  return { sample, gain, rate, delayMs };
}

const cues = {
  ui: [hit("air", 0.075, 1.45), hit("touch", 0.12, 1.12, 110)],
  select: [hit("touch", 0.15, 1.23)],
  place: [hit("stone", 0.22), hit("touch", 0.1, 0.87)],
  move: [hit("air", 0.08, 1.65), hit("stone", 0.22, 1.06, 122), hit("touch", 0.095, 0.94, 122)],
  formation: [hit("rush", 0.115, 1.42), hit("stone", 0.22, 0.86, 215)],
  start: [hit("rush", 0.2), hit("bronze", 0.065, 0.93, 155)],
  // The counters lift for 220 ms and the defeated counter fades at 920 ms.
  combat: [
    hit("rush", 0.17, 1.46),
    hit("stone", 0.32, 0.78, 205),
    hit("touch", 0.18, 0.72, 205),
    hit("bronze", 0.068, 1.52, 140),
    hit("touch", 0.14, 0.9, 920),
  ],
  bomb: [hit("air", 0.14, 1.14), hit("cannon", 0.34, 0.94, 205), hit("stone", 0.16, 0.75, 920)],
  win: [hit("rush", 0.18, 1.18), hit("bronze", 0.115, 1.24, 85)],
  lose: [hit("stone", 0.22, 0.72), hit("bronze", 0.08, 0.68)],
};
type SfxKind = keyof typeof cues;

let context: AudioContext | undefined;
const buffers = new Map<Sample, Promise<AudioBuffer>>();
const active = new Set<AudioBufferSourceNode>();
let generation = 0;
let muted = false;

function load(ac: AudioContext, sample: Sample) {
  const cached = buffers.get(sample);
  if (cached) return cached;
  const buffer = fetch(samples[sample])
    .then((response) => response.arrayBuffer())
    .then((data) => ac.decodeAudioData(data));
  buffers.set(sample, buffer);
  void buffer.catch(() => buffers.delete(sample));
  return buffer;
}

export function stopSfx(): void {
  generation++;
  for (const source of active) source.stop();
  active.clear();
}

export function setMuted(next: boolean): void {
  muted = next;
  if (muted) stopSfx();
}

export function isMuted(): boolean {
  return muted;
}

async function play(kind: SfxKind) {
  const browser: { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext } =
    window;
  const Audio = browser.AudioContext ?? browser.webkitAudioContext;
  if (!Audio) return;
  if (!context) {
    context = new Audio();
    for (const sample of Object.keys(samples) as Sample[]) void load(context, sample);
  }
  const ac = context;
  const token = generation;
  const requested = performance.now();
  if (ac.state === "suspended") await ac.resume();
  const layers = await Promise.all(
    cues[kind].map(async (layer) => ({
      ...layer,
      buffer: await load(ac, layer.sample),
    })),
  );
  if (token !== generation || performance.now() - requested > 200) return;

  const variation =
    kind === "select" || kind === "place" || kind === "move" ? 0.95 + Math.random() * 0.1 : 1;
  const start = ac.currentTime;
  for (const layer of layers) {
    const source = ac.createBufferSource();
    const level = ac.createGain();
    source.buffer = layer.buffer;
    source.playbackRate.value = layer.rate * variation;
    level.gain.value = layer.gain;
    source.connect(level).connect(ac.destination);
    source.onended = () => active.delete(source);
    source.start(start + layer.delayMs / 1000);
    active.add(source);
  }
}

export function playSfx(kind: SfxKind): void {
  if (muted || typeof window === "undefined") return;
  void play(kind).catch(() => {
    // Gameplay remains available when the browser blocks audio or a sample fails.
  });
}
