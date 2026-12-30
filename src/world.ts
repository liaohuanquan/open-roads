import * as T from "three";
import { rng, hash, length, type Config, type Road } from "./core.ts";
type P = [number, number, number];
export function chunk(
  n: number,
  r: Road,
  c: Config,
  mat: T.Material,
  natural = false,
) {
  const pos: number[] = [],
    colors: number[] = [],
    rand = rng(hash(c.seed + ":" + n)),
    start = n * length;
  function tri(a: P, b: P, d: P, col: number, k = 1) {
    pos.push(...a, ...b, ...d);
    const { r, g, b: blue } = new T.Color(col).multiplyScalar(k);
    for (let i = 0; i < 3; i++) colors.push(r, g, blue);
  }
  function quad(a: P, b: P, d: P, e: P, col: number, k = 1) {
    tri(a, b, d, col, k);
    tri(a, d, e, col, k);
  }
  function cone(
    [x, y, z]: P,
    h: number,
    w: number,
    col: number,
    top = 0,
    m = 6,
  ) {
    const ring = (i: number, rad: number, dy: number): P => [
      x + rad * Math.sin((i * 6.283185) / m),
      y + dy,
      z + rad * Math.cos((i * 6.283185) / m),
    ];
    for (let i = 0; i < m; i++) {
      const a = ring(i, w, 0),
        b = ring(i + 1, w, 0),
        d = ring(i + 1, top, h);
      tri(a, b, d, col);
      if (top) {
        const e = ring(i, top, h);
        tri(a, d, e, col);
        tri(e, d, [x, y + h, z], col);
      }
    }
  }
  const snow = c.region === 2,
    fall = c.region === 1;
  const grass = snow
    ? 0xe6f2f3
    : fall
      ? 0xc59849
      : natural
        ? 0x758e50
        : 0x93b749;
  const peak = snow ? 0x8fa8bd : fall ? 0xb88268 : 0x648590;
  function point(s: number, u: number, dy = 0): P {
    const w = Math.max(0, Math.abs(u) - 6),
      x = r.x(s) + u;
    const rise =
      u < 0 && !fall
        ? -0.36 * w
        : w *
          (0.23 + 0.16 * Math.sin(s / 29 + u / 20) + 0.09 * Math.cos(x / 11));
    return [x, r.y(s) + rise + dy, start - s];
  }
  function strip(
    s: number,
    l: number,
    h: number,
    a: number,
    b: number,
    y: number,
    col: number,
  ) {
    quad(
      point(s, a, y),
      point(s, b, y),
      point(s + l, b, h),
      point(s + l, a, h),
      col,
    );
  }
  const rows = [
    -100, -55, -32, -20, -14, -10, -8, -6, -5, 5, 6, 8, 10, 14, 20, 28, 40, 60,
    90, 145,
  ];
  for (let s = start; s < start + length; s += 4) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i];
      if (a === -5) continue;
      const col = a === -6 || a === 5 ? (snow ? 0xb7c6c6 : 0xb5a17c) : grass;
      const p = point(s, a),
        q = point(s, b),
        v = point(s + 4, b),
        w = point(s + 4, a);
      tri(p, q, v, col, 0.85 + 0.25 * rand());
      tri(p, v, w, col, 0.85 + 0.25 * rand());
    }
    strip(s, 4, 0, -5, 5, 0, 0x807f79);
    strip(
      s,
      4,
      0.012,
      -4.55,
      4.55,
      0.012,
      c.weather === 2 ? 0x354453 : 0x515964,
    );
    for (const side of [-1, 1]) {
      strip(
        s,
        4,
        0.028,
        side * 4.24 - 0.075,
        side * 4.24 + 0.075,
        0.028,
        0xfff4d7,
      );
      if (s % 16 === 0) {
        const p = point(s, side * 7.9);
        cone(p, 0.97, 0.092, 0xefede0, 0.085, 4);
        p[1] += 0.69;
        cone(p, 0.21, 0.096, 0x243039, 0.096, 4);
        p[1] += 0.06;
        cone(p, 0.09, 0.101, 0xff892f, 0.101, 4);
      }
    }
    if (s % 12 === 0) strip(s, 4, 0.03, -0.085, 0.085, 0.03, 0xffdb83);
  }
  for (let i = 0; i < 170; i++) {
    const s = start + rand() * length,
      u = (rand() < 0.24 ? -1 : 1) * (9.7 + rand() ** 1.6 * 45),
      p = point(s, u, -0.38);
    if (p[1] < -0.4) continue;
    const h = 3 + rand() * 10;
    if (i % 6 === 0) {
      cone(p, h * 0.27, h * 0.23, 0x82928a, h * 0.12, 5);
      continue;
    }
    cone(p, h * 0.46, h * 0.027, 0x513e32, h * 0.019, 5);
    const col = (
      fall
        ? [0xd75521, 0xe88a28, 0xffbf43, 0x883923]
        : [0x15554a, 0x226959, 0x34785a, 0x164643]
    )[i % 4];
    if (natural) {
      for (let k = 0; k < 6; k++) {
        p[1] += h * (k ? 0.112 : 0.2);
        const radial = h * (0.21 - 0.025 * k);
        const branch = (i: number): P => {
          const a = ((i % 8) * Math.PI) / 4 + k * 1.56;
          const len = radial * (0.91 + 0.19 * Math.sin(17 * a + s));
          return [
            p[0] + len * Math.sin(a),
            p[1] + 0.055 * h * Math.cos(a * 5 + s),
            p[2] + len * Math.cos(a),
          ];
        };
        const tip: P = [p[0], p[1] + 0.295 * h, p[2]];
        for (let i = 0; i < 8; i++)
          tri(
            branch(i),
            branch(i + 1),
            tip,
            snow && k > 1 ? 0xdbe9ea : col,
            0.58 + k * 0.115,
          );
      }
      continue;
    }
    for (let j = 0; j < 3; j++) {
      p[1] += h * 0.19;
      cone(p, h * 0.46, h * (0.197 - j * 0.03), snow && j > 0 ? 0xeafaff : col);
    }
  }
  for (let i = 0; i < 430; i++) {
    const p = point(
      start + rand() * length,
      (i % 2 ? -1 : 1) * (5.9 + rand() * 4),
      -0.06,
    );
    const h = rand() * 0.53 + 0.12;
    cone(
      p,
      h,
      h * 0.32,
      i % 8 === 0 ? 0xffda64 : snow ? 0xa9c7c5 : fall ? 0xeeb94c : 0x648d39,
      0,
      3,
    );
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const z = -rand() * length,
        x = side * (227 + rand() * 137),
        h = 37 + rand() * 112,
        w = 65 + rand() * 78;
      cone([x, -14, z], h * 0.79, w, peak, w * 0.21, 7);
      cone(
        [x, h * 0.79 - 14, z],
        h * 0.21,
        w * 0.21,
        h > 106 ? 0xfff9ea : peak,
        0,
        7,
      );
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  if (natural) {
    const uv = new Float32Array((pos.length / 3) * 2);
    for (let i = 0, j = 0; i < pos.length; i += 3) {
      uv[j++] = pos[i] / 5;
      uv[j++] = (pos[i + 2] - (start % 5) + pos[i + 1] * 0.7) / 5;
    }
    geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
  }
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, mat);
  mesh.position.z = -start;
  return mesh;
}
