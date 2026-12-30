import { grain, grove } from "./nature";
import type { Road, State, Config } from "./core.ts";
// Lightweight perspective renderer for devices without WebGL 2.
export function scenic(
  canvas: HTMLCanvasElement,
  c: Config,
  r: Road,
  t: State,
  style: { natural: boolean },
) {
  const g = canvas.getContext("2d")!;
  const pines = grove(c.region),
    texture = g.createPattern(grain(), "repeat")!;
  const night = c.time === 2,
    dusk = c.time === 1,
    fall = c.region === 1,
    snow = c.region === 2,
    rain = c.weather === 2;
  function poly(color: string, ...a: number[]) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
    g.closePath();
    g.fill();
  }
  function rect(color: string, ...a: [number, number, number, number]) {
    g.fillStyle = color;
    g.fillRect(...a);
  }
  function disc(x: number, y: number, size: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, size, 0, Math.PI * 2);
    g.fill();
  }
  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  function draw() {
    if (!canvas.width || !canvas.height) return;
    const real = style.natural;
    const w = canvas.width,
      h = canvas.height,
      mid = w / 2,
      line = h * 0.418,
      f = Math.min(h * 0.84, w * 1.05);
    const sky = g.createLinearGradient(0, 0, 0, line);
    sky.addColorStop(
      0,
      night
        ? "#07162f"
        : rain
          ? "#476179"
          : dusk
            ? "#8b6da1"
            : real
              ? "#4479a1"
              : "#248bcb",
    );
    sky.addColorStop(
      1,
      night ? "#49628b" : rain ? "#b3ccce" : dusk ? "#ffd892" : "#fff4d8",
    );
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    if (night)
      for (let i = 0; i < 140; i++)
        disc((i * 313.23) % w, (i * 141.97) % line, 1, "#ffffffaa");
    if (!rain) {
      const sx = w * 0.285,
        sy = line * 0.49;
      const glow = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.29);
      glow.addColorStop(0, "#fff6bfa8");
      glow.addColorStop(1, "#fff7bd00");
      g.fillStyle = glow;
      g.fillRect(0, 0, w, line);
      disc(sx, sy, h * 0.044, "#fffde5");
    }
    const a = r.slope(t.s);
    if (real) {
      for (let j = 0; j < 4; j++) {
        const shift = a * f * 0.6 + t.s * (j + 1) * 0.12;
        const gradient = g.createLinearGradient(0, line * 0.46, 0, line * 1.04);
        gradient.addColorStop(
          0,
          ["#96afbe", "#7f9baa", "#466a75", "#284d57"][j],
        );
        gradient.addColorStop(
          1,
          ["#e1e2d5", "#c8d3cd", "#aac4c4", "#7c9e9c"][j],
        );
        g.fillStyle = gradient;
        g.beginPath();
        g.moveTo(0, line + h * 0.04);
        for (let x = 0; x <= w + 3; x += 3) {
          const u = (x - shift) / h;
          let ridge = 0.0;
          for (let q = 1; q < 90; q *= 2.25)
            ridge +=
              (Math.abs(Math.sin(u * q * 6 + j * 7 + q * 0.74)) * 0.093) /
              q ** 0.79;
          g.lineTo(
            x,
            line -
              h *
                (0.19 - j * 0.044 - ridge * 0.9 + 0.04 * Math.cos(u * 14 - j)),
          );
        }
        g.lineTo(w, line + h * 0.04);
        g.fill();
      }
    }
    if (!real)
      for (let j = 0; j < 3; j++) {
        const unit = h * (0.13 + j * 0.056),
          shift = a * f * 0.6 + t.s * (j + 1) * 0.12;
        for (
          let i = Math.floor(-shift / unit) - 2;
          i < (w - shift) / unit + 2;
          i++
        ) {
          const x = i * unit + shift,
            y =
              line -
              h *
                (0.03 +
                  0.05 * (2 - j) +
                  0.09 * Math.abs(Math.sin(i * 453 + j * 3)));
          const base = line + h * 0.044;
          poly(
            ["#a1bec9", "#749da9", "#43777f"][j],
            x - unit,
            base,
            x,
            y,
            x + unit,
            base,
          );
          poly(
            ["#c5d6d2", "#8db0af", "#568d86"][j],
            x - unit,
            base,
            x,
            y,
            x - unit * 0.21,
            y + (base - y) * 0.48,
            x + unit * 0.18,
            base,
          );
          if (j < 2)
            poly(
              "#f2f3e9",
              x - unit * 0.27,
              y + (base - y) * 0.27,
              x,
              y,
              x + unit * 0.23,
              y + (base - y) * 0.23,
              x + unit * 0.04,
              y + (base - y) * 0.16,
              x - unit * 0.12,
              y + (base - y) * 0.27,
              x - unit * 0.1,
              y + (base - y) * 0.18,
            );
        }
      }
    rect(
      fall ? "#b89753" : real ? "#548e98" : "#40a7b2",
      0,
      line + h * 0.035,
      w,
      h,
    );
    for (let i = 0; i < 55; i++)
      rect(
        "#fff8d842",
        (i * 113.7 + t.s * 0.36) % w,
        line + h * (0.04 + 0.15 * Math.sin(i) ** 2),
        20 + i,
        1,
      );
    const back = [7, 13, 0][c.view],
      up = [3.25, 6, 1.44][c.view],
      origin = t.s - back;
    function project(s: number) {
      const z = Math.max(0.25, s - origin),
        k = f / z;
      return {
        x: mid + (r.x(s) - r.x(origin) - a * z - t.lane) * k,
        y:
          line +
          (up + r.y(origin) - r.y(s) + (z * (r.y(t.s + 8) - r.y(t.s))) / 8) * k,
        k,
      };
    }
    for (
      let i = Math.floor(origin / 3) + 103;
      i >= Math.floor(origin / 3);
      i--
    ) {
      const u = i * 3,
        p = project(u),
        q = project(u + 3);
      if (q.y > h + 30) continue;
      const band = (l: number, b: number, col: string) =>
        poly(
          col,
          p.x + l * p.k,
          Math.ceil(p.y),
          p.x + b * p.k,
          Math.ceil(p.y),
          q.x + b * q.k,
          Math.floor(q.y),
          q.x + l * q.k,
          Math.floor(q.y),
        );
      const bank = fall ? 100 : 10 + 4 * Math.sin(u / 52);
      band(
        -bank,
        120,
        snow ? "#e8f4f7" : fall ? "#c99547" : real ? "#809151" : "#a4bb52",
      );
      band(-5, 5, "#bba985");
      band(
        -4.61,
        4.61,
        rain ? "#485565" : real ? "#55575a" : i % 2 ? "#555e67" : "#545d66",
      );
      band(-4.32, -4.18, "#fffce2");
      band(4.18, 4.32, "#fffce2");
      if (c.mode && u <= r.station(1000) && u + 3 > r.station(1000)) {
        const target = r.station(1000);
        for (let j = 0; j < 2; j++) {
          const near = project(target - 0.55 + j * 0.55),
            far = project(target + j * 0.55);
          for (let b = -8; b < 8; b++) {
            const left = b * 0.55,
              right = left + 0.55;
            poly(
              (b + j) % 2 ? "white" : "black",
              near.x + left * near.k,
              near.y,
              near.x + right * near.k,
              near.y,
              far.x + right * far.k,
              far.y,
              far.x + left * far.k,
              far.y,
            );
          }
        }
      }
      if (i % 3 === 0 && (!c.mode || Math.abs(u - r.station(1000)) > 3))
        band(-0.09, 0.09, "#ffda80");
      if (real) {
        const shade =
          Math.max(0, Math.sin(u * 0.18) + Math.cos(u * 0.051)) * 0.09;
        if (shade > 0.01) band(-7, 13, "rgba(13,35,49," + shade + ")");
        for (const offset of [-3.1, -1.4, 1.4, 3.1])
          band(offset - 0.26, offset + 0.26, "#111b260d");
        for (let blade = 0; blade < 16; blade++) {
          const offset = 6 + Math.abs(Math.sin(i * 984 + blade * 388)) * 6;
          if (blade % 2 && offset > bank) continue;
          rect(
            blade % 3 ? "#43563486" : "#faf6a268",
            p.x + (blade % 2 ? -1 : 1) * p.k * offset,
            p.y - p.k * 0.14,
            0.038 * p.k,
            0.16 * p.k,
          );
        }
      }
      for (const side of [-1, 1]) {
        if (i % 4 === 0) {
          const x = p.x + side * 7.9 * p.k;
          rect("#f6f0da", x, p.y - p.k, 0.15 * p.k, p.k);
          rect("#253545", x, p.y - 0.86 * p.k, 0.15 * p.k, 0.22 * p.k);
        }
        for (let j = 0; j < 3; j++) {
          const v = Math.abs(Math.sin(i * 61.42 + side * 55 + j * 347.62));
          if (side < 0 && !fall && (j || v > 0.19)) continue;
          const x = p.x + side * (7 + j * 6 + v * 5) * p.k,
            b = p.y - j * p.k,
            H = (3 + v * 10 + j * 2) * p.k;
          if (x < -H || x > w + H) continue;
          if (real) {
            if (H < 2 || H > h * 9 || (side < 0 && !fall && bank < 8.6))
              continue;
            if (j === 0 && p.k > 3) {
              g.fillStyle = "#1b33212e";
              g.beginPath();
              g.ellipse(
                x + H * 0.09,
                b,
                H * 0.19,
                H * 0.019,
                0,
                0,
                Math.PI * 2,
              );
              g.fill();
            }
            g.globalAlpha = Math.min(1, 0.3 + 64 / Math.max(1, u - origin));
            g.drawImage(
              pines[Math.abs(i + 3 * j) % 6],
              x - H * 0.25,
              b - H,
              H * 0.5,
              H,
            );
            g.globalAlpha = 1;
            continue;
          }
          const color = (
            fall
              ? ["#9a4026", "#cc5124", "#e77a2c"]
              : ["#174e48", "#206357", "#387f59"]
          )[Math.abs(i + j) % 3];
          rect("#564334", x - H * 0.018, b - H * 0.46, H * 0.036, H * 0.46);
          for (let m = 0; m < 3; m++) {
            const width = H * (0.195 - m * 0.035),
              y = b - H * (0.16 + m * 0.19);
            poly(
              snow && m ? "#e8f5ff" : color,
              x - width,
              y,
              x,
              y - H * 0.46,
              x + width,
              y,
            );
            poly("#12293642", x + width, y, x, y - H * 0.46, x - H * 0.02, y);
            poly(
              "#fffabd33",
              x - width,
              y,
              x,
              y - H * 0.46,
              x - width * 0.58,
              y - H * 0.1,
            );
          }
        }
      }
    }
    if (real) {
      const haze = g.createLinearGradient(0, line * 0.4, 0, h * 0.82);
      haze.addColorStop(0, "#f3efe000");
      haze.addColorStop(0.39, dusk ? "#ffc7816a" : "#e6f1ec68");
      haze.addColorStop(1, "#eee7d100");
      g.fillStyle = haze;
      g.fillRect(0, 0, w, h);
      g.save();

      g.globalAlpha = 0.12;
      g.fillStyle = texture;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
    if (c.weather === 1) {
      const mist = g.createLinearGradient(0, 0, 0, h);
      mist.addColorStop(0, "#d4e5e955");
      mist.addColorStop(0.42, "#d4e5e9d9");
      mist.addColorStop(0.74, "#d4e5e900");
      g.fillStyle = mist;
      g.fillRect(0, 0, w, h);
    }
    if (night || rain || dusk)
      rect(night ? "#031434a4" : rain ? "#273e5559" : "#e4693238", 0, 0, w, h);
    if (rain)
      for (let i = 0; i < 360; i++)
        rect(
          "#deffff77",
          (i * 73.024) % w,
          (i * 473 + t.elapsed * 831) % h,
          1,
          17,
        );
    const paint = ["#ff591e", "#74d3ef", "#ffe6a6"][c.car],
      dark = "#172330";
    g.save();
    g.translate(mid, c.view === 2 ? h : line + (up * f) / back);
    g.scale(
      c.view === 2 ? Math.min(w / 245, (h / 340) * 2.1) : f / back / 100,
      c.view === 2 ? Math.min(w / 245, (h / 340) * 2.1) : f / back / 100,
    );
    g.rotate(t.angle * 0.053);
    if (c.view === 2) poly(paint, -156, 0, -98, -31, 98, -31, 156, 0);
    else {
      const roof = c.car === 1 ? -170 : c.car === 2 ? -137 : -153;
      g.fillStyle = "#10152388";
      g.beginPath();
      g.ellipse(0, 1, 143, 17, 0, 0, 7);
      g.fill();
      for (const side of [-1, 1]) {
        rect("#151a22", side * 107 - 16, -64, 32, 64);
        rect(dark, side * 111 - 12, -114, 24, 11);
      }
      poly(
        paint,
        -128,
        -27,
        -126,
        -87,
        -91,
        -106,
        -74,
        roof,
        74,
        roof,
        91,
        -106,
        126,
        -87,
        128,
        -27,
      );
      poly("#fffbdf80", -126, -87, -91, -106, 91, -106, 126, -87);
      poly("#243b4c", -87, -107, -70, roof + 6, 70, roof + 6, 87, -107);
      poly("#548096", -82, -111, -68, roof + 8, 63, roof + 8, 19, -111);
      rect(dark, -124, -79, 248, 39);
      rect("#080e14", -120, -74, 240, 28);
      rect("#d7d3b7", -122, -32, 244, 6);
      rect(dark, -121, -26, 242, 10);
      rect("#fff5ce", -26, -66, 52, 19);
      g.fillStyle = dark;
      g.font = "bold 12px Arial";
      g.fillText("OR  01", -18, -52);
      for (const side of [-1, 1]) {
        const x = side * 84;
        rect("#ff3023", x - 29, -69, 58, 18);
        rect("#ffa741", x - 27, -67, 54, 4);
        rect(dark, x - 2, -70, 4, 21);
        rect("#b2b7ab", x - 11, -18, 22, 8);
        rect("#101622", x - 8, -17, 16, 6);
      }
      if (c.car !== 1) {
        rect(dark, -111, -97, 222, 6);
        rect(dark, -86, -93, 8, 11);
        rect(dark, 78, -93, 8, 11);
      }
    }
    if (real && c.view !== 2) {
      const gloss = g.createLinearGradient(0, -150, 0, -16);
      gloss.addColorStop(0, "#ffd89244");
      gloss.addColorStop(0.48, "#fff3d800");
      gloss.addColorStop(1, "#07111d63");
      g.fillStyle = gloss;
      g.fillRect(-119, -89, 238, 73);
      for (const side of [-1, 1]) {
        const lens = g.createRadialGradient(
          84 * side,
          -60,
          0,
          84 * side,
          -60,
          38,
        );
        lens.addColorStop(0, t.braking ? "#fff9a5ea" : "#ff63196e");
        lens.addColorStop(1, "#ff281100");
        g.fillStyle = lens;
        g.fillRect(84 * side - 38, -98, 76, 76);
      }
    }
    g.restore();
  }
  return { resize, draw };
}
