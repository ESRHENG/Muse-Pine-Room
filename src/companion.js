import { classic } from "./classic.js";
import * as T from "three";

export const choices = {
  shape: ["分体造型", "原生连体"],
  ears: ["无耳", "圆耳", "尖耳", "长耳", "垂耳"],
  hair: ["自然", "翘毛", "刘海", "双髻", "叶芽"],
  extra: ["无配饰", "耳机", "眼镜", "蝴蝶结", "小皇冠"],
  outfit: ["原色", "围巾", "背带裤", "连帽衫", "短外套"],
  tail: ["无尾", "短尾", "长尾"],
  mouth: ["微笑", "猫嘴", "小喙", "无嘴"],
};
export const colors = {
  fur: "外毛",
  face: "脸颊",
  eyes: "眼睛",
  coat: "衣身",
  trim: "点缀",
  feet: "脚爪",
};
export const measurements = {
  width: "头宽",
  round: "脸宽",
  build: "体宽",
  height: "身长",
  gap: "眼距",
  size: "眼睛大小",
  tuft: "绒毛",
};
export const originalMuse = {
  shape: 1,
  fur: "#e5d6be",
  feet: "#e5d6be",
  face: "#ffebc9",
  eyes: "#160f0d",
  coat: "#8c7063",
  trim: "#c47e59",
  ears: 0,
  hair: 0,
  extra: 0,
  outfit: 0,
  tail: 0,
  mouth: 0,
  width: 50,
  round: 50,
  build: 50,
  height: 50,
  gap: 50,
  size: 50,
  tuft: 66,
};
const demo = {
  shape: 0,
  fur: "#96bdb4",
  face: "#ffe2b5",
  eyes: "#342036",
  coat: "#315b6b",
  trim: "#f9b253",
  feet: "#96bdb4",
  ears: 2,
  hair: 1,
  extra: 0,
  outfit: 2,
  tail: 2,
  mouth: 1,
  width: 55,
  round: 49,
  build: 49,
  height: 46,
  gap: 54,
  size: 58,
  tuft: 50,
};
export function profile(data = {}) {
  const p = { ...(data.shape === 1 ? originalMuse : demo) };
  for (const k in colors) if (/^#[0-9a-f]{6}$/i.test(data[k])) p[k] = data[k];
  for (const k in choices)
    if (Number.isInteger(data[k]) && choices[k][data[k]]) p[k] = data[k];
  for (const k in measurements)
    if (Number.isFinite(data[k]))
      p[k] = Math.max(0, Math.min(100, Math.round(data[k])));
  return p;
}
export function describe(p) {
  return [
    ...Object.keys(choices).map((k) => choices[k][p[k]]),
    ...Object.keys(colors).map((k) => colors[k] + p[k]),
    ...Object.keys(measurements).map((k) => measurements[k] + p[k] + "/100"),
  ].join("、");
}
export function companion(data) {
  const p = profile(data);
  const root = new T.Group();
  root.name = "Muse · full body";
  let seed = 156;
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  function add(parent, node, x, y, z) {
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }
  function node(parent, x = 0, y = 0, z = 0) {
    return add(parent, new T.Group(), x, y, z);
  }
  const mats = new Map();
  function mat(color) {
    if (color.isMaterial) return color;
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.84 }));
    return mats.get(color);
  }
  function mesh(g, geo, color, x = 0, y = 0, z = 0) {
    const m = add(g, new T.Mesh(geo, mat(color)), x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  const sphere = new T.SphereGeometry(1, 30, 22);
  function oval(g, c, x, y, z, a, b = a, d = a) {
    const m = mesh(g, sphere, c, x, y, z);
    m.scale.set(a, b, d);
    return m;
  }
  function line(g, c, w, points) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return mesh(g, new T.TubeGeometry(path, 24, w, 9, false), c);
  }
  function halo(g, c, x, y, z, r, w) {
    return mesh(g, new T.TorusGeometry(r, w, 12, 44), c, x, y, z);
  }
  const dark = "#302739",
    milk = "#fff9ee";
  const shine = new T.MeshBasicMaterial({ color: milk });
  const eyeMat = new T.MeshStandardMaterial({ color: p.eyes, roughness: 0.2 });
  // A soft, tapered surface with short, individually shaded fibers.
  function soft(
    g,
    c,
    x,
    y,
    z,
    a,
    b,
    d,
    taper = 0,
    fluff = 1,
    curve = 0.93,
    blush = false,
  ) {
    const base = node(g, x, y, z),
      geo = new T.SphereGeometry(1, 48, 32);
    function power(n) {
      return Math.sign(n) * Math.pow(Math.abs(n), curve);
    }
    function surface(u, v, w) {
      return [
        power(u) * a * (1 - taper * v),
        power(v) * b,
        power(w) * d * (1 - taper * v),
      ];
    }
    const attr = geo.attributes.position,
      hues = [];
    const tint = new T.Color(c);
    for (let j = 0; j < attr.count; j++) {
      const u = attr.getX(j),
        v = attr.getY(j),
        w = attr.getZ(j);
      attr.setXYZ(j, ...surface(u, v, w));
      if (blush) {
        const t =
          Math.exp(-((Math.abs(u) - 0.57) ** 2 + (v + 0.23) ** 2) * 15) * 0.59;
        hues.push(...tint.clone().lerp(new T.Color(0xff807b), t).toArray());
      }
    }
    geo.computeVertexNormals();
    if (blush) geo.setAttribute("color", new T.Float32BufferAttribute(hues, 3));
    mesh(
      base,
      geo,
      blush
        ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 })
        : c,
    );
    const len = p.tuft * 0.0003 * fluff;
    if (len > 0.001) {
      const pos = [],
        norm = [],
        shade = [];
      const count = Math.floor(a * b * 72000);
      for (let i = 0; i < count; i++) {
        const v = 2 * rand() - 1,
          q = rand() * Math.PI * 2,
          R = Math.sqrt(1 - v * v),
          u = R * Math.cos(q),
          w = R * Math.sin(q);
        const [X, Y, Z] = surface(u, v, w);
        const dx = Math.cos(q) * 0.0036,
          dz = Math.sin(q) * 0.0036;
        const L = len * (0.5 + rand()),
          lift = (rand() - 0.5) * 0.005;
        pos.push(
          X + dz,
          Y - 0.001,
          Z - dx,
          X - dz,
          Y + 0.001,
          Z + dx,
          X + u * L + lift,
          Y + v * L - 0.004,
          Z + w * L,
        );
        const k = 0.83 + rand() * 0.32;
        for (let j = 0; j < 3; j++) {
          norm.push(u, v, w);
          shade.push(k, k, k);
        }
      }
      const f = new T.BufferGeometry();
      for (const [key, arr] of [
        ["position", pos],
        ["normal", norm],
        ["color", shade],
      ])
        f.setAttribute(key, new T.Float32BufferAttribute(arr, 3));
      const fibers = mesh(
        base,
        f,
        new T.MeshStandardMaterial({
          color: c,
          roughness: 1,
          side: T.FrontSide,
          vertexColors: true,
        }),
      );
      fibers.castShadow = false;
    }
    return base;
  }
  if (p.shape === 1)
    return classic({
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
    });
  const W = 0.355 + p.width * 0.00146,
    H = 0.335 + p.height * 0.00093,
    D = W * 0.89;
  const B = 0.247 + p.build * 0.00164,
    L = 0.301 + p.height * 0.00152;
  const body = node(root, 0, 0.55, 0),
    head = node(body, 0, 0.63, 0);
  const center = node(head, 0, 0.045, 0);
  soft(center, p.fur, 0, 0, 0, W, H, D, 0.049, 1, 0.88);
  const fw = W * (0.59 + p.round * 0.0029),
    fh = H * (0.63 + p.round * 0.0017);
  const plate = node(center, 0, -0.019, D * 0.704);
  soft(plate, p.face, 0, 0, 0, fw, fh, 0.139, 0.055, 0, 0.81, true);
  const eyeGroups = [];
  const gap = fw * (0.269 + 0.0026 * p.gap),
    er = 0.022 + 0.0004 * p.size;
  function depth(x, y) {
    return (
      0.139 *
      Math.pow(
        Math.max(0.02, 1 - Math.abs(x / fw) ** 2.46 - Math.abs(y / fh) ** 2.46),
        1 / 2.46,
      )
    );
  }
  for (const side of [-1, 1]) {
    const eye = node(plate, side * gap, 0.014, depth(gap, 0.014));
    eyeGroups.push(eye);
    oval(eye, eyeMat, 0, 0, 0, er * 0.91, er * 1.12, er * 0.66);
    oval(eye, shine, -er * 0.24, er * 0.4, er * 0.56, er * 0.205);
    oval(eye, shine, er * 0.31, -er * 0.26, er * 0.6, er * 0.09);
    if (p.extra === 2)
      halo(
        plate,
        dark,
        side * gap,
        0.012,
        0.178,
        Math.min(0.094, gap * 0.85),
        0.009,
      );
  }
  if (p.extra === 2) {
    line(plate, dark, 0.009, [
      [-gap * 0.36, 0.024, 0.18],
      [0, 0.04, 0.18],
      [gap * 0.36, 0.024, 0.18],
    ]);
  }
  if (p.mouth === 0)
    line(plate, dark, 0.008, [
      [-0.043, -0.054, 0.136],
      [0, -0.078, 0.136],
      [0.043, -0.054, 0.136],
    ]);
  if (p.mouth === 1) {
    oval(plate, dark, 0, -0.037, 0.14, 0.024, 0.015, 0.013);
    for (const s of [-1, 1])
      line(plate, dark, 0.006, [
        [0, -0.047, 0.14],
        [s * 0.027, -0.067, 0.136],
        [s * 0.055, -0.05, 0.137],
      ]);
  }
  if (p.mouth === 2) {
    oval(plate, p.trim, 0, -0.038, 0.162, 0.083, 0.041, 0.067);
    oval(plate, p.trim, 0, -0.079, 0.156, 0.062, 0.027, 0.057);
  }
  const earNodes = [];
  decor(center, W, H, earNodes);
  function decor(center, W, H, earNodes) {
    for (const s of [-1, 1]) {
      let ear = node(center, s * W * 0.642, H * 0.74, -0.036);
      earNodes.push(ear);
      if (p.ears === 1) {
        soft(ear, p.fur, 0, 0, 0, 0.145, 0.147, 0.099, 0, 0.76);
        oval(ear, p.face, 0, 0.009, 0.072, 0.096, 0.093, 0.033);
      } else if (p.ears === 2) {
        ear.rotation.z = -s * 0.36;
        soft(ear, p.fur, 0, 0.035, 0, 0.121, 0.196, 0.099, 0.47, 0.73);
        oval(ear, p.trim, 0, 0.079, 0.073, 0.065, 0.102, 0.023);
      } else if (p.ears === 3) {
        ear.rotation.z = -s * 0.19;
        soft(ear, p.fur, 0, 0.183, 0, 0.109, 0.29, 0.083, -0.04, 0.76);
        oval(ear, p.face, 0, 0.202, 0.065, 0.057, 0.207, 0.028);
      } else if (p.ears === 4) {
        ear.position.set(s * W * 0.846, H * 0.51, 0.035);
        ear.rotation.z = s * 0.24;
        soft(ear, p.fur, 0, -0.195, 0, 0.129, 0.285, 0.129, 0.18, 0.74);
      }
      if (p.extra === 1) {
        const part = node(center, s * W, 0.002, 0);
        part.rotation.y = (s * Math.PI) / 2;
        oval(part, dark, 0, 0, 0, 0.17, 0.183, 0.079);
        oval(part, p.trim, 0, 0, 0.054, 0.141, 0.149, 0.06);
        oval(part, dark, 0, 0, 0.1, 0.101, 0.111, 0.022);
        halo(part, p.trim, 0, 0, 0.121, 0.044, 0.008);
      }
      if (p.hair === 3)
        soft(
          center,
          p.trim,
          s * W * 0.79,
          H * 0.61,
          -0.18,
          0.175,
          0.18,
          0.165,
          0,
          0.74,
        );
    }
    if (p.extra === 1)
      line(
        center,
        dark,
        0.03,
        Array.from({ length: 15 }, (_, i) => [
          (W + 0.028) * Math.cos((i * Math.PI) / 14),
          (H + 0.038) * Math.sin((i * Math.PI) / 14),
          0,
        ]),
      );
    if (p.hair === 1 || p.hair === 4)
      for (const s of [-1, 1])
        oval(
          center,
          p.hair === 4 ? "#79b363" : p.fur,
          s * 0.055,
          H + 0.029,
          0,
          0.059,
          0.116,
          0.05,
        ).rotation.z = -s * 0.76;
    if (p.hair === 2)
      for (let i = -2; i <= 2; i++)
        oval(
          center,
          p.trim,
          i * 0.098,
          H * 0.69 + 0.018 * Math.sin(i * 2),
          W * 0.89 * (0.7 - 0.073 * i * i),
          0.085,
          0.115,
          0.098,
        ).rotation.z = -0.45;
    if (p.extra === 3) {
      const bow = node(center, W * 0.585, H * 0.746, W * 0.89 * 0.66);
      bow.rotation.z = -0.36;
      for (const s of [-1, 1])
        oval(bow, p.trim, s * 0.073, 0, 0, 0.092, 0.077, 0.039);
      oval(bow, milk, 0, 0, 0.029, 0.039);
    }
    if (p.extra === 4) {
      const crown = node(center, 0, H - 0.02, 0);
      mesh(
        crown,
        new T.CylinderGeometry(0.132, 0.112, 0.097, 32),
        p.trim,
        0,
        0.039,
        0,
      );
      for (let i = 0; i < 6; i++) {
        let x = 0.115 * Math.cos(i * 1.047),
          z = 0.115 * Math.sin(i * 1.047);
        mesh(crown, new T.ConeGeometry(0.067, 0.098, 8), p.trim, x, 0.124, z);
        oval(crown, milk, x, 0.17, z, 0.018);
      }
    }
  }
  const clothed = p.outfit > 1;
  const jacket = clothed ? p.coat : p.fur;
  soft(body, jacket, 0, 0.111, 0, B, L, B * 0.91, 0.134, clothed ? 0.16 : 0.98);
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = node(body, s * B * 0.91, 0.263, 0);
    arms.push(arm);
    soft(
      arm,
      p.outfit === 3 || p.outfit === 4 ? p.coat : p.fur,
      s * 0.033,
      -0.122,
      0,
      0.099,
      0.187,
      0.115,
      0.067,
      0.69,
    );
    soft(arm, p.fur, s * 0.049, -0.265, 0.016, 0.087, 0.105, 0.098, 0, 0.63);
    const leg = node(body, s * B * 0.438, -0.026, 0);
    legs.push(leg);
    soft(
      leg,
      p.outfit === 2 ? p.coat : p.fur,
      0,
      -0.119,
      0,
      B * 0.405,
      0.178,
      0.126,
      0,
      0.71,
    );
    leg.shin = node(leg, 0, -0.237, 0);
    soft(leg.shin, p.fur, 0, -0.102, 0, B * 0.364, 0.141, 0.121, 0, 0.72);
    soft(leg.shin, p.feet, 0, -0.192, 0.037, B * 0.433, 0.11, 0.169, 0, 0.5);
    if (p.outfit === 2) {
      line(body, p.trim, 0.026, [
        [s * 0.14, 0.142, B * 0.82],
        [s * 0.173, 0.338, B * 0.53],
        [s * 0.142, 0.4, 0],
        [s * 0.14, 0.19, -B * 0.84],
        [s * 0.14, 0.035, -B * 0.85],
      ]);
      oval(body, milk, s * 0.143, 0.168, B * 0.84, 0.024);
    }
    if (p.outfit === 3) {
      line(body, milk, 0.007, [
        [s * 0.093, 0.332, B * 0.74],
        [s * 0.096, 0.248, B * 0.85],
        [s * 0.086, 0.155, B * 0.935],
      ]);
      oval(body, p.trim, s * 0.086, 0.155, B * 0.935, 0.016);
    }
  }
  if (p.outfit === 2) {
    oval(body, p.coat, 0, 0.021, B * 0.93, 0.118, 0.077, 0.022);
    line(body, p.trim, 0.005, [
      [-0.09, 0.033, B * 0.98],
      [0, 0.022, B * 1.018],
      [0.09, 0.033, B * 0.98],
    ]);
    for (let i = 0; i < 5; i++)
      oval(body, milk, (i - 2) * 0.027, -0.007, B * 0.995, 0.005);
  }
  if (p.outfit === 1 || p.outfit === 3) {
    const scarf = halo(
      body,
      p.outfit === 1 ? p.trim : p.coat,
      0,
      0.306,
      0,
      B * 0.861,
      0.073,
    );
    scarf.rotation.x = Math.PI / 2;
    if (p.outfit === 1) {
      const end = oval(
        body,
        p.trim,
        0.132,
        0.141,
        B * 0.882,
        0.069,
        0.185,
        0.035,
      );
      end.rotation.z = 0.23;
      oval(
        body,
        milk,
        0.156,
        0.062,
        B * 0.969,
        0.061,
        0.016,
        0.008,
      ).rotation.z = 0.23;
    } else oval(body, p.coat, 0, 0.296, -B * 0.62, 0.255, 0.147, 0.177);
  }
  if (p.outfit === 4) {
    oval(body, p.face, 0, 0.107, B * 0.789, 0.127, 0.24, 0.064);
    for (let i = 0; i < 3; i++)
      oval(body, p.trim, 0, 0.206 - 0.096 * i, B * 0.789 + 0.062, 0.019);
  }
  const tail = node(body, 0, -0.049, -B * 0.788);
  if (p.tail === 1) soft(tail, p.fur, 0, 0, -0.068, 0.13, 0.13, 0.126, 0, 1.5);
  if (p.tail === 2) {
    line(tail, p.fur, 0.057, [
      [0, 0, 0],
      [0.1, 0.015, -0.152],
      [0.27, 0.08, -0.247],
      [0.37, 0.25, -0.224],
    ]);
    soft(tail, p.trim, 0.37, 0.265, -0.224, 0.064, 0.087, 0.068, 0, 0.79);
  }
  const book = node(body, 0, 0.165, 0.403);
  book.visible = false;
  for (const s of [-1, 1]) {
    const page = node(book, s * 0.114, 0, 0);
    page.rotation.y = -s * 0.28;
    mesh(page, new T.BoxGeometry(0.234, 0.24, 0.032), "#924130");
    mesh(page, new T.BoxGeometry(0.215, 0.225, 0.03), milk, 0, 0, -0.027);
  }
  return {
    root,
    label:
      "全身 3D · " + choices.ears[p.ears] + " · " + choices.outfit[p.outfit],
    tick(s) {
      const rig = s.rig;
      body.position.copy(rig.body.position);
      body.rotation.copy(rig.body.rotation);
      body.scale.copy(rig.body.scale);
      head.rotation.copy(rig.head.rotation);
      head.position.y = 0.63 + (L - 0.375) * 0.54;
      book.visible = rig.book.visible;
      tail.visible = s.sleep < 0.25 && s.sit < 0.45;
      tail.rotation.y = 0.3 * Math.sin(s.t * 2.6);
      for (let i = 0; i < 2; i++) {
        eyeGroups[i].scale.y = Math.max(
          0.09,
          Math.min(1, rig.eyes[i].scale.y / 0.072),
        );
        arms[i].rotation.copy(rig.arms[i].rotation);
        arms[i].scale.copy(rig.arms[i].scale);
        if (book.visible) {
          arms[i].rotation.z = (i ? 1 : -1) * (-0.3 - (B - 0.32) * 2);
          arms[i].scale.y = 1.27;
        }
        legs[i].rotation.copy(rig.legsBot[i].rotation);
        legs[i].shin.rotation.copy(rig.legsBot[i].userData.shin.rotation);
        earNodes[i].rotation.x =
          0.055 * Math.sin(s.t * 3 + i) + s.cycle * 0.094;
      }
    },
  };
}
