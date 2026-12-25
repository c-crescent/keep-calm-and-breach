/* Plays the recordings listed in sounds.ts. Nothing here makes a sound of its own.

   effects ── (tone: dull while time is stopped) ─┐
   radio ──── (rough radio) ──────────────────────┴─ limiter ── effects volume ─┐
   rain, room, thunder ──────────────────────────────────────── background volume ─┼─ on or off ─ out
   music ──── (makes way for quiet sounds) ──────────────────── music volume ──────┘

   Rain and music go past the limiter, so no gunshot can duck them. Nothing in the game may touch the rain. */
import { store } from './dom.ts';
import { LOOPS, OPERATOR, SOUNDS, type Loop, type Take } from './sounds.ts';
import type { Heard } from './hearing.ts';
import { readVolumes, type Volumes } from './volumes.ts';

const sounds: Record<string, Take> = SOUNDS,
  loops: Record<string, Loop> = LOOPS;

// ---- Settings
export type Kind = Exclude<keyof Volumes, 'on'>;
export const levels = readVolumes(store.get('sound'));
const keep = () => store.set('sound', levels);
/** The music is mixed low, so its slider needs finer steps at the quiet end. */
const strength = (k: Kind) => (k === 'music' ? levels.music ** 2 : levels[k]);

// ---- The files. They download as soon as the page opens, and are unpacked once sound may start
const load = (file: string) =>
  location.protocol === 'file:'
    ? Promise.resolve(null)
    : fetch(import.meta.env.BASE_URL + 'audio/' + file)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null);
const files = new Map<string, Promise<ArrayBuffer | null>>(),
  ready = new Map<string, AudioBuffer>(),
  need = (f: string) => files.get(f) || files.set(f, load(f)).get(f)!;
need(loops.rain.file);
for (const s of Object.values(sounds)) s.files.forEach(need);
for (const l of Object.values(OPERATOR)) l.forEach(need);
for (const l of Object.values(loops)) need(l.file);
async function unpack(f: string) {
  if (ready.has(f)) return ready.get(f)!;
  const data = await need(f);
  if (!data) return null;
  try {
    const b = await A.decodeAudioData(data);
    ready.set(f, b);
    return b;
  } catch (e) {
    return null;
  }
}

// ---- The mixing desk. Set by start(), which waits for the first click or key: browsers allow no sound before that
let A: AudioContext,
  loudness: AudioParam,
  desk: Record<Kind, GainNode>,
  effects: GainNode,
  world: GainNode,
  tone: BiquadFilterNode,
  room: ConvolverNode,
  radio: AudioNode,
  behind: AudioNode,
  handset: GainNode,
  duck: GainNode,
  beds: Record<Weather, GainNode>;
const gain = (to: AudioNode, v = 1) => {
  const g = A.createGain();
  g.gain.value = v;
  g.connect(to);
  return g;
};
const filter = (to: AudioNode, type: BiquadFilterType, f: number, q = 0.7) => {
  const b = A.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  b.connect(to);
  return b;
};
const DULL = 900,
  CLEAR = 15000;
export function start() {
  if (A) {
    if (!here) listen();
    return;
  }
  if (!window.AudioContext) return;
  A = new AudioContext();
  const out = gain(A.destination, levels.on && here ? 1 : 0);
  loudness = out.gain;
  desk = {
    effects: gain(out, strength('effects')),
    background: gain(out, strength('background')),
    music: gain(out, strength('music')),
  };
  const limit = A.createDynamicsCompressor();
  limit.threshold.value = -10;
  limit.connect(desk.effects);
  effects = gain(limit);
  tone = filter(effects, 'lowpass', live ? CLEAR : DULL);
  world = gain(tone);
  room = A.createConvolver();
  room.buffer = echo();
  room.connect(gain(world, 0.3));
  // A rough radio, picked by ear: a thin voice, torn into coarse steps, with static behind it
  handset = gain(effects);
  const torn = A.createWaveShaper();
  torn.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.round(Math.tanh((i / 1024 - 1) * 9) * 14) / 14);
  torn.connect(filter(filter(gain(handset, 0.35), 'lowpass', 2300, 0.8), 'lowpass', 2300, 0.8));
  radio = filter(filter(torn, 'highpass', 520, 0.8), 'highpass', 520, 0.8);
  behind = filter(handset, 'highpass', 500, 0.8);
  duck = gain(desk.music);
  // One rainfall from start to end. Not turns, orders, floors, effects or music
  beds = { rain: gain(desk.background, 0), snow: gain(desk.background, 0) };
  void pour('rain', beds.rain, true);
  void pour('wind', beds.snow, true);
  void pour('room', gain(desk.background), true);
  sky();
  void tune();
  for (const f of files.keys()) void unpack(f);
  setInterval(idle, 4000);
  if (!here) A.suspend();
}
/** The echo of a furnished room: noise that dies away. It shapes the recordings and is never heard by itself. */
function echo() {
  const b = A.createBuffer(2, A.sampleRate * 0.9, A.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 5;
  }
  return b;
}
/** The weather belongs to the map. It changes only when another map opens, never during a mission. */
export type Weather = 'rain' | 'snow';
let outdoors: Weather = 'rain';
function sky() {
  for (const w of ['rain', 'snow'] as const) beds[w].gain.setTargetAtTime(w === outdoors ? 1 : 0, A.currentTime, 0.6);
}
export function weather(w: Weather = 'rain') {
  if (w === outdoors) return;
  outdoors = w;
  if (A) sky();
}
/** Starts a loop that joins up with itself. */
async function pour(name: string, to: AudioNode, anywhere = false, at = 0) {
  const l = loops[name],
    b = l && (await unpack(l.file));
  if (!b) return null;
  const s = A.createBufferSource(),
    g = gain(to, l.v);
  s.buffer = b;
  s.loop = true;
  s.loopStart = l.from;
  s.loopEnd = l.to;
  s.connect(g);
  s.start(at, l.from + (anywhere ? Math.random() * (l.to - l.from) : 0));
  return { s, g };
}

// ---- Sound only while the game has the player's attention: not in another tab, nor behind another window. It fades out,
// then the clock stops, so the rain carries on later from the very drop it stopped at.
const attention = () => !document.hidden && document.hasFocus();
let here = attention(),
  pause = 0;
const level = (s: number) => loudness.setTargetAtTime(levels.on && here ? 1 : 0, A.currentTime, s);
function listen() {
  const now = attention();
  if (now === here && !(now && A && A.state === 'suspended')) return;
  here = now;
  clearTimeout(pause);
  if (!A) return;
  if (here) A.resume().then(() => level(0.15));
  else {
    level(0.06);
    pause = window.setTimeout(() => A.suspend(), 350);
  }
}
for (const e of ['focus', 'blur', 'pageshow']) addEventListener(e, () => setTimeout(listen));
document.addEventListener('visibilitychange', listen);

// ---- One sound
/** Where a sound comes from, and how loud it is. dry: not in the building at all, such as a click on a button. */
export interface Place extends Partial<Heard> {
  v?: number;
  dry?: boolean;
  /** Part of the weather: as loud as the rain is set to. */
  sky?: boolean;
  /** The team's own noise: nothing to listen for, so the music carries on. */
  own?: boolean;
}
/** Every take but the last one played */
const last = new Map<string, string>();
function choose(name: string, l: string[]) {
  const have = l.filter((f) => ready.has(f)),
    fresh = have.filter((f) => f !== last.get(name)),
    f = (fresh.length ? fresh : have)[(Math.random() * (fresh.length || have.length)) | 0];
  if (f) last.set(name, f);
  return f && ready.get(f)!;
}
export function play(name: string, o: Place = {}) {
  const S = sounds[name];
  if (!A || !levels.on || !here || !S) return;
  const b = choose(name, S.files);
  if (!b) return;
  const s = A.createBufferSource(),
    p = A.createStereoPanner(),
    far = o.far || 0;
  p.pan.value = Math.max(-1, Math.min(1, o.x || 0)) * 0.8;
  p.connect(o.sky ? desk.background : o.dry ? effects : world);
  if (!o.dry && !o.sky) p.connect(room);
  s.buffer = b;
  if (!S.steady) s.playbackRate.value = 0.95 + Math.random() * 0.1;
  // Air and walls take the high notes first
  s.connect(
    filter(
      gain(p, (S.v ?? 1) * (o.v ?? 1) * (1 - far) ** 1.6),
      'lowpass',
      16000 * (1 - 0.7 * far) * 0.02 ** (o.muffle || 0),
    ),
  );
  s.start();
  if (S.quiet && !o.own) hush(b.duration);
  if (name === 'flash' || name === 'blast') deafen(name === 'flash' ? 2.6 : 1.8);
}
/** After a flashbang the world is dull for a while. */
let ring = 0;
function deafen(s: number) {
  if (A.currentTime < ring) return;
  ring = A.currentTime + s;
  tone.frequency.cancelScheduledValues(A.currentTime);
  tone.frequency.setTargetAtTime(280, A.currentTime + 0.25, 0.05);
  tone.frequency.setTargetAtTime(live ? CLEAR : DULL, A.currentTime + s * 0.6, 0.5);
}

// ---- Radio. One voice at a time: a click, the voice through a rough radio, a click
let talking = 0;
/** who picks the voice, so each officer keeps their own. kind is the event: the control room may have words for it. */
export function talk(who: string, kind = '') {
  if (!A || !levels.on || !here || A.currentTime < talking) return;
  const words = who === 'Control' && OPERATOR[kind] && choose('operator ' + kind, OPERATOR[kind]),
    voices = (sounds.mumble?.files || []).filter((f) => ready.has(f)),
    n = [...who].reduce((a, c) => a + c.charCodeAt(0), 0),
    b = words || (voices.length ? ready.get(voices[n % voices.length])! : null),
    t = A.currentTime + 0.01;
  play('key', { dry: true });
  if (!b) return;
  // Words play whole. A murmur is a different second or so of the same voice each time
  const len = words ? b.duration : Math.min(b.duration, 0.7 + Math.random() * 0.8),
    s = A.createBufferSource(),
    g = gain(radio, 0);
  s.buffer = b;
  if (!words) s.playbackRate.value = 0.94 + (n % 5) * 0.03;
  s.connect(g);
  // Every voice drives the radio equally hard. How loud it comes out is set behind it
  handset.gain.setValueAtTime(words ? 1 : (sounds.mumble.v ?? 1), t);
  g.gain.setValueAtTime(0, t + 0.12);
  g.gain.linearRampToValueAtTime(1, t + 0.13);
  g.gain.setValueAtTime(1, t + 0.12 + len - 0.06);
  g.gain.linearRampToValueAtTime(0, t + 0.12 + len);
  s.start(t + 0.12, words ? 0 : Math.random() * (b.duration - len), len);
  const noise = choose('static', sounds.static.files);
  if (noise) {
    const n = A.createBufferSource(),
      h = gain(behind, 0);
    n.buffer = noise;
    n.loop = true;
    n.connect(h);
    h.gain.setValueAtTime(sounds.static.v ?? 1, t + 0.06);
    h.gain.setValueAtTime(sounds.static.v ?? 1, t + 0.16 + len);
    h.gain.linearRampToValueAtTime(0, t + 0.22 + len);
    n.start(t + 0.06, Math.random() * 3, len + 0.18);
  }
  talking = t + len + 0.3;
  setTimeout(() => play('key', { dry: true }), (len + 0.14) * 1000);
}

// ---- Time stopped: the world sounds far away. Running: it snaps back
let live = false;
export function time(run: boolean) {
  live = run;
  if (!A) return;
  tone.frequency.cancelScheduledValues(A.currentTime);
  tone.frequency.setTargetAtTime(run ? CLEAR : DULL, A.currentTime, run ? 0.06 : 0.35);
  mix();
}

// ---- Music. A theme around the mission; during it a low layer, and a second one that comes up with danger
export type Cue = 'theme' | 'mission' | 'off';
let cue: Cue = 'off',
  heat = 0,
  calm = 0;
const layers: Record<string, GainNode> = {};
async function tune() {
  await Promise.all(['theme', 'low', 'high'].map((n) => loops[n] && unpack(loops[n].file)));
  // One piece in two layers: they start at the same moment, so that together they are the whole piece
  const at = A.currentTime + 0.1;
  for (const n of ['theme', 'low', 'high']) {
    if (!loops[n]) continue;
    layers[n] = gain(duck, 0);
    void pour(n, layers[n], false, at);
  }
  mix();
}
function mix() {
  if (!A) return;
  const to = (n: string, v: number, s: number) => layers[n]?.gain.setTargetAtTime(v, A.currentTime, s);
  to('theme', cue === 'theme' ? 1 : 0, 1.2);
  // Quieter while time runs, because that is when there is something to hear
  // Nor does it play over a club's own music
  const run = wanted.club ? 0 : live ? 0.5 : 1;
  to('low', cue === 'mission' ? run : 0, 1.5);
  to('high', cue === 'mission' ? run * heat : 0, heat > 0.5 ? 0.6 : 2.5);
}
export function setMusic(c: Cue) {
  cue = c;
  heat = 0;
  if (c !== 'mission') for (const name in wanted) void source(name, null);
  mix();
}
/** How tense things are, from tension.ts. It rises at once and settles slowly. */
export function danger(t: number) {
  clearTimeout(calm);
  if (t >= heat) heat = t;
  else calm = window.setTimeout(() => ((heat = t), mix()), 2500);
  mix();
}
/** The music makes way for something quiet. */
function hush(s: number) {
  const g = duck.gain,
    t = A.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(0.25, t, 0.04);
  g.setTargetAtTime(1, t + s + 0.4, 0.8);
}

// ---- Music and machines inside the building, such as a club's speakers. They play from a place, through walls and doors
const machines: Record<string, { g: GainNode; f: BiquadFilterNode; p: StereoPannerNode; s: AudioBufferSourceNode }> =
  {};
const wanted: Record<string, Heard | null> = {};
/** Plays a loop from sounds.ts at a place, moves it, or (with null) cuts it. */
export async function source(name: string, h: Heard | null) {
  if (!wanted[name] !== !h) {
    wanted[name] = h;
    mix();
  }
  wanted[name] = h;
  if (!A || !loops[name]) return;
  if (!machines[name] && h) {
    await unpack(loops[name].file);
    if (!wanted[name] || machines[name]) return source(name, wanted[name]);
    const p = A.createStereoPanner(),
      g = gain(p, 0),
      f = filter(g, 'lowpass', 400);
    p.connect(world);
    const q = await pour(name, f);
    if (!q) return;
    machines[name] = { g, f, p, s: q.s };
    h = wanted[name];
  }
  const m = machines[name],
    t = A.currentTime;
  if (!m) return;
  m.g.gain.setTargetAtTime(h ? (1 - h.far) ** (loops[name].carries ? 0.5 : 1.2) : 0, t, h ? 0.3 : 0.02);
  if (!h) return;
  m.f.frequency.setTargetAtTime(16000 * 0.02 ** h.muffle, t, 0.3);
  m.p.pan.setTargetAtTime(h.x * 0.6, t, 0.3);
}

// ---- Now and then, on its own
let outside = true,
  dread = false,
  beat = 0;
export function scene(isOutside: boolean, threat: boolean) {
  outside = isOutside;
  dread = threat;
}
function idle() {
  if (!here || !levels.on) return;
  beat++;
  if (dread) play('heart', { dry: true, v: 0.5 });
  if (outdoors === 'rain' && beat % 9 === 0 && Math.random() < 0.6)
    play('thunder', { sky: true, v: outside ? 0.5 : 0.25, muffle: outside ? 0 : 0.5, x: Math.random() * 2 - 1 });
}

// ---- The settings menu
export function toggle() {
  levels.on = !levels.on;
  keep();
  if (A) level(0.05);
}
/** Moving a slider up also switches the sound on. */
export function volume(kind: Kind, v: number) {
  levels[kind] = v;
  if (v) levels.on = true;
  keep();
  if (!A) return;
  desk[kind].gain.setTargetAtTime(strength(kind), A.currentTime, 0.05);
  level(0.05);
}
