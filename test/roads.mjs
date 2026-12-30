import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  parse,
  encode,
  road,
  tick,
  WindowPool,
  length,
} from "../src/core.ts";
import { chunk } from "../src/world.ts";
import { vehicle } from "../src/car.ts";
import * as T from "three";
const c = parse(""),
  r = road(c.seed);
test("config restore and invalid fallback", () => {
  const x = parse("seed=青椒&region=2&weather=1&mode=1&car=1&view=2&time=2");
  assert.deepEqual(parse(encode(x)), x);
  assert.deepEqual(parse("region=-1&view=x&mode=3"), c);
});
test("seed reproduces terrain geometry, other seeds vary", () => {
  const make = () =>
    chunk(1, r, c, new T.MeshBasicMaterial()).geometry.attributes.position
      .array;
  assert.deepEqual(make(), make());
  assert.notEqual(r.x(10), road("other").x(10));
});
test("adjacent chunk road and terrain vertices coincide", () => {
  function seam(n, z) {
    const p = chunk(n, r, c, new T.MeshBasicMaterial()).geometry.attributes
      .position;
    const set = new Set();
    for (let i = 0; i < p.count; i++)
      if (p.getZ(i) === z) set.add(p.getX(i) + "," + p.getY(i));
    return set;
  }
  const a = seam(0, -length),
    b = seam(1, 0);
  assert.ok(a.size > 20);
  for (const v of a) assert.ok(b.has(v));
});
test("10000 chunk transitions, each resource released exactly once", () => {
  const live = new Set();
  const w = new WindowPool(
    (n) => {
      const item = { n };
      live.add(item);
      return item;
    },
    (item) => assert.ok(live.delete(item)),
  );
  for (let i = 0; i < 10000; i++) {
    w.update(i * length);
    assert.equal(live.size, 9);
  }
  w.update(0);
  w.clear();
  assert.equal(live.size, 0);
});
test("vehicles contain finite geometry and four wheels", () => {
  for (let i = 0; i < 3; i++) {
    const { car, wheels } = vehicle(i);
    assert.equal(wheels.length, 4);
    car.traverse((o) => {
      if (o.geometry)
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    });
  }
});
test("accelerate, turn, handbrake and pause", () => {
  const t = start();
  for (let i = 0; i < 60; i++) tick(t, new Set(["KeyW", "KeyA"]), r, c);
  assert.ok(t.lane < 1.7 && t.v > 0);
  const v = t.v;
  tick(t, new Set(["Space"]), r, c);
  assert.ok(t.v < v);
  t.paused = true;
  const snap = { ...t };
  for (let i = 0; i < 500; i++) tick(t, new Set(["KeyW"]), r, c);
  assert.deepEqual(t, snap);
});
test("cruise and manual takeover", () => {
  const t = start();
  t.auto = true;
  for (let i = 0; i < 3600; i++) tick(t, new Set(), r, c);
  assert.ok(t.d > 1400);
  tick(t, new Set(["KeyS"]), r, c);
  assert.equal(t.auto, false);
});
test("timed challenge locks finish and excludes cruise", () => {
  const t = start();
  t.auto = true;
  for (let i = 0; i < 10000 && !t.done; i++)
    tick(t, new Set(["KeyW"]), r, { ...c, mode: 1 });
  assert.ok(t.done && !t.auto);
  assert.equal(t.d, 1000);
  const frozen = { ...t };
  tick(t, new Set(["KeyW"]), r, c);
  assert.deepEqual(t, frozen);
});
import { HeldKeys, bestKey } from "../src/core.ts";
test("independent key aliases, pointer cancellation and blur", () => {
  const keys = new HeldKeys();
  keys.press("KeyW", "KeyW");
  keys.press("ArrowUp", "KeyW");
  keys.press("pointer7", "KeyW");
  keys.release("pointer7");
  keys.release("pointer7");
  keys.release("ArrowUp");
  assert.ok(keys.has("KeyW"));
  keys.clear();
  assert.equal(keys.size, 0);
  keys.press("pointer1", "KeyW");
  keys.release("pointer1");
  assert.equal(keys.size, 0);
});
test("legacy link stays stable, new seeds preserve Unicode and avoid 628 phase cap", () => {
  const old = "seed=Test&region=1&time=2&weather=0&car=0&mode=1&view=0";
  assert.equal(encode(parse(old)), old);
  assert.equal(bestKey({ ...parse(old), view: 2 }), "best:" + old);
  assert.notEqual(bestKey(parse(old)), bestKey(parse(old + "&v=2")));
  assert.notEqual(road("😀").x(0), road("😁").x(0));
  const phases = new Set(
    Array.from({ length: 1000 }, (_, i) => road(String(i)).x(0)),
  );
  assert.equal(phases.size, 1000);
  assert.equal(road("Sierra", 1).x(0), road("Sierra", 2).x(0));
});
test("fixed finish and exact ticks across vehicles, weather and seeds", () => {
  for (const seed of ["Sierra", "湖岸", "Sunset", "😀"]) {
    const path = road(seed),
      target = path.station(1000);
    let arc = 0;
    for (let i = 0; i < 10000; i++)
      arc +=
        (Math.hypot(1, path.slope(((i + 0.5) * target) / 10000)) * target) /
        10000;
    assert.ok(Math.abs(arc - 1000) < 0.02);
    for (let car = 0; car < 3; car++)
      for (let weather = 0; weather < 3; weather++) {
        const config = { ...c, seed, car, weather, mode: 1 },
          t = start(),
          keys = new Set(["KeyW"]);
        let n = 0;
        while (!t.done && n < 10000) {
          tick(t, keys, path, config);
          n++;
        }
        assert.equal(t.s, target);
        assert.equal(t.d, 1000);
        assert.equal(t.elapsed, n / 60);
      }
  }
});
test("continuous seams including negative and distant chunks in every biome", () => {
  const mat = new T.MeshBasicMaterial();
  for (let region = 0; region < 3; region++) {
    const config = { ...c, seed: ["雪", "day", "🛣️"][region], region };
    for (const n of [-1, 23, 99999]) {
      function seam(index, z) {
        const m = chunk(index, road(config.seed), config, mat),
          p = m.geometry.attributes.position;
        assert.ok(p.array.every(Number.isFinite));
        assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
        const points = new Set();
        for (let i = 0; i < p.count; i++)
          if (p.getZ(i) === z) points.add([p.getX(i), p.getY(i)].join(","));
        m.geometry.dispose();
        return points;
      }
      const first = seam(n, -96),
        second = seam(n + 1, 0);
      assert.ok([...first].filter((k) => second.has(k)).length >= 26);
    }
  }
  mat.dispose();
});
import { heading, speedReadout } from "../src/core.ts";
function pose(t) {
  return [r.x(t.s) + t.lane, r.y(t.s), -t.s, heading(t, r), t.angle, t.d];
}
test("zero speed steering leaves body and camera fixed, including cruise cancellation", () => {
  for (const k of ["KeyA", "KeyD"]) {
    const t = start(),
      before = pose(t);
    t.auto = true;
    for (let i = 0; i < 120; i++) {
      tick(t, new Set([k]), r, c);
      assert.deepEqual(pose(t), before);
    }
    assert.ok(t.steer && !t.auto);
    assert.equal(t.elapsed, 0);
    tick(t, new Set(), r, c);
    assert.equal(t.steer, 0);
    assert.deepEqual(pose(t), before);
  }
});
test("stopping mid-turn preserves the parked heading and running timer", () => {
  const t = start();
  for (let i = 0; i < 70; i++) tick(t, new Set(["KeyW", "KeyD"]), r, c);
  while (t.v > 0) tick(t, new Set(["Space", "KeyD"]), r, c);
  const before = pose(t),
    frames = t.frames;
  assert.ok(t.angle > 0);
  for (let i = 0; i < 120; i++) tick(t, new Set(["KeyS", "KeyA"]), r, c);
  assert.deepEqual(pose(t), before);
  assert.equal(t.frames, frames + 120);
  assert.equal(t.v, 0);
});
test("creep is visible and turns proportionally to motion", () => {
  const t = start();
  t.v = 0.05;
  tick(t, new Set(["KeyD"]), r, c);
  assert.ok(t.angle > 0 && t.angle < 0.001);
  assert.notEqual(speedReadout(t.v), "0");
  assert.equal(speedReadout(0), "0");
  tick(t, new Set(["KeyS"]), r, c);
  assert.equal(t.v, 0);
});
test("bounded trace samples actual world positions, clears on reset and stays fixed when paused", () => {
  const t = start();
  t.auto = true;
  for (let i = 0; i < 6000; i++) tick(t, new Set(), r, c);
  assert.equal(t.trail.length, 48);
  for (const p of t.trail) assert.ok(Math.abs(p.x - r.x(p.s) - 1.7) < 1e-9);
  const prev = structuredClone(t.trail);
  t.paused = true;
  tick(t, new Set(), r, c);
  assert.deepEqual(t.trail, prev);
  assert.equal(start().trail.length, 0);
});
test("natural terrain has finite UVs, continuous road and distinct vegetation", () => {
  const mat = new T.MeshLambertMaterial();
  const mesh = chunk(0, r, c, mat, true),
    next = chunk(1, r, c, mat, true);
  const edge = (m, z) => {
    const { uv, position: p } = m.geometry.attributes;
    assert.equal(uv.count, p.count);
    assert.ok(uv.array.every(Number.isFinite));
    const points = new Set();
    for (let i = 0; i < p.count; i++)
      if (p.getZ(i) === z) points.add(p.getX(i) + "," + p.getY(i));
    return points;
  };
  const a = edge(mesh, -96),
    b = edge(next, 0);
  assert.ok([...a].filter((k) => b.has(k)).length >= 26);
  assert.ok(
    mesh.geometry.attributes.position.count >
      chunk(0, r, c, mat).geometry.attributes.position.count,
  );
  mesh.geometry.dispose();
  next.geometry.dispose();
  mat.dispose();
});
