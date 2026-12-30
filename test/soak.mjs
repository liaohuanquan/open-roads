import { WindowPool, parse, road, length } from "../src/core.ts";
import { chunk } from "../src/world.ts";
import * as T from "three";
import assert from "node:assert/strict";
const scene = new T.Scene(),
  mat = new T.MeshLambertMaterial({ vertexColors: true }),
  c = parse("seed=湖边"),
  r = road(c.seed);
let count = 0,
  released = 0;
const pool = new WindowPool(
  (i) => {
    const mesh = chunk(i, r, c, mat, i % 2 === 0);
    scene.add(mesh);
    count++;
    mesh.geometry.addEventListener("dispose", () => released++);
    return mesh;
  },
  (mesh) => {
    scene.remove(mesh);
    mesh.geometry.dispose();
  },
);
for (let i = 0; i <= 1050; i++) {
  pool.update(i * length);
  assert.equal(count - released, 9);
  assert.equal(scene.children.length, 9);
  if ([50, 525, 1050].includes(i)) {
    global.gc?.();
    const { heapUsed, arrayBuffers } = process.memoryUsage();
    console.log({
      meters: i * length,
      heapUsed,
      arrayBuffers,
      count,
      released,
    });
  }
}
pool.clear();
mat.dispose();
assert.equal(released, count);
assert.equal(scene.children.length, 0);
console.log({ count, released });
