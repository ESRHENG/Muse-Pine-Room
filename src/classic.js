import * as T from "three";

// Rows describe height, half-width, front depth, back depth, and optional side offset.
// The upper trunk and head form a single deformable shell.
const torso = [
  [0.178, 0.004, 0.006, 0.006],
  [0.185, 0.187, 0.184, 0.18],
  [0.216, 0.309, 0.304, 0.292],
  [0.276, 0.385, 0.386, 0.383],
  [0.38, 0.445, 0.452, 0.45],
  [0.51, 0.473, 0.482, 0.477],
  [0.644, 0.474, 0.476, 0.476],
  [0.8, 0.461, 0.448, 0.455],
  [0.942, 0.445, 0.416, 0.439],
  [1.057, 0.433, 0.393, 0.428],
  [1.19, 0.431, 0.385, 0.418],
  [1.318, 0.424, 0.386, 0.399],
  [1.43, 0.399, 0.366, 0.373],
  [1.513, 0.358, 0.332, 0.331],
  [1.578, 0.296, 0.28, 0.27],
  [1.627, 0.215, 0.205, 0.192],
  [1.655, 0.121, 0.121, 0.11],
  [1.664, 0.041, 0.044, 0.038],
  [1.665, 0.002, 0.002, 0.002],
];
const sleeve = [
  [-0.697, 0.002, 0.002, 0.002, 0.214],
  [-0.68, 0.053, 0.051, 0.068, 0.213],
  [-0.634, 0.087, 0.109, 0.117, 0.213],
  [-0.54, 0.102, 0.141, 0.134, 0.204],
  [-0.42, 0.114, 0.149, 0.144, 0.188],
  [-0.29, 0.124, 0.15, 0.15, 0.149],
  [-0.169, 0.133, 0.14, 0.137, 0.093],
  [-0.062, 0.128, 0.12, 0.122, 0.036],
  [0.029, 0.089, 0.085, 0.088, -0.008],
  [0.078, 0.002, 0.002, 0.002, -0.048],
];
const foot = [
  [-0.3, 0.001, 0.002, 0.002],
  [-0.297, 0.115, 0.127, 0.11],
  [-0.28, 0.144, 0.179, 0.143],
  [-0.228, 0.154, 0.189, 0.155],
  [-0.143, 0.171, 0.186, 0.175],
  [-0.039, 0.193, 0.203, 0.196],
  [0.061, 0.117, 0.127, 0.11],
  [0.088, 0.002, 0.003, 0.003],
];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function ease(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const attr = (v, n = 3) => new T.Float32BufferAttribute(v, n);
function sample(rows, t) {
  const at = (i) => rows[clamp(i, 0, rows.length - 1)];
  let j = Math.min(Math.floor(t), rows.length - 2),
    u = t - j;
  const a = at(j - 1),
    b = at(j),
    c = at(j + 1),
    d = at(j + 2);
  return b.map(
    (v, k) =>
      v +
      u *
        0.5 *
        (c[k] -
          a[k] +
          u *
            (2 * a[k] -
              5 * v +
              4 * c[k] -
              d[k] +
              u * (3 * (v - c[k]) + d[k] - a[k]))),
  );
}
export function classic({
  root,
  p,
  node,
  mesh,
  oval,
  line,
  halo,
  decor,
  eyeMat,
  shine,
  rand,
}) {
  const body = node(root),
    base = new T.Bone(),
    head = new T.Bone();
  base.add(head);
  head.position.y = 0.72;
  body.add(base);
  body.updateMatrixWorld(true);
  const bones = new T.Skeleton([base, head]);
  const center = node(head, 0, 0.018, 0);
  const faceWidth =
    0.323 * (1 + (p.round - 50) * 0.0037) * (1 + (p.width - 50) * 0.0026);
  const faceHeight = 0.232,
    faceY = 1.277;
  const scaleX = 1 + (p.build - 50) * 0.0037,
    scaleH = 1 + (p.height - 50) * 0.0018;
  const faceZ = (x, y) =>
    0.413 -
    0.101 * (x / faceWidth) ** 2 -
    0.062 * ((y - faceY) / faceHeight) ** 2 -
    0.038 * (y - faceY);
  const exponent = (v, power) => Math.sign(v) * Math.pow(Math.abs(v), power);
  const faceRadius = (x, y) => {
    const v = (y - faceY) / faceHeight;
    return (
      (Math.abs(x / (faceWidth * (1 - 0.075 * v))) ** 2.7 +
        Math.abs(v) ** (v > 0 ? 2.45 : 3.1)) **
      (1 / 2.7)
    );
  };
  const skinMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.97,
  });
  const fibers = [];
  const fleece = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
  });
  function draw(parent, g, material, animated, shadows) {
    if (!animated) {
      const m = mesh(parent, g, material);
      m.castShadow = shadows;
      return m;
    }
    const pos = g.attributes.position,
      idx = new Uint16Array(pos.count * 4),
      w = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      const v = ease(0.26, 0.505, pos.getY(i));
      idx[4 * i + 1] = 1;
      w[4 * i] = 1 - v;
      w[4 * i + 1] = v;
    }
    g.setAttribute("skinIndex", new T.BufferAttribute(idx, 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(w, 4));
    const m = new T.SkinnedMesh(g, material);
    m.bind(bones, new T.Matrix4());
    m.castShadow = shadows;
    m.receiveShadow = shadows;
    parent.add(m);
    return m;
  }
  function cover(parent, rows, side, tint) {
    const main = rows === torso,
      arm = rows === sleeve,
      cols = main ? 132 : 48,
      n = (rows.length - 1) * (main ? 6 : 4);
    const pos = [],
      rgb = [],
      indices = [],
      masks = [],
      fur = tint.clone(),
      jacket = new T.Color(p.coat);
    for (let j = 0; j <= n; j++) {
      const [h, r, f, b, off = 0] = sample(rows, (j * (rows.length - 1)) / n);
      const waist = main
        ? 1 +
          (scaleX - 1) * (1 - ease(0.82, 1.15, h)) +
          (p.width - 50) * 0.0026 * ease(0.82, 1.15, h)
        : 1;
      for (let i = 0; i < cols; i++) {
        const theta = (i / cols) * Math.PI * 2,
          u = Math.sin(theta),
          v = Math.cos(theta);
        let x = r * u * waist + side * off,
          z = v * (v > 0 ? f : b) * (main ? 1 + (scaleX - 1) * 0.5 : 1),
          y = main ? h - 0.55 : h;
        let shade = 0.97,
          mask = 1;
        if (main && v > 0 && h > 0.91) {
          const d = faceRadius(x, h);
          if (d < 1.32) {
            z = T.MathUtils.lerp(
              faceZ(x, h) - 0.01 + 0.019 * ease(0.965, 1.045, d),
              z,
              ease(1.018, 1.32, d),
            );
            shade *= 0.85 + 0.15 * ease(1, 1.11, d);
            mask = ease(0.958, 1.028, d);
          }
        }
        if (main)
          shade *=
            1 -
            0.29 *
              Math.exp(
                -(
                  (Math.abs(x) - 0.435) ** 2 / 0.009 +
                  (h - 0.64) ** 2 / 0.121 +
                  (z * z) / 0.057
                ),
              );
        else
          shade *=
            0.82 +
            0.18 *
              ease(
                arm ? -0.19 : -0.17,
                arm ? 0.15 : -0.28,
                arm ? -side * u : h,
              );
        if (!main && !arm) z += 0.018;
        pos.push(x, y, z);
        masks.push(mask);
        const suit = main && p.outfit > 1 ? 1 - ease(0.869, 0.884, h) : 0;
        rgb.push(
          ...fur
            .clone()
            .lerp(jacket, suit)
            .multiplyScalar(shade * (0.92 + 0.13 * rand()))
            .toArray(),
        );
        if (j < n) {
          const a = j * cols + i,
            c = j * cols + ((i + 1) % cols);
          indices.push(a, c, a + cols, c, c + cols, a + cols);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", attr(pos));
    geo.setAttribute("color", attr(rgb));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    draw(parent, geo, skinMat, main, true);
    if (p.tuft === 0) return;
    // Tapered strands follow the local surface with a gentle downward comb.
    const N = geo.attributes.normal.array,
      P = [],
      C = [],
      A = [],
      I = [];
    const count = main ? 42500 : arm ? 3950 : 1850;
    for (let i = 0; i < count; i++) {
      const t = 3 * Math.floor((rand() * indices.length) / 3),
        a = indices[t],
        b = indices[t + 1],
        c = indices[t + 2];
      if (masks[a] < 0.01) continue;
      const U = Math.sqrt(rand()),
        V = rand();
      const mix = (values, axis) =>
        values[3 * a + axis] * (1 - U) +
        values[3 * b + axis] * U * (1 - V) +
        values[3 * c + axis] * U * V;
      const x = mix(pos, 0),
        y = mix(pos, 1),
        z = mix(pos, 2),
        nx = mix(N, 0),
        ny = mix(N, 1),
        nz = mix(N, 2);
      const angle = 6.283 * rand(),
        thickness = 0.0009 + 0.0016 * rand(),
        dx = thickness * Math.cos(angle),
        dz = thickness * Math.sin(angle);
      const length =
        (0.00014 + 0.00021 * rand()) *
        p.tuft *
        masks[a] *
        (arm || main ? 1 : ease(-0.3, -0.16, y));
      const sx = (rand() - 0.5) * 0.59,
        sz = (rand() - 0.5) * 0.59;
      const m = P.length / 3;
      P.push(
        x + dx,
        y + 0.0008,
        z + dz,
        x - dx,
        y - 0.0008,
        z - dz,
        x + (nx + sx) * length,
        y + (ny - 0.61) * length,
        z + (nz + sz) * length,
      );
      I.push(m, m + 1, m + 2, m + 2, m + 1, m);
      const k = 0.73 + 0.4 * rand();
      for (let j = 0; j < 3; j++) {
        A.push(nx + sx * 0.17, ny, nz + sz * 0.17);
        const f = k * (j === 2 ? 1.18 : 0.94);
        C.push(f * rgb[3 * a], f * rgb[3 * a + 1], f * rgb[3 * a + 2]);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", attr(P));
    g.setAttribute("color", attr(C));
    g.setAttribute("normal", attr(A));
    g.setIndex(I);
    const hair = draw(parent, g, fleece, main, false);
    hair.raycast = () => {};
    fibers.push(g);
  }
  cover(body, torso, 0, new T.Color(p.fur));
  // Convex face patch, sunk into the plush opening. Blush is vertex color.
  const face = node(center, 0, faceY - 1.288, 0),
    skin = new T.Color(p.face),
    cheek = new T.Color("#f1917e");
  const vertices = [],
    colors = [],
    index = [],
    steps = 100;
  for (let i = 0; i <= 38; i++) {
    const r = i / 38;
    for (let j = 0; j < steps; j++) {
      const a = (j / steps) * Math.PI * 2,
        v = r * exponent(Math.sin(a), 2 / (Math.sin(a) > 0 ? 2.45 : 3.1));
      const x =
          faceWidth * (1 - 0.075 * v) * r * exponent(Math.cos(a), 2 / 2.7),
        y = v * faceHeight;
      const z = faceZ(x, faceY + y) - 0.009 * ease(0.92, 1, r);
      vertices.push(x, y, z);
      const f = Math.exp(
        -(
          ((Math.abs(x) / faceWidth - 0.58) / 0.253) ** 2 +
          ((v + 0.268) / 0.287) ** 2
        ),
      );
      colors.push(
        ...skin
          .clone()
          .lerp(cheek, f * 0.51)
          .multiplyScalar(1 - 0.15 * ease(0.79, 1, r))
          .toArray(),
      );
      if (i < 38) {
        const n = i * steps + j,
          next = i * steps + ((j + 1) % steps);
        index.push(n, n + steps, next, next, n + steps, next + steps);
      }
    }
  }
  const patch = new T.BufferGeometry();
  patch.setAttribute("position", attr(vertices));
  patch.setAttribute("color", attr(colors));
  patch.setIndex(index);
  patch.computeVertexNormals();
  mesh(face, patch, skinMat);
  const eyes = [],
    arms = [],
    feet = [],
    earNodes = [];
  const gap = faceWidth * (0.502 + 0.0027 * (p.gap - 50)),
    er = 0.0355 + (p.size - 50) * 0.00034;
  for (const s of [-1, 1]) {
    const x = s * gap,
      eye = node(face, x, 0, faceZ(x, faceY));
    eyes.push(eye);
    eye.rotation.y = s * 0.266;
    oval(eye, eyeMat, 0, 0, 0, er * 0.95, er, er * 0.65);
    oval(eye, shine, -er * 0.23, er * 0.39, er * 0.571, er * 0.142);
    if (p.extra === 2) halo(face, "#3d3026", x, 0, 0.43, 0.098, 0.009);
  }
  if (p.extra === 2)
    line(face, "#3d3026", 0.009, [
      [-gap + 0.088, 0.024, 0.43],
      [0, 0.039, 0.43],
      [gap - 0.088, 0.024, 0.43],
    ]);
  if (p.mouth === 0)
    line(face, "#34261f", 0.0059, [
      [-0.047, -0.057, 0.411],
      [-0.031, -0.071, 0.411],
      [0, -0.076, 0.41],
      [0.031, -0.071, 0.411],
      [0.047, -0.057, 0.411],
    ]);
  if (p.mouth === 1) {
    oval(face, p.eyes, 0, -0.049, 0.413, 0.016, 0.01, 0.007);
    for (const s of [-1, 1])
      line(face, p.eyes, 0.005, [
        [0, -0.055, 0.411],
        [s * 0.024, -0.073, 0.411],
        [s * 0.047, -0.06, 0.411],
      ]);
  }
  if (p.mouth === 2) oval(face, p.trim, 0, -0.055, 0.42, 0.078, 0.043, 0.051);
  decor(center, 0.424, 0.364, earNodes);
  for (const s of [-1, 1]) {
    const arm = node(body, s * 0.393 * scaleX, 0.403, 0);
    arms.push(arm);
    cover(arm, sleeve, s, new T.Color(p.outfit > 2 ? p.coat : p.fur));
    const leg = node(body, s * 0.213 * scaleX, -0.25, 0);
    feet.push(leg);
    cover(leg, foot, 0, new T.Color(p.feet));
  }
  if (p.outfit === 1 || p.outfit === 3) {
    const collar = halo(body, p.trim, 0, 0.388, 0, 0.439, 0.046);
    collar.rotation.x = Math.PI / 2;
    if (p.outfit === 1)
      oval(body, p.trim, 0.152, 0.223, 0.449, 0.069, 0.204, 0.04).rotation.z =
        0.2;
  }
  if (p.outfit === 2)
    for (const s of [-1, 1]) {
      line(body, p.trim, 0.026, [
        [s * 0.22, 0.138, 0.422],
        [s * 0.264, 0.43, 0.355],
        [s * 0.32, 0.484, 0],
        [s * 0.24, 0.39, -0.37],
        [s * 0.203, 0.09, -0.438],
      ]);
      oval(body, "#fff4db", s * 0.221, 0.162, 0.419, 0.03);
    }
  if (p.outfit === 4)
    for (let i = 0; i < 3; i++)
      oval(body, p.trim, 0, 0.21 - 0.124 * i, 0.469, 0.027);
  const tail = node(body, 0, -0.068, -0.44);
  if (p.tail === 1) oval(tail, p.fur, 0, 0, -0.048, 0.118);
  if (p.tail === 2)
    line(tail, p.fur, 0.048, [
      [0, 0, 0],
      [0.19, 0.032, -0.182],
      [0.4, 0.103, -0.18],
      [0.48, 0.324, -0.132],
    ]);
  body.position.y = 0.55;
  const book = node(body, 0, 0.237, 0.553);
  book.visible = false;
  for (const s of [-1, 1]) {
    const page = node(book, s * 0.134, 0, 0);
    page.rotation.y = -s * 0.36;
    mesh(page, new T.BoxGeometry(0.268, 0.269, 0.035), "#8a3c26");
    mesh(page, new T.BoxGeometry(0.25, 0.246, 0.029), "#fff7e4", 0, 0, -0.03);
  }
  return {
    root,
    label: "原生绒团 · 全身 3D",
    dispose() {
      bones.dispose();
    },
    tick(s) {
      const { rig } = s,
        sit = s.sit || 0,
        sleep = s.sleep || 0,
        cycle = s.cycle || 0;
      // Randomly ordered whole strands allow a stable, cheaper distant view.
      const density = s.low ? 0.14 : s.close === false ? 0.4 : 1;
      for (const g of fibers)
        g.setDrawRange(0, 6 * Math.floor((g.index.count * density) / 6));
      body.scale.y = scaleH * (1 + 0.38 * (rig.body.scale.y - 1));
      body.position.y =
        0.55 * body.scale.y +
        Math.abs(cycle) * 0.039 +
        0.169 * sit -
        0.105 * sleep;
      body.rotation.copy(rig.body.rotation);
      head.rotation.copy(rig.head.rotation);
      head.rotation.y *= 0.84;
      head.rotation.z *= 0.62;
      book.visible = rig.book.visible;
      tail.visible = sit < 0.2 && sleep < 0.2;
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1,
          a = arms[i],
          arm = rig.arms[i];
        eyes[i].scale.y = clamp(rig.eyes[i].scale.y / 0.072, 0.085, 1);
        feet[i].rotation.x = -1.32 * sit + side * cycle * 0.54 + 0.13 * sleep;
        a.rotation.x = arm.rotation.x * 0.79;
        a.rotation.z =
          side * Math.max(0, Math.abs(arm.rotation.z) - 0.1) * 0.717;
        a.scale.y = 1;
        if (s.current === 0 && sit) {
          a.rotation.z = -side * 0.63 * sit;
          a.rotation.x = (-1.15 + 0.056 * side * Math.sin(s.t * 17)) * sit;
          a.scale.y = 1 - 0.15 * sit;
        }
        if (s.current === 3) {
          a.rotation.z = -side * 0.602 * sit;
          a.rotation.x = -1.327 * sit;
          a.scale.y = 1 - 0.12 * sit;
        }
        if (s.current === 1 && !s.moving && i) {
          const t = s.pose ?? 1;
          a.rotation.set(-1.8 * t, 0, -0.747 * t);
          a.scale.y = 1 - 0.18 * t;
        }
        earNodes[i].rotation.x = cycle * 0.075;
      }
    },
  };
}
