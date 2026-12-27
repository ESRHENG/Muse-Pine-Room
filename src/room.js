import track from "./pine.mp3";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const $ = (id) => document.getElementById(id),
  PI = Math.PI,
  TAU = PI * 2,
  { sin, cos } = Math;
const canvas = $("view"),
  scene = new T.Scene(),
  camera = new T.OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
function fail(text) {
  $("failure").hidden = false;
  $("failure").textContent = text;
}
let renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
} catch (e) {
  fail("此设备未能启动 WebGL 2。请在支持硬件加速的新版浏览器中打开本文件。");
  throw e;
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fail("画面暂时中断，正在等待显卡恢复。");
});
canvas.addEventListener("webglcontextrestored", () => location.reload());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, {
  enableDamping: true,
  dampingFactor: 0.13,
  enablePan: false,
  minPolarAngle: 0.12,
  maxPolarAngle: 1.4,
  minZoom: 0.68,
  maxZoom: 3.6,
});
controls.target.set(0, 1.32, 0);
camera.position.set(8, 9.6, 11.8);
controls.update();
controls.saveState();
const key = "pine-room-v1",
  dateKey = () => new Date().toDateString();
let prefs = {
  light: 0,
  lamp: true,
  curtain: false,
  music: false,
  low: false,
  seconds: 0,
  day: dateKey(),
  auto: true,
  action: 5,
};
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(key)));
} catch {}
// Playback starts only from a deliberate click, never on a page reload.
prefs.music = false;
const vinyl = new Audio();
vinyl.preload = "none";
vinyl.src = track;
vinyl.loop = true;
vinyl.volume = 0.43;
function playRecord() {
  vinyl.play().catch((err) => {
    if (err.name === "AbortError" || !prefs.music) return;
    say("当前环境无法播放，保留转盘动画。");
  });
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
    $("storage").textContent = "偏好和今日计时保存在当前浏览器。";
  } catch {
    $("storage").textContent = "本次打开期间可用，当前环境不允许本地保存。";
  }
}
const hemi = new T.HemisphereLight(0xfff5e3, 0xe3ad87, 1.9),
  sun = new T.DirectionalLight(0xffdfac, 2.1);
scene.add(hemi, sun);
sun.position.set(3, 8, 4);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -6,
  right: 6,
  top: 6,
  bottom: -6,
  near: 0.2,
  far: 20,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.016;
const matCache = new Map(),
  geoCache = new Map();
function group(p, x = 0, y = 0, z = 0, angle = 0) {
  let g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  g.rotation.y = angle;
  return g;
}
function mat(c) {
  if (c.isMaterial) return c;
  if (!matCache.has(c))
    matCache.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.82 }));
  return matCache.get(c);
}
const flat = (c) => new T.MeshBasicMaterial({ color: c });
function mesh(p, g, c, x, y, z) {
  const m = new T.Mesh(g, mat(c));
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = !m.material.isMeshBasicMaterial;
  return m;
}
function box(p, c, x, y, z, w, h, d, r = 0) {
  let k = [w, h, d, r].join(":");
  if (!geoCache.has(k))
    geoCache.set(
      k,
      r
        ? new RoundedBoxGeometry(w, h, d, r > 0.09 ? 3 : 1, r)
        : new T.BoxGeometry(w, h, d),
    );
  return mesh(p, geoCache.get(k), c, x, y, z);
}
const globe = new T.SphereGeometry(1, 18, 12);
function ball(p, c, x, y, z, a, b = a, d = a) {
  const m = mesh(p, globe, c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
function cyl(p, c, x, y, z, r, h, b = r, n = 28) {
  return mesh(p, new T.CylinderGeometry(r, b, h, n), c, x, y, z);
}
function bar(p, c, a, b, r) {
  let u = new T.Vector3(...a),
    v = new T.Vector3(...b),
    m = cyl(
      p,
      c,
      ...u.clone().lerp(v, 0.5).toArray(),
      r,
      u.distanceTo(v),
      r,
      9,
    );
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize());
  return m;
}
function surface(w, h, paint) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d"));
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function quad(p, m, x, y, z, w, h, floor = false) {
  let q = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
  if (floor) q.rotation.x = -PI / 2;
  q.castShadow = false;
  return q;
}
const shadowTex = surface(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.54, "#ffffffa0");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
function shade(p, x, y, z, w, d, opacity = 0.26) {
  let m = new T.MeshBasicMaterial({
    map: shadowTex,
    color: 0x471c0c,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return quad(p, m, x, y, z, w, d, true);
}
// Merge static geometry per material without joining independent interaction targets.
function bake(root) {
  root.updateWorldMatrix(true, true);
  const batches = new Map(),
    inv = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    if (o.isMesh && !o.material.transparent && !o.material.map) {
      let a = batches.get(o.material) || [];
      a.push(o);
      batches.set(o.material, a);
    }
  });
  for (const [m, parts] of batches) {
    if (parts.length < 2) continue;
    const gs = parts.map((o) => {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      o.removeFromParent();
      return g;
    });
    mesh(root, mergeGeometries(gs), m, 0, 0, 0);
    gs.forEach((g) => g.dispose());
  }
}
let seed = 137;
function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const maple = 0xbc7544,
  oak = 0xda995d,
  walnut = 0x76402d,
  cream = 0xffebc8,
  ink = 0x302e39,
  teal = 0x35766e,
  orange = 0xe36231,
  brass = 0xcf8740,
  white = 0xfff6dd;
const floor = group(scene),
  left = group(scene),
  back = group(scene);
shade(scene, 0, -0.48, 0.1, 13.3, 10.7, 0.33);
box(floor, walnut, 0, -0.25, 0, 8.38, 0.36, 6.88, 0.15);
box(floor, oak, 0, -0.13, 0, 8.43, 0.19, 6.93, 0.09);
box(floor, 0x945b3e, 0, -0.055, 0, 8.26, 0.06, 6.76, 0.03);
for (let i = 0; i < 16; i++) {
  let x = -4.1;
  while (x < 4.09) {
    let w = Math.min(4.1 - x, (x === -4.1 ? 1 : 2) + rand() * 1.85);
    let z = -3.35 + ((i + 0.5) * 6.7) / 16;
    box(
      floor,
      [0xe8ae78, 0xeab57e, 0xeaba87, 0xe1a771][i % 4],
      x + w / 2,
      -0.027,
      z,
      w - 0.009,
      0.054,
      0.41,
      0.008,
    );
    for (let j = 0; j < 3; j++)
      box(
        floor,
        0xd99f6b,
        x + w * (0.2 + rand() * 0.6),
        0.001,
        z + rand() * 0.31 - 0.16,
        w * 0.23,
        0.002,
        0.007,
      );
    x += w;
  }
}
box(left, 0xf9dfb9, -4.045, 1.85, 0, 0.18, 3.78, 6.72, 0.035);
box(left, oak, -4.045, 3.75, 0, 0.215, 0.1, 6.78, 0.025);
box(left, maple, -4.04, 1.85, 3.34, 0.2, 3.77, 0.09, 0.03);
box(left, oak, -3.934, 0.13, 0, 0.085, 0.23, 6.65, 0.015);
for (const side of [-1, 1]) {
  box(back, 0xf4d5ab, side * 2.78, 1.85, -3.29, 2.68, 3.78, 0.18, 0.025);
  box(back, oak, side * 2.78, 0.12, -3.17, 2.65, 0.21, 0.09);
  box(back, maple, side * 4.075, 1.87, -3.29, 0.095, 3.77, 0.2, 0.02);
}
box(back, 0xf4d5ab, 0, 3.49, -3.29, 3, 0.5, 0.18);
box(back, oak, 0, 3.75, -3.29, 8.27, 0.1, 0.21, 0.025);
box(back, oak, 0, 0.15, -3.19, 3, 0.28, 0.34, 0.04);
const sky = new T.MeshBasicMaterial();
const skyPane = quad(back, sky, 0, 1.76, -3.32, 3, 3.12);
for (const x of [-1.46, -0.52, 0.52, 1.46])
  box(back, walnut, x, 1.76, -3.22, 0.058, 3.09, 0.1);
for (const y of [0.29, 2.68, 3.28])
  box(back, walnut, 0, y, -3.22, 3, 0.065, 0.1);
bar(back, brass, [-1.97, 3.42, -2.96], [1.97, 3.42, -2.96], 0.033);
const curtains = [-1, 1].map((s) => {
  let g = group(back, s * 1.88, 0, -2.98);
  for (let i = 0; i < 12; i++) {
    let m = box(
      g,
      i % 2 ? 0xffedce : 0xf9d5aa,
      -s * (i + 0.5) * 0.158,
      1.8,
      0.06 * cos(PI * i),
      0.21,
      3.16 + rand() * 0.045,
      0.16,
      0.078,
    );
  }
  g.scale.x = 0.22;
  return g;
});
function panorama(stage, weather) {
  let n = stage === 3,
    wet = weather === "雨" || weather === "雪";
  return surface(800, 800, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 800);
    const colors = [
      ["#80b6d3", "#ffe1b1"],
      ["#63bad8", "#f8edcd"],
      ["#9474a6", "#ffac70"],
      ["#112344", "#817ea4"],
    ][stage];
    g.addColorStop(0, wet ? "#688899" : colors[0]);
    g.addColorStop(0.65, wet ? "#bdd1dc" : colors[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, 800, 800);
    function dot(x, y, r, col) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    if (n)
      for (let i = 0; i < 105; i++)
        dot(800 * rand(), rand() * 475, rand() * 2, "#fff8de");
    if (!wet) {
      dot(632, stage === 2 ? 322 : 251, n ? 40 : 62, n ? "#fffcdb" : "#fff6cf");
      if (n) dot(649, 239, 36, "#34436a");
    }
    if (!n)
      for (let i = 0; i < 11; i++) {
        c.fillStyle = "#fffcdf95";
        c.beginPath();
        c.ellipse(
          rand() * 800,
          100 + rand() * 230,
          45 + rand() * 120,
          5 + rand() * 14,
          0,
          0,
          TAU,
        );
        c.fill();
      }
    for (let i = 0; i < 3; i++) {
      c.fillStyle = (
        n
          ? ["#5b6283", "#344867", "#182943"]
          : stage === 2
            ? ["#c87164", "#96566a", "#4e475c"]
            : ["#83aba4", "#4e8984", "#275862"]
      )[i];
      c.beginPath();
      c.moveTo(0, 800);
      for (let x = 0; x <= 800; x += 4)
        c.lineTo(
          x,
          431 +
            i * 100 +
            65 * sin(x * 0.008 + 2 * i) +
            19 * sin(0.027 * x + i) +
            rand() * 12,
        );
      c.lineTo(800, 800);
      c.fill();
    }
    for (let i = 0; i < 40; i++) {
      let x = rand() * 800,
        y = 660 + rand() * 125;
      c.fillStyle = n ? "#172238" : "#1d4641";
      c.beginPath();
      c.moveTo(x, y - 94);
      c.lineTo(x - 24, y);
      c.lineTo(x + 24, y);
      c.fill();
      if (n) dot(x, y + rand() * 64, 2 + rand() * 3, "#ffd893");
    }
    if (wet)
      for (let i = 0; i < 230; i++) {
        if (weather === "雪")
          dot(rand() * 800, rand() * 800, rand() * 5, "#fff");
        else {
          c.fillStyle = "#ffffff80";
          c.fillRect(rand() * 800, rand() * 800, 2, 18);
        }
      }
  });
}
function plant(p, x, y, z, s = 1) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  cyl(g, 0xb55338, 0, 0.18, 0, 0.24, 0.36, 0.18);
  cyl(g, 0xe78d59, 0, 0.34, 0, 0.26, 0.08);
  cyl(g, walnut, 0, 0.38, 0, 0.23, 0.013);
  for (let i = 0; i < 11; i++) {
    let t = i * 2.4,
      b = 0.51 + rand() * 0.55,
      w = 0.16 + rand() * 0.21;
    let a = [cos(t) * w, b, sin(t) * w];
    bar(g, 0x366647, [0, 0.36, 0], a, 0.014);
    let l = ball(
      g,
      [0x326848, 0x66874b, 0x839944, 0x2b755b][i % 4],
      ...a,
      0.107,
      0.26,
      0.057,
    );
    l.rotation.order = "YXZ";
    l.rotation.y = PI / 2 - t;
    l.rotation.x = 0.66 + rand() * 0.6;
  }
  return g;
}
function books(g, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    let h = 0.21 + rand() * 0.18;
    box(
      g,
      [teal, orange, cream, walnut, 0xd89e37][i % 5],
      x + i * 0.092,
      y + h / 2,
      z,
      0.082,
      h,
      0.22,
      0.009,
    );
    box(g, cream, x + i * 0.092, y + h * 0.72, z + 0.112, 0.066, 0.019, 0.006);
  }
}
function print(p, x, y, z, w, h, angle = 0, alt = false) {
  const g = group(p, x, y, z, angle);
  box(g, walnut, 0, 0, 0, w, h, 0.075, 0.02);
  const tex = surface(300, 380, (c) => {
    c.fillStyle = "#fff2ce";
    c.fillRect(0, 0, 300, 380);
    c.fillStyle = alt ? "#ba5331" : "#eaa642";
    c.beginPath();
    c.arc(alt ? 116 : 180, 141, 77, 0, TAU);
    c.fill();
    for (let i = 0; i < 3; i++) {
      c.fillStyle = (
        alt
          ? ["#e6b774", "#bd633a", "#512d2a"]
          : ["#87a47e", "#488179", "#1d514d"]
      )[i];
      c.beginPath();
      c.moveTo(20, 347);
      for (let j = 20; j <= 280; j++)
        c.lineTo(j, 197 + i * 50 + 34 * sin(j * 0.019 + i * 2));
      c.lineTo(280, 347);
      c.fill();
    }
  });
  quad(
    g,
    new T.MeshStandardMaterial({ map: tex }),
    0,
    0,
    0.041,
    w - 0.09,
    h - 0.09,
  );
}
print(left, -3.91, 2.29, 1.97, 1.11, 1.4, PI / 2);
print(left, -3.91, 2.33, 0.83, 0.8, 1, PI / 2, true);
print(back, 2.87, 2.53, -3.15, 0.97, 1.18, 0, true);
const shelf = group(left, -3.72, 2.26, -1.46, PI / 2);
box(shelf, oak, 0, 0, 0, 2.68, 0.09, 0.47, 0.024);
books(shelf, -0.44, 0.05, 0, 9);
plant(shelf, 1, 0.05, 0, 0.58);
for (let i = 0; i < 3; i++)
  box(
    shelf,
    [orange, teal, white][i],
    -0.94,
    0.095 + i * 0.09,
    0,
    0.43,
    0.089,
    0.29,
    0.016,
  );
const clock = group(back, -2.53, 2.84, -3.14);
function dial(c, r, z) {
  cyl(clock, c, 0, 0, z, r, 0.07).rotation.x = PI / 2;
}
dial(walnut, 0.405, 0);
dial(cream, 0.357, 0.022);
for (let i = 0; i < 12; i++)
  ball(
    clock,
    walnut,
    0.29 * sin((i * PI) / 6),
    0.29 * cos((i * PI) / 6),
    0.066,
    0.017,
  );
const hands = [0.16, 0.25].map((h) => {
  let g = group(clock);
  box(g, ink, 0, h / 2, 0.077, 0.029, h, 0.018);
  return g;
});
plant(floor, -1.99, 0, -2.59, 1.16);
plant(floor, 3.45, 0, 0.91, 1.32);
function legs(g, w, d, h, c = walnut) {
  for (let x of [-1, 1])
    for (let z of [-1, 1])
      cyl(g, c, (x * w) / 2, h / 2, (z * d) / 2, 0.053, h, 0.039);
}
const desk = group(scene, -3.44, 0, -1.18, PI / 2);
legs(desk, 2.27, 0.72, 0.8);
box(desk, oak, 0, 0.81, 0, 2.54, 0.115, 0.96, 0.052);
box(desk, maple, 0.91, 0.615, 0, 0.61, 0.31, 0.77, 0.035);
box(desk, brass, 0.91, 0.62, 0.399, 0.18, 0.046, 0.039, 0.014);
shade(desk, 0, 0.01, 0, 3.13, 1.61);
box(desk, ink, -0.02, 1.02, -0.25, 0.105, 0.33, 0.11, 0.026);
box(desk, ink, 0, 0.9, -0.24, 0.46, 0.046, 0.25, 0.018);
box(desk, ink, 0, 1.4, -0.24, 1.31, 0.79, 0.077, 0.048);
const monitor = flat(0xffffff);
monitor.map = surface(512, 288, (c) => {
  c.fillStyle = "#22303e";
  c.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 12; i++) {
    c.fillStyle = ["#ffba76", "#8bd4c8", "#f1836a", "#f6e1b6"][i % 4];
    c.fillRect(28 + (i % 3) * 20, 23 + i * 21, 55 + rand() * 166, 8);
  }
  c.fillStyle = "#436055";
  c.fillRect(305, 22, 180, 242);
  c.fillStyle = "#9eeeae";
  c.font = "bold 72px sans-serif";
  c.fillText("◡̈", 365, 139);
  c.font = "bold 31px sans-serif";
  c.fillText("MUSE", 350, 190);
});
quad(desk, monitor, 0, 1.402, -0.199, 1.225, 0.695);
box(desk, teal, 0, 0.879, 0.224, 1.21, 0.018, 0.39, 0.008);
box(desk, cream, -0.08, 0.905, 0.22, 0.74, 0.036, 0.26, 0.014);
for (let i = 0; i < 10; i++)
  for (let j = 0; j < 3; j++)
    box(
      desk,
      i === 9 ? orange : 0x756954,
      -0.392 + i * 0.07,
      0.932,
      0.15 + j * 0.07,
      0.056,
      0.014,
      0.05,
    );
ball(desk, white, 0.425, 0.925, 0.24, 0.07, 0.04, 0.105);
function mug(g, x, y, z) {
  cyl(g, orange, x, y + 0.102, z, 0.095, 0.195, 0.08);
  cyl(g, walnut, x, y + 0.201, z, 0.079, 0.009);
  mesh(
    g,
    new T.TorusGeometry(0.058, 0.017, 8, 20),
    orange,
    x + 0.089,
    y + 0.118,
    z,
  );
}
mug(desk, 0.83, 0.87, 0.2);
const lamp = group(scene, -3.59, 0.87, -0.22);
cyl(lamp, teal, 0, 0.05, 0, 0.17, 0.1);
bar(lamp, brass, [0, 0.07, 0], [0, 0.72, 0], 0.03);
bar(lamp, brass, [0, 0.72, 0], [0.23, 0.8, -0.11], 0.031);
cyl(lamp, teal, 0.23, 0.68, -0.11, 0.085, 0.228, 0.209);
const bulb = flat(0xffe384);
ball(lamp, bulb, 0.23, 0.566, -0.11, 0.153, 0.053, 0.153);
function point(g, x, y, z, intensity, range) {
  let l = new T.PointLight(0xffad4d, intensity, range, 1.7);
  l.position.set(x, y, z);
  g.add(l);
  return l;
}
const taskLight = point(lamp, 0.24, 0.49, -0.11, 1.2, 2.8);
const steam = group(desk, 0.83, 1.11, 0.2);
for (let i = 0; i < 3; i++)
  ball(
    steam,
    new T.MeshBasicMaterial({
      color: 0xfff7e5,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    0,
    0,
    0,
    0.025,
    0.058,
    0.025,
  );
const chair = group(scene, -2.53, 0, -1.16, -PI / 2);
cyl(chair, ink, 0, 0.29, 0, 0.055, 0.47);
for (let i = 0; i < 5; i++) {
  let a = (i * TAU) / 5;
  bar(chair, ink, [0, 0.16, 0], [0.34 * cos(a), 0.08, 0.34 * sin(a)], 0.034);
  ball(chair, ink, 0.34 * cos(a), 0.064, 0.34 * sin(a), 0.063);
}
box(chair, teal, 0, 0.53, 0, 0.76, 0.165, 0.68, 0.08);
box(chair, teal, 0, 0.858, -0.31, 0.75, 0.69, 0.134, 0.065);
shade(chair, 0, 0.01, 0, 1, 1);
const sofa = group(scene, -3.26, 0, 1.72, PI / 2);
legs(sofa, 2.21, 0.78, 0.23);
shade(sofa, 0, 0.014, 0, 3.63, 1.92, 0.4);
box(sofa, 0xb04e2d, 0, 0.36, 0, 2.79, 0.4, 1.22, 0.16);
box(sofa, 0xc15a32, 0, 0.84, -0.46, 2.74, 1.05, 0.42, 0.17);
for (const s of [-1, 1]) {
  box(sofa, 0xdf713b, s * 1.246, 0.67, 0.06, 0.34, 0.77, 1.17, 0.155);
  box(sofa, 0xe88447, s * 0.538, 0.597, 0.16, 1.07, 0.245, 0.93, 0.115);
  box(sofa, 0xe37b43, s * 0.55, 1, -0.21, 1.064, 0.83, 0.34, 0.153).rotation.x =
    -0.13;
  const cushion = box(
    sofa,
    s === 1 ? 0xf6be52 : cream,
    s * 0.818,
    0.986,
    0.12,
    0.55,
    0.558,
    0.285,
    0.134,
  );
  cushion.rotation.z = -s * 0.26;
  cushion.rotation.x = -0.22;
}
const rug = group(floor, -1.1, 0.012, 1.73);
box(rug, cream, 0, 0.017, 0, 3.34, 0.026, 2.79, 0.013);
for (const s of [-1, 1])
  for (let i = 0; i < 3; i++) {
    box(
      rug,
      teal,
      0,
      0.033,
      s * (1.29 - i * 0.077),
      3.14,
      0.006,
      i ? 0.021 : 0.056,
    );
    box(
      rug,
      teal,
      s * (1.54 - i * 0.07),
      0.033,
      0,
      i ? 0.021 : 0.056,
      0.006,
      2.56,
    );
  }
for (let i = 0; i < 8; i++)
  for (let s of [-1, 1]) {
    let a = box(
      rug,
      i % 2 ? 0xd68547 : teal,
      -1.24 + i * 0.354,
      0.034,
      s * 0.944,
      0.13,
      0.006,
      0.13,
    );
    a.rotation.y = PI / 4;
  }
const coffee = group(scene, -1.43, 0, 1.73);
shade(coffee, 0.02, 0.052, 0, 1.57, 2.09);
legs(coffee, 0.55, 1.01, 0.48);
box(coffee, oak, 0, 0.493, 0, 0.883, 0.116, 1.43, 0.055);
box(coffee, teal, 0.1, 0.586, 0.269, 0.47, 0.07, 0.37, 0.018).rotation.y = 0.2;
box(coffee, cream, 0.1, 0.632, 0.269, 0.43, 0.03, 0.32, 0.01).rotation.y = 0.2;
plant(coffee, -0.06, 0.553, -0.32, 0.428);
const bed = group(scene, 2.59, 0, -1.41);
shade(bed, 0, 0.008, 0, 3.32, 4.46, 0.41);
box(bed, maple, 0, 0.281, 0, 2.11, 0.43, 3.32, 0.09);
box(bed, oak, 0, 0.75, -1.62, 2.16, 1.47, 0.14, 0.064);
box(bed, white, 0, 0.61, 0, 2.08, 0.413, 3.23, 0.184);
for (let i of [-1, 1])
  box(
    bed,
    cream,
    i * 0.487,
    0.885,
    -1.12,
    0.942,
    0.274,
    0.68,
    0.134,
  ).rotation.x = -0.16;
box(bed, 0x4b8980, 0, 0.815, 0.523, 2.14, 0.296, 2.26, 0.14);
box(bed, 0x88afa2, 0, 0.944, -0.4, 2.13, 0.14, 0.446, 0.064);
box(bed, 0xe8a546, 0, 0.978, 1.01, 2.16, 0.055, 0.76, 0.026);
for (let i = 0; i < 5; i++)
  box(bed, cream, 0, 1.007, 0.737 + 0.132 * i, 2.09, 0.014, 0.025);
const nightstand = group(scene, 1.096, 0, -2.35);
legs(nightstand, 0.56, 0.51, 0.16);
box(nightstand, oak, 0, 0.415, 0, 0.74, 0.56, 0.71, 0.036);
box(nightstand, maple, 0, 0.448, 0.351, 0.638, 0.338, 0.035, 0.01);
ball(nightstand, brass, 0, 0.443, 0.4, 0.054);
cyl(nightstand, brass, 0, 0.89, 0, 0.032, 0.4);
cyl(nightstand, brass, 0, 0.722, 0, 0.17, 0.05);
const linen = new T.MeshStandardMaterial({ color: cream, emissive: 0xffa333 });
cyl(nightstand, linen, 0, 1.172, 0, 0.164, 0.373, 0.299);
const nightLight = point(nightstand, 0, 1.12, 0.14, 1.6, 3);
const player = group(scene, 3.42, 0, 2.257, -PI / 2);
legs(player, 1.36, 0.48, 0.19);
shade(player, 0, 0.012, 0, 2.42, 1.28);
for (let y of [0.21, 0.842])
  box(player, maple, 0, y, 0, 1.66, 0.103, 0.77, 0.032);
for (let x of [-0.78, 0, 0.78])
  box(player, oak, x, 0.526, 0, 0.074, 0.595, 0.734, 0.02);
box(player, walnut, 0, 0.5, -0.34, 1.56, 0.61, 0.065);
for (let j = 0; j < 16; j++)
  box(
    player,
    maple,
    -0.724 + j * 0.097,
    0.517,
    -0.379,
    0.052,
    0.51,
    0.021,
    0.008,
  );
box(player, brass, 0, 0.54, -0.394, 0.23, 0.093, 0.025, 0.011);
books(player, -0.654, 0.267, 0.15, 6);
box(player, teal, 0.39, 0.52, 0.014, 0.63, 0.485, 0.661, 0.045);
for (let x of [0.25, 0.534])
  cyl(player, ink, x, 0.52, 0.356, 0.116, 0.031).rotation.x = PI / 2;
box(player, walnut, -0.219, 0.986, 0, 0.958, 0.17, 0.686, 0.053);
const disc = group(player, -0.286, 1.084, 0);
cyl(disc, ink, 0, 0, 0, 0.304, 0.031);
cyl(disc, orange, 0, 0.019, 0, 0.108, 0.012);
cyl(disc, cream, 0.069, 0.031, 0, 0.023, 0.009);
bar(player, brass, [0.17, 1.14, -0.225], [0, 1.15, 0.08], 0.02);
plant(player, 0.526, 0.898, 0, 0.654);
const pendant = group(back, 3.41, 0, -1.62);
bar(pendant, walnut, [0, 3.728, -1.62], [0, 3.728, 0], 0.027);
const fairy = flat(0xffeba3);
let prev;
for (let i = 0; i <= 24; i++) {
  const pos = [
    -3.86 + (7.76 * i) / 24,
    3.701 - 0.17 * Math.abs(sin((i * PI) / 12)),
    -2.917,
  ];
  if (prev) bar(back, walnut, prev, pos, 0.011);
  prev = pos;
  if (i % 2 === 1) {
    const [x, y, z] = pos;
    cyl(back, brass, x, y - 0.061, z, 0.026, 0.115);
    ball(back, fairy, x, y - 0.143, z, 0.062, 0.079, 0.062);
  }
}

cyl(pendant, walnut, 0, 3.408, 0, 0.016, 0.719);
cyl(pendant, linen, 0, 2.953, 0, 0.105, 0.265, 0.377);
ball(pendant, bulb, 0, 2.8, 0, 0.178, 0.082, 0.178);
const roomLight = point(pendant, 0, 2.67, 0, 1.5, 4);
const stripe = group(floor);
for (let i = 0; i < 3; i++) {
  const q = quad(
    stripe,
    new T.MeshBasicMaterial({
      color: 0xffe2a2,
      transparent: true,
      opacity: 0.245,
      depthWrite: false,
    }),
    -1.12 + i * 0.92,
    0.008,
    -1.149,
    0.832,
    3.4,
    true,
  );
  q.rotation.order = "YXZ";
  q.rotation.y = -0.263;
}
for (let g of [
  floor,
  desk,
  chair,
  lamp,
  sofa,
  coffee,
  bed,
  nightstand,
  player,
  left,
  ...curtains,
])
  bake(g);

// Sprout, a segmented ceramic companion. Local +Z faces forward.
const actor = group(scene),
  body = group(actor, 0, 0.55, 0),
  head = group(body, 0, 0.63, 0);
const porcelain = 0xffefd0,
  visor = 0x202935;
ball(body, porcelain, 0, 0.177, 0, 0.252, 0.297, 0.2);
cyl(body, orange, 0, 0.391, 0, 0.222, 0.116, 0.221);
box(body, orange, 0.149, 0.265, 0.167, 0.102, 0.231, 0.052, 0.024).rotation.z =
  0.26;
box(head, porcelain, 0, 0.064, 0, 0.796, 0.613, 0.633, 0.233);
box(head, visor, 0, 0.052, 0.244, 0.683, 0.443, 0.233, 0.116);
const mint = flat(0x8effde);
const eyes = [],
  arms = [],
  legsBot = [];
box(head, teal, 0, 0.046, -0.315, 0.237, 0.076, 0.017, 0.008);
for (let i = -1; i <= 1; i++) ball(head, mint, i * 0.06, 0.047, -0.328, 0.014);

for (const s of [-1, 1]) {
  eyes.push(ball(head, mint, s * 0.14, 0.067, 0.364, 0.038, 0.072, 0.019));
  ball(head, flat(0xff9868), s * 0.215, -0.026, 0.353, 0.04, 0.014, 0.014);
  ball(head, orange, s * 0.384, 0.035, 0, 0.069, 0.128, 0.132);
  const arm = group(body, s * 0.249, 0.284, 0);
  arms.push(arm);
  ball(arm, teal, 0, -0.092, 0, 0.09, 0.158, 0.092);
  ball(arm, porcelain, 0, -0.234, 0, 0.098, 0.111, 0.102);
  const leg = group(body, s * 0.118, -0.019, 0);
  legsBot.push(leg);
  cyl(leg, ink, 0, -0.122, 0, 0.078, 0.252);
  const shin = group(leg, 0, -0.237, 0);
  cyl(shin, teal, 0, -0.102, 0, 0.076, 0.21);
  box(shin, porcelain, 0, -0.206, 0.031, 0.193, 0.144, 0.266, 0.067);
  leg.userData.shin = shin;
}
bar(head, teal, [0, 0.35, 0], [0.015, 0.501, 0], 0.021);
ball(head, 0x59954b, 0.098, 0.507, 0, 0.135, 0.051, 0.06).rotation.z = 0.42;
ball(head, 0x88b743, -0.068, 0.479, 0, 0.106, 0.047, 0.055).rotation.z = -0.42;
const book = group(body, 0, 0.196, 0.325);
for (let s of [-1, 1]) {
  let b = group(book, s * 0.122, 0, 0, -s * 0.3);
  box(b, 0x8e3f27, 0, 0, 0, 0.247, 0.243, 0.04, 0.016);
  box(b, white, 0, 0, -0.031, 0.215, 0.218, 0.029);
}
const contact = shade(scene, 0, 0.055, 0, 1.17, 0.86, 0.44);
const mixer = new T.AnimationMixer(body);
const breathe = new T.AnimationClip("Breathe", 3.4, [
  new T.NumberKeyframeTrack(".scale[y]", [0, 1.68, 3.4], [1, 1.027, 1]),
]);
mixer.clipAction(breathe).play();
const blinkMixer = new T.AnimationMixer(head);
for (const [i, e] of eyes.entries()) e.name = "eye" + i;
const blink = new T.AnimationClip(
  "Blink",
  4.85,
  eyes.map(
    (e) =>
      new T.NumberKeyframeTrack(
        e.name + ".scale[y]",
        [0, 3.1, 3.18, 3.28, 4.85],
        [0.072, 0.072, 0.007, 0.072, 0.072],
      ),
  ),
);
blinkMixer.clipAction(blink).play();
const vec = (x, z, y = 0) => new T.Vector3(x, y, z),
  lobby = vec(0.03, 0.02);
const places = [
  [vec(-1.535, -0.428), vec(-2.615, -0.445), vec(-2.669, -1.16, 0.203)],
  [vec(0.25, -0.4)],
  [vec(-0.414, -1.32), vec(-0.414, -2.39)],
  [
    vec(-1.43, 0.427),
    vec(-2.24, 0.427),
    vec(-2.246, 1.72),
    vec(-2.987, 1.72, 0.31),
  ],
  [
    vec(0.838, -0.813),
    vec(1.281, -1.303, 0.16),
    vec(1.79, -1.49, 0.95),
    vec(2.39, -1.644, 0.97),
  ],
  [vec(0.393, 0.724)],
];
const headings = [-PI / 2, 0.42, PI, PI / 2, 0, 0.565];
const labels = ["工作", "思考", "散步", "阅读", "睡觉", "庆祝"],
  verbs = ["敲键盘", "想事情", "看风景", "读本书", "睡觉中", "挥挥手"];
let current = 5,
  wanted = 5,
  path = [],
  pose = 0,
  phase = "settle",
  walk = 0,
  wave = 0,
  elapsed = 0,
  mode = "auto",
  liveAt = 0,
  liveStatus = "",
  next = 9,
  finished = false;
actor.position.copy(places[5][0]);
actor.rotation.y = 0.565;

function setAction(id) {
  if (id === wanted) {
    if (id === 5 && phase === "settle") {
      elapsed = 0;
      finished = false;
    }
    return;
  }
  wanted = id;
  elapsed = 0;
  finished = false;
  if (phase === "walk") {
    // Retrace visited waypoints up to the central junction before taking another branch.
    if (path.some((v) => v.equals(lobby)))
      path = path.slice(0, path.findIndex((v) => v.equals(lobby)) + 1);
    else
      path = [
        ...places[current]
          .slice(0, places[current].length - path.length)
          .reverse(),
        lobby,
      ];
    path.push(...places[id]);
    current = id;
  } else if (current !== id) {
    phase = "rise";
  }
  sync();
}
function turnTo(angle, dt) {
  actor.rotation.y +=
    Math.atan2(sin(angle - actor.rotation.y), cos(angle - actor.rotation.y)) *
    (1 - Math.exp(-dt * 10));
}
function advance(dt, t, realDt = dt) {
  const p = actor.position;
  if (phase === "rise") {
    pose = Math.max(0, pose - dt * 2.2);
    if (!pose) {
      path = [
        ...places[current].slice(0, -1).reverse(),
        lobby,
        ...places[wanted],
      ];
      phase = "walk";
      current = wanted;
    }
  }
  if (phase === "walk") {
    const dir = path[0].clone().sub(p),
      dist = dir.length(),
      step = dt * 1.86;
    if (dist < step + 0.001) {
      p.copy(path.shift());
      if (!path.length) {
        phase = "settle";
        elapsed = 0;
        if ([0, 3].includes(current)) pose = 0.63;
      }
    } else {
      turnTo(
        path.length === 1 && dist < 0.72
          ? headings[current]
          : Math.atan2(dir.x, dir.z),
        dt,
      );
      p.addScaledVector(dir, step / dist);
      walk += step * 6.7;
    }
  } else {
    turnTo(headings[current], dt);
    if (phase === "settle") {
      pose = Math.min(1, pose + dt * 1.8);
      elapsed += dt;
    }
  }
  const moving = phase === "walk",
    sleep = current === 4 ? pose : 0,
    sit = [0, 3].includes(current) ? pose : 0;
  const nearSeat =
    moving && path.length === 1 && [0, 3].includes(current)
      ? Math.max(0, 1 - p.distanceTo(path[0]) / 0.57)
      : 0;
  const cycle = moving ? sin(walk) : 0,
    think = current === 1 ? pose : 0,
    typing = current === 0 ? pose : 0,
    read = current === 3 ? pose : 0;
  const celebrate = current === 5 && elapsed < 4 ? pose : 0,
    hi = wave > 0 ? Math.min(1, wave * 3, (2.1 - wave) * 4) : 0;
  wave = Math.max(0, wave - dt);
  const greeting = Math.max(celebrate, hi),
    stretch = celebrate && elapsed < 1.4 ? celebrate : 0;
  mixer.update(dt);
  blinkMixer.update(dt);
  body.position.y =
    0.555 +
    Math.abs(cycle) * 0.054 +
    0.027 * sit -
    0.264 * sleep +
    0.082 * sin(PI * nearSeat);
  body.rotation.x = (-PI / 2) * sleep + 0.107 * typing + 0.085 * think;
  head.rotation.y = 0.18 * sin(t * 0.88) + think * 0.27 * sin(t * 0.49);
  head.rotation.x = 0.162 * read - 0.225 * think + 0.04 * sin(t * 1.42);
  head.rotation.z = 0.08 * sin(t * 1.14) + think * 0.128;
  for (let i = 0; i < 2; i++) {
    let sign = i ? 1 : -1,
      leg = legsBot[i],
      arm = arms[i],
      lift = i ? greeting : stretch;
    leg.rotation.x =
      -1.55 * Math.max(sit, nearSeat * 0.68) +
      sign * cycle * 0.58 * (1 - nearSeat) +
      0.31 * sleep;
    leg.userData.shin.rotation.x =
      1.44 * Math.max(sit, nearSeat * 0.5) + Math.max(0, -sign * cycle) * 0.47;
    arm.scale.y = 1 + 0.44 * typing;
    arm.rotation.x =
      -(1.635 + sign * 0.113 * sin(17 * t)) * typing -
      1.33 * read -
      (i ? 2.36 : 0.93) * think -
      sign * cycle * 0.6 -
      0.18 * sleep;
    arm.rotation.z =
      sign *
      (0.1 +
        0.14 * sleep -
        0.22 * read -
        (i ? 0.32 : 0) * think +
        lift * (2.33 + 0.27 * sin(10 * t)));
    if (lift) arm.rotation.x *= 1 - lift;
    if (sleep > 0.62) eyes[i].scale.y = 0.008;
  }
  book.visible = read > 0.82;
  contact.position.set(p.x, 0.059, p.z);
  contact.visible = p.y < 0.12;
  if (phase === "settle" && pose === 1 && current === 0) {
    prefs.seconds += realDt;
  }
  if (mode === "live" && Date.now() - liveAt > 120000) {
    mode = "auto";
    liveAt = 0;
    next = 0;
    say("联动已过期，恢复自然作息");
  }
  if (phase === "settle" && pose === 1) {
    if (current === 2 && mode !== "live" && elapsed > 6.3 && next > 5) {
      const scenic = places[2];
      const nextStop = p.x > 0 ? vec(-0.414, -2.39) : vec(0.36, -2.39);
      scenic[scenic.length - 1] = nextStop;
      phase = "walk";
      path = [nextStop];
      elapsed = 0;
    }
    next -= dt;
    if (mode === "demo" && next <= 0) {
      next = 6;
      setAction((current + 1) % 6);
    } else if (mode === "auto" && next <= 0) {
      rhythm();
    } else if (current === 5 && elapsed > 5 && !finished) {
      finished = true;
      sync();
    }
  }
}
function rhythm() {
  const h = new Date().getHours(),
    night = h >= 23 || h < 7;
  const pool = night
    ? [4]
    : h < 10
      ? [2, 0, 1]
      : h < 18
        ? [0, 1, 2, 3, 0]
        : [3, 2, 1];
  const options = pool.filter((v) => v !== wanted);
  setAction(
    options.length ? options[Math.floor(rand() * options.length)] : pool[0],
  );
  next = night ? 45 : 24 + rand() * 34;
}
const symbols = {
  logo: "M3 11 12 3l9 8v9H3z M8 14v2m8-2v2m-6 1q2 2 4 0",
  work: "M3 5h18v12H3zM8 21h8m-4-4v4M7 9l2 2-2 2m5 0h4",
  think:
    "M9 18h6m-5 3h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7M12 15v-5l2-2m-2 2-2-2",
  walk: "M13 4a1.6 1.6 0 1 0 0-.1M5 13l2-4 5-2 3 4 4 1M12 7l-2 7 5 2 2 5M10 14l-2 5-4 2",
  read: "M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
  sleep: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11M16 3v6m-3-3h6m1 4v3m-1.5-1.5h3",
  done: "M3 21l4-13 9 9zM6 12l6 6M11 6l1-4m4 6 4-4m-2 8 4-2M7 3v1m14 12v1",
  reset: "M4 11a8 8 0 1 1 1 6M4 4v7h7",
  focus:
    "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  settings:
    "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  cloud: "M7 19a5 5 0 1 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1-1 8z",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  symbols[k] +
  '"/></svg>';
$("logo").innerHTML = icon("logo");
function button(p, html, label, click) {
  let b = document.createElement("button");
  b.innerHTML = html;
  b.title = label;
  b.setAttribute("aria-label", label);
  b.onclick = click;
  $(p).append(b);
  return b;
}
function manual(id) {
  mode = "manual";
  prefs.auto = false;
  prefs.action = id;
  setAction(id);
  if (id === 5) {
    wave = 2.1;
    elapsed = 0;
  }
  save();
  sync();
}
let dock = ["work", "think", "walk", "read", "sleep", "done"].map((s, i) =>
  button("dock", icon(s) + labels[i], labels[i], () => manual(i)),
);
let focus = false;
function reset() {
  focus = false;
  controls.enableDamping = false;
  controls.update();
  controls.reset();
  controls.enableDamping = true;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
}
function follow() {
  if (focus) {
    reset();
    return;
  }
  focus = true;
  camera.zoom = 1.94;
  camera.updateProjectionMatrix();
}
function openSettings() {
  sync();
  $("settings").showModal();
  $("settings").scrollTop = 0;
}
button("tools", icon("focus"), "跟随角色", follow);
button("tools", icon("reset"), "恢复视角", reset);
button("tools", icon("settings"), "房间设置", openSettings);
$("close").onclick = () => $("settings").close();
$("weather").onclick = openSettings;
const lights = ["自动", "清晨", "白天", "黄昏", "夜晚"].map((s, i) =>
  button("light", s, s, () => {
    prefs.light = i;
    sync();
    save();
  }),
);
const pressed = (b, on) => b.setAttribute("aria-pressed", !!on);
let weather = "",
  detail = "天气未开启",
  slot = -1,
  lastSky = "",
  asleep = false;
function lightScene() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const stage = prefs.light
    ? prefs.light - 1
    : h < 5.5
      ? 3
      : h < 8
        ? 0
        : h < 16.75
          ? 1
          : h < 19
            ? 2
            : 3;
  const dark = stage === 3,
    sleep = phase === "settle" && current === 4 && pose > 0.6;
  if (slot !== stage || lastSky !== weather) {
    slot = stage;
    lastSky = weather;
    sky.map?.dispose();
    sky.map = panorama(stage, weather);
    sky.needsUpdate = true;
    document.body.classList.toggle("dark", dark);
    document.body.style.background =
      stage === 2
        ? "radial-gradient(ellipse at 50% 38%,#ffe1b9,#d9a28d)"
        : stage === 0
          ? "radial-gradient(ellipse,#fff4d9,#d8e3de)"
          : "";
    hemi.color.set([0xffefd9, 0xfff5e3, 0xffd3b6, 0xadbcff][stage]);
    hemi.groundColor.set(dark ? 0xaa7996 : 0xe3ad87);
    sun.color.set([0xffd5a4, 0xffe5c3, 0xffae69, 0xb9ccff][stage]);
  }
  asleep = sleep;
  if (asleep && prefs.music) {
    vinyl.pause();
    prefs.music = false;
    pressed($("music"), false);
  }
  hemi.intensity = [1.85, 2.01, 1.64, sleep ? 0.96 : 1.25][stage];
  sun.intensity = [1.57, 1.95, 1.54, 0.55][stage];
  stripe.visible = !dark && weather !== "雨" && weather !== "雪";
  taskLight.intensity = prefs.lamp && !sleep ? 1.38 : 0;
  fairy.color.set(sleep ? 0x91826d : dark ? 0xffcd7c : 0xfff6ce);
  bulb.color.set(taskLight.intensity ? 0xffeb94 : 0xb49976);
  const power = sleep ? 0 : dark ? 1 : 0.46;
  linen.emissiveIntensity = power;
  nightLight.intensity = power * 2.22;
  roomLight.intensity = power * 2.45;
  monitor.color.set(sleep ? 0x111111 : 0xffffff);
}
function sync() {
  dock.forEach((b, i) => pressed(b, i === wanted));
  lights.forEach((b, i) => pressed(b, i === prefs.light));
  for (const k of ["music", "curtain", "lamp"]) pressed($(k), prefs[k]);
  pressed($("quality"), prefs.low);
  pressed($("demo"), mode === "demo");
  pressed($("auto"), mode === "auto");
  pressed($("live"), mode === "live");
  $("source").textContent = {
    auto: "作息 · 模拟",
    manual: "手动",
    demo: "演示 · 模拟",
    live: "任务联动",
  }[mode];
  $("state").textContent =
    phase === "walk"
      ? "走动中"
      : phase === "rise"
        ? "起身中"
        : finished
          ? "自在休息"
          : verbs[current];
  $("connection").textContent =
    Date.now() - liveAt <= 120000
      ? "已收到宿主状态，任务联动可用。"
      : "未收到 Muse 任务状态。可用自然作息、循环演示或手动控制。";
  $("weather").innerHTML = icon("cloud");
  $("weather").append(document.createTextNode(detail));
  $("forecast").textContent = detail;
  $("locate").disabled = detail === "正在查询";
  lightScene();
}
const pages = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
if (pages) {
  const name = location.pathname.split("/")[1];
  if (/^[a-z0-9_.-]+$/i.test(name) && name !== "index.html")
    $("repo").value = "https://github.com/" + pages[1] + "/" + name;
}
$("copy").onclick = async () => {
  const src = $("repo").value.trim(),
    m = src.match(
      /^https:\/\/github\.com\/([a-z0-9-]+)\/([a-z0-9_.-]+)\/?(?:[?#].*)?$/i,
    );
  $("copyText").hidden = true;
  if (src && (!m || !m[2].replace(/\.git$/i, "").replace(/\./g, ""))) {
    $("copyResult").textContent = "请填 GitHub 仓库首页，或留空并附上本文件。";
    return;
  }
  const target = src
    ? "请读取 https://github.com/" +
      m[1] +
      "/" +
      m[2].replace(/\.git$/i, "") +
      " 的 README.md，按其中的创建指令使用仓库源码"
    : "请使用我附上的自包含 HTML 文件，保留内嵌的 Three.js 和完整交互";
  const msg =
    target +
    "，在我的 Muse Spaces 新建可交互的私人 3D 松间公寓。直接创建并自检，给我入口。没有真实任务信号时保留模拟标识。";
  $("copyText").value = msg;
  $("copyText").hidden = false;
  $("copyResult").textContent = "可长按选择并复制下方指令。";
  try {
    await navigator.clipboard.writeText(msg);
    $("copyResult").textContent = src
      ? "已复制，粘贴到 Muse 即可。"
      : "已复制，请同时附上这个 HTML 文件。";
  } catch {
    $("copyResult").textContent = "请复制下方文字。";
    $("copyText").value = msg;
    $("copyText").hidden = false;
    $("copyText").select();
  }
};
let until = 0;
function say(s) {
  $("bubble").textContent = s;
  $("bubble").hidden = false;
  until = performance.now() + 2650;
}
function greet() {
  wave = 2.1;
  say(
    asleep
      ? "嘘，做个好梦。"
      : current === 0
        ? "在忙呢，给你留了咖啡。"
        : ["嗨，欢迎回家！", "来窗边看看山吧。", "今天也辛苦啦。"][
            Math.floor(rand() * 3)
          ],
  );
}
function toggle(k) {
  if (k === "lamp" && asleep) {
    manual(1);
    prefs.lamp = true;
  } else prefs[k] = !prefs[k];
  if (k === "music") {
    if (prefs.music) {
      manual(3);
      playRecord();
    } else vinyl.pause();
  }
  save();
  sync();
}
for (const k of ["music", "curtain", "lamp"]) $(k).onclick = () => toggle(k);
$("quality").onclick = () => {
  prefs.low = !prefs.low;
  resize();
  save();
  sync();
};
$("auto").onclick = () => {
  mode = "auto";
  prefs.auto = true;
  rhythm();
  save();
  sync();
  $("settings").close();
};
$("demo").onclick = () => {
  mode = "demo";
  next = 6;
  setAction(0);
  sync();
  $("settings").close();
};
// Optional same-document adapter. No network listener or credential access.
const statuses = new Map([
  ["working", 0],
  ["thinking", 1],
  ["waiting", 2],
  ["idle", 3],
  ["sleeping", 4],
  ["completed", 5],
]);
function ingest(status) {
  if (!statuses.has(status)) return false;
  liveStatus = status;
  liveAt = Date.now();
  if (mode === "auto" || mode === "live") {
    mode = "live";
    if (wanted !== statuses.get(status)) setAction(statuses.get(status));
  }
  sync();
  return true;
}
window.MuseRoom = Object.freeze({ setTaskStatus: ingest });
$("live").onclick = () => {
  if (Date.now() - liveAt > 120000) {
    $("connection").textContent =
      "尚无有效信号。请由宿主接入真实状态，当前模式保持不变。";
    return;
  }
  mode = "live";
  setAction(statuses.get(liveStatus));
  $("settings").close();
  sync();
};
let seq = 0,
  weatherTimer,
  request;
function stopWeather() {
  seq++;
  clearTimeout(weatherTimer);
  request?.abort();
  weather = "";
  detail = "天气未开启";
  sync();
}
$("clear").onclick = stopWeather;
$("locate").onclick = () => {
  stopWeather();
  const id = seq;
  detail = "正在查询";
  sync();
  const error = () => {
    if (seq === id) {
      weather = "";
      detail = "天气不可用";
      sync();
    }
  };
  if (!navigator.geolocation) return error();
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(1),
        lon = pos.coords.longitude.toFixed(1);
      async function update() {
        if (seq !== id) return;
        request = new AbortController();
        const timeout = setTimeout(() => request.abort(), 10000);
        try {
          let r = await fetch(
            "https://api.open-meteo.com/v1/forecast?latitude=" +
              lat +
              "&longitude=" +
              lon +
              "&current=temperature_2m,weather_code",
            {
              signal: request.signal,
              credentials: "omit",
              referrerPolicy: "no-referrer",
            },
          );
          if (!r.ok) throw Error();
          let { temperature_2m: v, weather_code: c } = (await r.json()).current;
          if (seq !== id) return;
          if (!Number.isFinite(c) || !Number.isFinite(v)) throw Error();
          weather =
            c === 0
              ? "晴"
              : c <= 3
                ? "多云"
                : c < 50
                  ? "雾"
                  : (c >= 71 && c <= 77) || c === 85 || c === 86
                    ? "雪"
                    : "雨";
          detail = weather + " " + Math.round(v) + "°C";
          sync();
        } catch {
          error();
        } finally {
          clearTimeout(timeout);
          if (seq === id) weatherTimer = setTimeout(update, 1800000);
        }
      }
      update();
    },
    error,
    { timeout: 10000, maximumAge: 300000, enableHighAccuracy: false },
  );
};
const ray = new T.Raycaster(),
  mouse = new T.Vector2(),
  targets = new Map();
function bind(g, label, doIt) {
  targets.set(g, { label, doIt });
}
bind(actor, "打招呼", greet);
bind(sofa, "去看书", () => manual(3));
bind(coffee, "在沙发上看书", () => manual(3));
bind(bed, "去睡觉", () => manual(4));
bind(desk, "开始工作", () => manual(0));
bind(chair, "坐到电脑前", () => manual(0));
bind(lamp, "开关台灯", () => toggle("lamp"));
bind(player, "转动或停止黑胶", () => toggle("music"));
bind(skyPane, "去看风景", () => manual(2));

curtains.forEach((c) => bind(c, "开合窗帘", () => toggle("curtain")));
function pick(e) {
  mouse.set(
    (e.clientX / innerWidth) * 2 - 1,
    1 - (e.clientY / innerHeight) * 2,
  );
  ray.setFromCamera(mouse, camera);
  for (const hit of ray.intersectObjects(scene.children, true)) {
    let o = hit.object,
      a = null,
      visible = true;
    if (o.material.transparent) continue;
    while (o) {
      if (!o.visible) visible = false;
      if (targets.has(o)) a = targets.get(o);
      o = o.parent;
    }
    if (visible) return a;
  }
}
let start = null,
  touches = new Set(),
  hover;
canvas.addEventListener("pointerdown", (e) => {
  touches.add(e.pointerId);
  start = touches.size === 1 ? [e.clientX, e.clientY] : null;
  $("tip").hidden = true;
});
canvas.addEventListener("pointermove", (e) => {
  if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 7)
    start = null;
  if (e.pointerType !== "mouse" || e.buttons) return;
  hover = pick(e);
  canvas.style.cursor = hover ? "pointer" : "grab";
  $("tip").hidden = !hover;
  if (hover) {
    $("tip").textContent = hover.label;
    $("tip").style.left =
      Math.max(74, Math.min(innerWidth - 74, e.clientX)) + "px";
    $("tip").style.top = e.clientY - 14 + "px";
  }
});
canvas.onpointerleave = () => ($("tip").hidden = true);
window.addEventListener("pointerup", (e) => {
  touches.delete(e.pointerId);
  if (
    start &&
    e.target === canvas &&
    Math.hypot(e.clientX - start[0], e.clientY - start[1]) <= 7
  )
    pick(e)?.doIt();
  start = null;
});
window.addEventListener("pointercancel", (e) => {
  touches.delete(e.pointerId);
  start = null;
});
function resize() {
  let w = innerWidth,
    h = innerHeight,
    ratio = w / h;
  let size = Math.max(
    11.42 / ratio,
    9.08 / (h < 560 && ratio > 1 ? 0.818 : 0.815),
  );
  camera.left = (-size * ratio) / 2;
  camera.right = -camera.left;
  camera.top = size / 2;
  camera.bottom = -camera.top;
  camera.setViewOffset(w, h, 0, Math.round(h < 560 ? 12 : 27), w, h);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      prefs.low ? 1 : 1.85,
      Math.sqrt(3500000 / (w * h)),
    ),
  );
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = !prefs.low;
}
window.addEventListener("resize", resize);
function updateClock() {
  const d = new Date(),
    pad = (n) => String(n).padStart(2, "0");
  $("time").textContent = pad(d.getHours()) + ":" + pad(d.getMinutes());
  $("date").textContent =
    d.getMonth() +
    1 +
    "月" +
    d.getDate() +
    "日 周" +
    "日一二三四五六"[d.getDay()];
  hands[0].rotation.z = (-(d.getHours() + d.getMinutes() / 60) * PI) / 6;
  hands[1].rotation.z = (-d.getMinutes() * PI) / 30;
  if (prefs.day !== dateKey()) {
    prefs.day = dateKey();
    prefs.seconds = 0;
  }
  let sec = Math.floor(prefs.seconds);
  $("timer").textContent =
    "工作 " +
    (sec >= 3600 ? pad(Math.floor(sec / 3600)) + ":" : "") +
    pad(Math.floor(sec / 60) % 60) +
    ":" +
    pad(sec % 60);
  sync();
}
let last = 0,
  lastClock = 0,
  lastSave = 0,
  time = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
function frame(ms) {
  requestAnimationFrame(frame);
  if (document.hidden || ms - last < 1000 / (prefs.low || reduce ? 20 : 45) - 1)
    return;
  const realDt = Math.min(2, (ms - last) / 1000),
    dt = Math.min(0.16, realDt);
  time += dt;
  last = ms;
  let before = phase;
  advance(dt, time, realDt);
  if (before !== phase || ms - lastClock > 950) {
    lastClock = ms;
    updateClock();
  }
  if (ms - lastSave > 12000) {
    lastSave = ms;
    save();
  }
  if (prefs.music && !asleep) disc.rotation.y -= dt * 3.4;
  steam.visible = !asleep && !reduce && !prefs.low;
  steam.children.forEach((p, i) => {
    let v = (time * 0.38 + i / 3) % 1;
    p.position.y = v * 0.41;
    p.position.x = 0.051 * sin(v * 6);
    p.material.opacity = 0.42 * sin(v * PI);
  });
  curtains.forEach(
    (g) =>
      (g.scale.x +=
        ((prefs.curtain ? 1 : 0.22) - g.scale.x) * (1 - Math.exp(-5 * dt))),
  );
  stripe.visible =
    slot !== 3 && weather !== "雪" && weather !== "雨" && !prefs.curtain;
  if (focus) {
    const dest = actor.position
      .clone()
      .add(vec(0, 0, 1.04))
      .sub(controls.target)
      .multiplyScalar(1 - Math.exp(-dt * 5));
    controls.target.add(dest);
    camera.position.add(dest);
  }
  controls.update();
  left.visible = camera.position.x > controls.target.x - 1.8;
  back.visible = camera.position.z > controls.target.z - 1.8;
  left.visible = left.visible && camera.position.x > -3.91;
  back.visible = back.visible && camera.position.z > -3.14;
  if (ms > until) $("bubble").hidden = true;
  if (!$("bubble").hidden) {
    let screen = head.getWorldPosition(new T.Vector3());
    screen.y += 0.74;
    screen.project(camera);
    $("bubble").style.left =
      Math.min(
        innerWidth - 101,
        Math.max(101, ((screen.x + 1) * innerWidth) / 2),
      ) + "px";
    $("bubble").style.top =
      Math.max(62, ((1 - screen.y) * innerHeight) / 2) + "px";
  }
  renderer.render(scene, camera);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) vinyl.pause();
  else if (prefs.music && !asleep) playRecord();
  last = performance.now();
  save();
});
window.addEventListener("pagehide", () => {
  vinyl.pause();
  save();
});
resize();
updateClock();
save();
if (!prefs.auto && labels[prefs.action]) manual(prefs.action);
else say("嗨，欢迎回家！");
requestAnimationFrame(frame);
