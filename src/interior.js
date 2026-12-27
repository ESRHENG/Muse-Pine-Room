// Additional walls and ceiling are visible only to the eye-level camera.
import * as T from "three";
export function indoor({ canvas, controls, onChange }) {
  const camera = new T.PerspectiveCamera(65, 1, 0.028, 35);
  const spots = [
    [1.45, 1.68, 2.79, -0.85, 1, -0.65],
    [-0.48, 1.42, 0.92, -3.28, 1.1, -1.34],
    [0.53, 1.45, 2.87, -2.52, 0.85, 1.49],
    [0.19, 1.52, -0.6, 0, 1.63, -3.3],
    [0.31, 1.46, 1.23, 2.42, 1, -1.72],
    [1.53, 1.43, 1.08, 3.36, 0.96, 2.41],
  ];
  let active = false,
    yaw = 0,
    pitch = 0,
    drag = null,
    keys = new Set(),
    stick = [0, 0],
    owner;
  function set(i) {
    active = i >= 0;
    controls.enabled = !active;
    keys.clear();
    stick = [0, 0];
    drag = null;
    if (active) {
      const [x, y, z, a, b, c] = spots[i];
      camera.position.set(x, y, z);
      yaw = Math.atan2(x - a, z - c);
      pitch = Math.atan2(b - y, Math.hypot(a - x, c - z));
      aim();
    }
    onChange(i);
  }
  function aim() {
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
  }
  function size() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 0.8 ? 81 : 66;
    camera.updateProjectionMatrix();
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (active) {
      canvas.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, e.pointerId];
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (active && drag && drag[2] === e.pointerId) {
      yaw -= (e.clientX - drag[0]) * 0.005;
      pitch = T.MathUtils.clamp(
        pitch - (e.clientY - drag[1]) * 0.004,
        -1.22,
        1.14,
      );
      drag[0] = e.clientX;
      drag[1] = e.clientY;
      aim();
    }
  });
  for (let event of ["pointerup", "pointercancel"])
    window.addEventListener(event, (e) => {
      if (drag?.[2] === e.pointerId) drag = null;
    });
  const joy = document.getElementById("joy");
  function drive(e) {
    if (e.pointerId !== owner) return;
    const b = joy.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2,
      d = Math.max(26, Math.hypot(x, y));
    stick = [x / d, y / d];
    joy.firstElementChild.style.transform =
      "translate(" + stick[0] * 23 + "px," + stick[1] * 23 + "px)";
  }
  joy.onpointerdown = (e) => {
    owner = e.pointerId;
    joy.setPointerCapture(owner);
    drive(e);
  };
  joy.onpointermove = drive;
  const stop = () => {
    keys.clear();
    stick = [0, 0];
    owner = null;
    joy.firstElementChild.style.transform = "";
  };
  joy.onlostpointercapture = stop;
  window.addEventListener("blur", stop);
  addEventListener("keydown", (e) => {
    if (!active || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") set(-1);
    if (
      [
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(e.code)
    ) {
      keys.add(e.code);
      e.preventDefault();
    }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  const obstacles = [
    [-4, -2.03, -2.67, -0.35],
    [-4, -2.38, 0.1, 3.34],
    [-2.08, -0.79, 0.798, 2.65],
    [1.29, 3.86, -3.25, 0.48],
    [0.52, 1.71, -3.22, -1.78],
    [2.68, 4, 0.51, 3.19],
    [-2.43, -1.54, -3.2, -2.1],
  ];
  const valid = (x, z) =>
    x > -3.67 &&
    x < 3.69 &&
    z > -2.77 &&
    z < 3.01 &&
    !obstacles.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  function tick(dt) {
    if (!active || document.querySelector("dialog[open]")) return;
    const key = (a, b) => Number(keys.has("Key" + a) || keys.has("Arrow" + b));
    const u = stick[0] + key("D", "Right") - key("A", "Left"),
      v = stick[1] + key("S", "Down") - key("W", "Up");
    const d = (dt * 1.62) / Math.max(1, Math.hypot(u, v)),
      p = camera.position;
    const x = p.x + d * (u * Math.cos(yaw) + v * Math.sin(yaw)),
      z = p.z + d * (v * Math.cos(yaw) - u * Math.sin(yaw));
    if (valid(x, p.z)) p.x = x;
    if (valid(p.x, z)) p.z = z;
  }
  size();
  window.addEventListener("resize", size);
  return {
    camera,
    set,
    tick,
    get active() {
      return active;
    },
  };
}
