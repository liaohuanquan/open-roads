import { rng } from "./core.ts";

// A small pre-rendered grove shared by all frames of a Canvas session.
export function grove(region: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const rand = rng(9867 + i);
    const tree = document.createElement("canvas");
    tree.width = 192;
    tree.height = 384;
    const g = tree.getContext("2d")!;
    const hue = region === 1 ? [17, 29, 41, 11, 32, 23][i] : 144 + i * 4;
    g.fillStyle = "#483d2d";
    g.fillRect(93, 132, 6, 252);
    for (let n = 0; n < 78; n++) {
      const y = 325 - n * 4;
      const dir = n % 2 ? 1 : -1,
        w = dir * (6 + Math.pow(y / 320, 1.14) * (37 + rand() * 44));
      const rise = 23 + rand() * 31;
      const lit = (dir === -1 ? 11 : 0) + rand() * 10;
      g.fillStyle =
        "hsl(" +
        hue +
        " " +
        (region === 1 ? 62 : 28) +
        "% " +
        ((region === 1 ? 25 : 12) + lit) +
        "%)";
      g.beginPath();
      g.moveTo(96, y - 20);
      for (let j = 0; j <= 22; j++) {
        const f = j / 22;
        g.lineTo(96 + f * w, y - 18 + f * rise - rand() * 14);
      }
      for (let j = 22; j >= 0; j--) {
        const f = j / 22;
        g.lineTo(96 + f * w, y + 7 + f * (rise - 18) + rand() * 13);
      }
      g.fill();
      for (let j = 0; j < 22; j++) {
        const f = rand(),
          x = 96 + f * w,
          top = y - 12 + f * rise;
        g.strokeStyle =
          region === 2 ? "#e8f4f5ba" : dir < 0 ? "#e6f39850" : "#10262c70";
        g.lineWidth = region === 2 ? 5 : 2;
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x + dir * rand() * 11, top - rand() * 14);
        g.stroke();
      }
    }
    return tree;
  });
}
export function grain() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const g = canvas.getContext("2d")!,
    rand = rng(7512);
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = rand() > 0.48 ? "#fff9dc2b" : "#03122342";
    g.fillRect(rand() * 192, rand() * 192, rand() * 2 + 0.3, 1);
  }
  return canvas;
}
