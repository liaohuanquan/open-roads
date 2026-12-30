import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function vehicle(model: number) {
  const car = new T.Group(),
    paint = [0xff5014, 0x76c4df, 0xffe9a0][model],
    black = 0x17232e,
    metal = 0xd5d6c5;
  const wheels: T.Mesh[] = [],
    lights = new T.MeshBasicMaterial({ color: 0xff3521 });
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    r = 0.015,
  ) {
    const o = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 1, r),
      new T.MeshStandardMaterial({ color: col, roughness: 0.43 }),
    );
    o.position.set(x, y, z);
    car.add(o);
    return o;
  }
  box(0, 0.39, 0, 1.91, 0.32, 4.24, black, 0.11);
  box(0, 0.69, 0, 2.02, 0.61, 4.34, paint, 0.14);
  box(0, 0.94, 0, 1.97, 0.13, 4.12, paint, 0.055);
  const wagon = model === 1,
    roof = wagon ? 1.65 : model === 2 ? 1.29 : 1.45;
  const cab = box(
    0,
    (roof + 0.96) / 2,
    wagon ? 0.41 : 0.18,
    1.72,
    roof - 0.93,
    wagon ? 2.94 : 2.41,
    0x254351,
    0.09,
  );
  const verts = cab.geometry.attributes.position;
  for (let i = 0; i < verts.count; i++)
    if (verts.getY(i) > 0) {
      verts.setX(i, verts.getX(i) * 0.88);
      verts.setZ(i, verts.getZ(i) * (wagon ? 0.9 : 0.65));
    }
  cab.geometry.computeVertexNormals();
  box(
    0,
    roof,
    wagon ? 0.42 : 0.19,
    1.58,
    0.092,
    wagon ? 2.72 : 1.63,
    paint,
    0.043,
  );
  box(0, 0.68, 2.158, 1.86, 0.31, 0.06, black);
  box(0, 0.4, 2.17, 2.01, 0.114, 0.11, metal);
  box(0, 0.68, 2.205, 0.47, 0.15, 0.02, 0xffedba);
  for (let i = -2; i <= 2; i++)
    box(i * 0.063, 0.68, 2.218, 0.033, 0.083, 0.01, black);
  for (const side of [-1, 1]) {
    box(side * 0.84, 1.14, 0.36, 0.07, 0.43, 0.085, black);
    box(side * 1.035, 1.046, -0.69, 0.21, 0.125, 0.16, paint, 0.04);
    box(side * 0.98, 0.54, 0, 0.07, 0.078, 3.94, black);
    box(side * 0.66, 0.31, 2.14, 0.21, 0.107, 0.22, black);
    box(side * 0.68, 0.68, 2.201, 0.5, 0.158, 0.04, black).material =
      lights as any;
    box(side * 0.68, 0.68, 2.23, 0.026, 0.16, 0.02, black);
    box(side * 0.67, 0.7, -2.16, 0.54, 0.19, 0.045, 0xffffdd);
    if (!wagon) {
      box(side * 0.72, 1.03, 1.92, 0.07, 0.155, 0.12, black);
      box(side * 0.74, 1.2, 1.16, 0.107, 0.56, 0.09, paint).rotation.x = -0.77;
    } else box(side * 0.71, roof + 0.07, 0.42, 0.05, 0.08, 2.68, black);
    for (const z of [-1.37, 1.39]) {
      const tire = new T.Mesh(
        new T.CylinderGeometry(0.377, 0.377, 0.296, 24).rotateZ(Math.PI / 2),
        new T.MeshStandardMaterial({ color: 0x131920 }),
      );
      tire.position.set(side * 0.9, 0.38, z);
      car.add(tire);
      wheels.push(tire);
      const hub = new T.Mesh(
        new T.CylinderGeometry(0.23, 0.23, 0.31, 12).rotateZ(Math.PI / 2),
        new T.MeshStandardMaterial({ color: metal }),
      );
      tire.add(hub);
    }
  }
  if (!wagon) box(0, 1.104, 1.93, 1.93, 0.064, 0.27, black);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.2, 4.54),
    new T.MeshBasicMaterial({
      color: 0x081827,
      transparent: true,
      opacity: 0.55,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.049;
  car.add(shadow);
  return { car, wheels, lights };
}
