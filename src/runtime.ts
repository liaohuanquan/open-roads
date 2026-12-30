import { scenic } from "./canvas";
import * as T from "three";
import { chunk } from "./world";
import { vehicle } from "./car";
import {
  step,
  HeldKeys,
  heading,
  road,
  start,
  tick,
  WindowPool,
  rng,
  type Config,
  type State,
} from "./core.ts";
export function drive(
  canvas: HTMLCanvasElement,
  backup: HTMLCanvasElement,
  c: Config,
  report: (s: State) => void,
  style: { natural: boolean },
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.08, 1100);
  let renderer: T.WebGLRenderer | null = null;
  try {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    renderer = gl
      ? new T.WebGLRenderer({
          canvas,
          context: gl,
          antialias: true,
          alpha: false,
        })
      : null;
  } catch (e) {
    console.warn("WebGL initialization failed", e);
  }
  const r = road(c.seed, c.v ?? 1),
    t = start(),
    keys = new HeldKeys();
  let fallback = renderer ? null : scenic(backup, c, r, t, style);
  canvas.hidden = !renderer;
  backup.hidden = !!renderer;
  function lost() {
    if (fallback) return;
    blur();
    pool.clear();
    fallback = scenic(backup, c, r, t, style);
    canvas.hidden = true;
    backup.hidden = false;
    resize();
  }
  canvas.addEventListener("webglcontextlost", lost);
  const night = c.time === 2,
    rain = c.weather === 2;
  const fog = new T.Color(
    (rain ? [0x98b1c1, 0xb69389, 0x23364e] : [0xfff4d9, 0xffad7d, 0x253f60])[
      c.time
    ],
  );
  scene.fog = new T.FogExp2(fog, [0.0034, 0.013, 0.008][c.weather]);
  scene.background = fog;
  const sky = new T.Mesh(
    new T.SphereGeometry(820, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: fog },
        high: {
          value: new T.Color(
            rain ? 0x3a5063 : [0x2586c5, 0x634880, 0x040c24][c.time],
          ),
        },
      },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 horizon,high;
 void main(){vec3 p=normalize(v);float d=distance(p,normalize(vec3(-.41,.26,-1.)));
 vec3 col=mix(horizon,high,smoothstep(-.12,.56,p.y));
 ${rain ? "" : "col+=vec3(1.,.85,.55)*(.23*exp(-8.*d)+2.*(1.-smoothstep(.046,.048,d)));"}
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  const sun = new T.DirectionalLight(
    c.time === 1 ? 0xffb372 : 0xffeed4,
    night ? 0.36 : rain ? 0.82 : 2.02,
  );
  sun.position.set(-70, 80, -36);
  scene.add(
    sun,
    new T.HemisphereLight(
      night ? 0x849fc7 : 0xe4f1ff,
      night ? 0x524767 : 0xdacbb9,
      night ? 0.61 : 1.59,
    ),
  );
  const water = new T.Mesh(
    new T.PlaneGeometry(2100, 2100),
    new T.MeshBasicMaterial({
      color: night ? 0x153349 : c.time ? 0xcb9480 : 0x39a6b0,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const randomGrain = rng(512);
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const intensity = 167 + randomGrain() * 88;
    pixels.set([intensity, intensity, intensity, 255], i);
  }
  const texture = new T.DataTexture(pixels, 128, 128);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  const daylight = sun.intensity;
  function applyStyle() {
    const natural = style.natural;
    mat.map = natural ? texture : null;
    mat.needsUpdate = true;
    sun.intensity = daylight * (natural ? 1.18 : 1);
    sun.position.set(-70, natural ? 48 : 80, -36);
    (scene.fog as T.FogExp2).density = [
      natural ? 0.0048 : 0.0034,
      0.013,
      0.008,
    ][c.weather];
    water.material.color.set(
      night ? 0x153349 : c.time ? 0xcb9480 : natural ? 0x47848d : 0x39a6b0,
    );
    sky.material.uniforms.high.value.set(
      rain
        ? 0x3a5063
        : [natural ? 0x467ba7 : 0x2586c5, 0x634880, 0x040c24][c.time],
    );
  }
  applyStyle();
  const pool = new WindowPool(
    (i) => {
      const m = chunk(i, r, c, mat, style.natural);
      scene.add(m);
      return m;
    },
    (m) => {
      scene.remove(m);
      m.geometry.dispose();
    },
  );
  const { car, wheels, lights } = vehicle(c.car);
  scene.add(car);
  const head = new T.SpotLight(0xffedbc, 850, 54, 0.5, 0.6, 1.35);
  head.position.set(0, 1, -2.25);
  head.target.position.set(0, 0, -14);
  car.add(head, head.target);
  head.visible = night || rain;
  const finish = new T.Group();
  if (c.mode) {
    for (let i = -8; i < 8; i++)
      for (let j = 0; j < 2; j++) {
        const tile = new T.Mesh(
          new T.PlaneGeometry(0.56, 0.56),
          new T.MeshBasicMaterial({ color: (i + j) % 2 ? 0xffffff : 0x111111 }),
        );
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(i * 0.56 + 0.28, 0.06, j * 0.56);
        finish.add(tile);
      }
    scene.add(finish);
  }
  const random = rng(33),
    drops: number[] = [];
  for (let i = 0; i < (rain ? 950 : night ? 1800 : 0); i++) {
    const x = random() - 0.5,
      y = random(),
      z = random() - 0.5;
    if (rain)
      drops.push(x * 28, y * 18, z * 30, x * 28 + 0.04, y * 18 + 0.52, z * 30);
    else drops.push(x * 900, y * 330 + 36, z * 900);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(drops, 3));
  const particles = rain
    ? new T.LineSegments(
        geo,
        new T.LineBasicMaterial({ transparent: true, opacity: 0.38 }),
      )
    : new T.Points(
        geo,
        new T.PointsMaterial({ size: 1.3, sizeAttenuation: false, fog: false }),
      );
  scene.add(particles);
  let last = performance.now(),
    acc = 0,
    id = 0,
    hud = 0,
    dirty = true;
  function resize() {
    dirty = true;
    if (fallback || !renderer) return fallback!.resize();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.5,
        Math.sqrt(2000000 / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / Math.max(1, innerHeight);
    camera.fov = Math.max(
      63,
      (2 * Math.atan(0.37 / camera.aspect) * 180) / Math.PI,
    );
    camera.updateProjectionMatrix();
    dirty = true;
  }
  resize();
  window.addEventListener("resize", resize);
  function draw() {
    if (fallback || !renderer) return fallback!.draw();
    const s = t.s,
      x = r.x(s) + t.lane,
      y = r.y(s);
    pool.update(s);
    if (c.mode) {
      const target = r.station(1000);
      finish.visible = t.d > 680;
      finish.position.set(r.x(target), r.y(target), -target);
      finish.rotation.x = Math.atan((r.y(target + 1) - r.y(target - 1)) / 2);
    }
    car.position.set(x, y, -s);
    car.rotation.order = "YXZ";
    car.rotation.set(
      Math.atan((r.y(s + 2) - r.y(s - 2)) / 4),
      -heading(t, r),
      -t.angle * t.v * 0.004,
    );
    wheels.forEach((w) =>
      w.rotation.set(-t.d / 0.377, w.position.z < 0 ? -t.steer : 0, 0, "YXZ"),
    );
    lights.color.set(
      keys.has("KeyS") || keys.has("Space") ? 0xffad65 : 0xff2412,
    );
    const back = [6.85, 12, -1.48][c.view],
      up = [3.22, 6, 1.32][c.view];
    camera.position.set(r.x(s - back) + t.lane, r.y(s - back) + up, -s + back);
    if (c.view === 2) {
      // Keep the lens ahead of the windshield even while countersteering.
      camera.position
        .set(0, 1.32, -1.52)
        .applyQuaternion(car.quaternion)
        .add(car.position);
    }
    camera.lookAt(
      r.x(s + 13) + t.lane * 0.77 + t.angle * 3,
      r.y(s + 13) + (c.view === 2 ? 1.18 : 0.53),
      -s - 13,
    );
    sky.position.copy(camera.position);
    water.position.z = -s;
    particles.position.set(x, rain ? y - ((t.elapsed * 17) % 9) : 0, -s);
    renderer.render(scene, camera);
  }
  let previousSpeed = 0;
  function frame(now: number) {
    acc += Math.max(0, Math.min(0.2, (now - last) / 1000));
    last = now;
    // Avoid repainting the same stationary landscape while waiting for input.
    const waiting =
      !t.elapsed && !t.auto && !t.steer && !t.braking && !keys.size && !dirty;
    if ((!t.paused && !t.done && !waiting) || dirty) {
      while (acc >= step) {
        tick(t, keys, r, c);
        acc -= step;
      }
      draw();
      dirty = false;
      if (
        now - hud > 80 ||
        t.done ||
        (!t.v && previousSpeed > 0) ||
        (!t.elapsed && !t.steer)
      ) {
        report({ ...t });
        hud = now;
        previousSpeed = t.v;
      }
    } else acc = 0;
    id = requestAnimationFrame(frame);
  }
  function action(k: string) {
    if (k === "style" && !fallback) {
      pool.clear();
      applyStyle();
    }
    if (k === "KeyR") {
      acc = 0;
      last = performance.now();
      keys.clear();
      Object.assign(t, start());
    }
    if (k === "KeyP" && !t.done) {
      keys.clear();
      last = performance.now();
      acc = 0;
      t.paused = !t.paused;
    }
    if (k === "KeyF" && !c.mode) t.auto = !t.auto;
    dirty = true;
    report({ ...t });
  }
  function blur() {
    keys.clear();
    acc = 0;
    last = performance.now();
    if (!t.done && (t.elapsed || t.auto) && !t.paused) action("KeyP");
  }
  function hidden() {
    if (document.hidden) blur();
  }
  document.addEventListener("visibilitychange", hidden);
  window.addEventListener("blur", blur);
  id = requestAnimationFrame(frame);
  return {
    keys,
    action,
    stop() {
      cancelAnimationFrame(id);
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", blur);
      pool.clear();
      mat.dispose();
      texture.dispose();
      scene.traverse((o) => {
        if (
          o instanceof T.Mesh ||
          o instanceof T.Points ||
          o instanceof T.LineSegments
        ) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer?.dispose();
    },
  };
}
