export const options = {
  region: ["翡翠湖", "金秋谷", "雪松岭"],
  time: ["晴昼", "暮色", "星夜"],
  weather: ["晴朗", "薄雾", "降雨"],
  car: ["霞橙 GT", "冰蓝旅行车", "奶油跑车"],
  mode: ["自由驾驶", "1 km 计时"],
  view: ["追尾", "远景", "引擎盖"],
};
export type Key = keyof typeof options;
export type Config = Record<Key, number> & { seed: string; v?: 2 };
export function parse(query: string) {
  const p = new URLSearchParams(query);
  const c = { seed: p.get("seed")?.trim().slice(0, 32) || "Sierra" } as Config;
  // Existing full links and local saves keep their original curves and keys.
  if (p.get("v") === "2" || !p.has("region") || !p.has("seed")) c.v = 2;
  for (const k of Object.keys(options) as Key[]) {
    const n = Number(p.get(k));
    c[k] = Number.isInteger(n) && options[k][n] ? n : 0;
  }
  return c;
}
export function encode(c: Config) {
  return new URLSearchParams(
    Object.entries(c).map(([k, v]) => [k, String(v)]),
  ).toString();
}
export function hash(s: string) {
  let h = 17;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function rng(n: number) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export function road(seed: string, version: 1 | 2 = 2) {
  // Include both UTF-16 units of supplementary characters in new routes.
  let code = 17;
  for (let i = 0; i < seed.length; i++)
    code = Math.imul(code ^ seed.charCodeAt(i), 16777619);
  const phase = rng(code);
  const classic = version === 1 || seed === "Sierra";
  const a = classic ? (hash(seed) % 628) / 100 : phase() * Math.PI * 2;
  const b = classic ? a * 3 : phase() * Math.PI * 2;
  const x = (s: number) =>
    28 * Math.sin(s / 96 + a) +
    10 * Math.cos(s / 49 + b) +
    37 * Math.sin(s / 189 - b);
  const y = (s: number) =>
    3 * Math.sin(s / 100 + b) + 1.7 * Math.sin(s / 51 + a) + 5;
  const slope = (s: number) => (x(s + 0.25) - x(s - 0.25)) * 2;
  // One-metre samples invert horizontal arc length for the timed route.
  const stations = [0];
  function station(distance: number) {
    const d = Math.min(1000, Math.max(0, distance));
    while (stations.length <= Math.ceil(d)) {
      const prev = stations[stations.length - 1];
      stations.push(prev + 1 / Math.hypot(1, slope(prev + 0.5)));
    }
    const index = Math.floor(d);
    return (
      stations[index] + (stations[Math.ceil(d)] - stations[index]) * (d - index)
    );
  }
  return { x, y, slope, station };
}
export type Road = ReturnType<typeof road>;
export const step = 1 / 60,
  length = 96;
export class WindowPool<T> {
  items = new Map<number, T>();
  create: (n: number) => T;
  release: (o: T) => void;
  constructor(create: (n: number) => T, release: (o: T) => void) {
    this.create = create;
    this.release = release;
  }
  update(s: number) {
    const i = Math.floor(s / length);
    for (const [n, o] of this.items)
      if (n < i - 2 || n > i + 6) {
        this.release(o);
        this.items.delete(n);
      }
    for (let n = i - 2; n <= i + 6; n++)
      if (!this.items.has(n)) this.items.set(n, this.create(n));
  }
  clear() {
    this.items.forEach(this.release);
    this.items.clear();
  }
}
export function bestKey(c: Config) {
  return "best:" + encode({ ...c, view: 0 });
}
export class HeldKeys extends Set<string> {
  private sources = new Map<string, string>();
  press(source: string, key: string) {
    this.sources.set(source, key);
    this.add(key);
  }
  release(source: string) {
    const key = this.sources.get(source);
    this.sources.delete(source);
    if (key && ![...this.sources.values()].includes(key)) this.delete(key);
  }
  clear() {
    this.sources.clear();
    super.clear();
  }
}
export function start() {
  return {
    trail: [] as { x: number; s: number }[],
    s: 0,
    d: 0,
    v: 0,
    lane: 1.7,
    angle: 0,
    steer: 0,
    throttle: 0,
    braking: false,
    elapsed: 0,
    frames: 0,
    auto: false,
    paused: false,
    done: false,
  };
}
export type State = ReturnType<typeof start>;
export function speedReadout(v: number) {
  const kmh = v * 3.6;
  return kmh <= 0
    ? "0"
    : kmh < 0.1
      ? "<0.1"
      : kmh < 1
        ? kmh.toFixed(1)
        : String(Math.round(kmh));
}
export function heading(t: State, r: Road) {
  return Math.atan(r.slope(t.s)) + t.angle * 0.61;
}
export function tick(t: State, keys: Set<string>, r: Road, c: Config) {
  if (t.paused || t.done) return;
  const gas = keys.has("KeyW"),
    brake = keys.has("KeyS"),
    hand = keys.has("Space"),
    turn = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  if (gas || brake || hand || turn || c.mode) t.auto = false;
  const off = Math.abs(t.lane) > 4.5;
  const max = [48, 40, 54][c.car];
  const accel = t.auto
    ? (25 - t.v) * 1.6
    : hand
      ? -24
      : brake
        ? -16
        : gas
          ? 9 * (1 - t.v / max)
          : -1.8;
  t.v = Math.max(
    0,
    Math.min(max, t.v + step * (accel - (off ? t.v * 0.95 : 0))),
  );
  // Road-relative steering assistance weakens at high speed in time trials.
  const drift = c.mode
    ? (r.slope(t.s + 6) - r.slope(t.s - 6)) * t.v * 0.024
    : 0;
  const aim = t.auto
    ? Math.atan((1.7 - t.lane) * 0.14)
    : turn * (hand ? 0.7 : 0.39) - drift;
  t.throttle = t.auto
    ? Math.min(1, Math.max(0, accel / 9))
    : gas && !brake && !hand
      ? 1
      : 0;
  t.braking = hand || brake;
  t.steer = aim;
  // Steering can pivot a wheel at rest. Only travel can rotate the chassis.
  const response =
    Math.min(1, t.v / 4) * step * (hand ? 2 : c.weather === 2 ? 4 : 6);
  if (t.v > 0) t.angle += (aim - t.angle) * response;
  if (!t.v && !t.elapsed) return;
  sampleTrail(t, r);
  const ds = t.v * step * Math.cos(t.angle);
  t.d += ds;
  t.s = c.mode ? r.station(t.d) : t.s + ds / Math.hypot(1, r.slope(t.s));
  t.lane = Math.max(
    -5.3,
    Math.min(5.3, t.lane + t.v * step * Math.sin(t.angle)),
  );
  t.elapsed = ++t.frames / 60;
  if (c.mode && t.d >= 1000) {
    t.d = 1000;
    t.throttle = 0;
    t.done = true;
    t.v = 0;
  }
}

// Sample actual positions independently of the UI frame rate.
export function sampleTrail(t: State, r: Road) {
  const last = t.trail.at(-1);
  if (last && t.s - last.s < 2) return;
  t.trail.push({ s: t.s, x: r.x(t.s) + t.lane });
  if (t.trail.length > 48) t.trail.shift();
}
