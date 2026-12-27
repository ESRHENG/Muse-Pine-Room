import * as T from "three";
import {
  choices,
  measurements,
  colors,
  profile,
  originalMuse,
  companion,
} from "./companion.js";
import { release } from "./resident.js";
import { infer } from "./likeness.js";
export function studio(guest) {
  const $ = (id) => document.getElementById(id),
    dialog = $("studio"),
    canvas = $("turntable");
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1.23, 1.23, 1.23, -1.23, 0.1, 22);
  cam.position.set(0, 1.22, 5);
  cam.lookAt(0, 1.01, 0);
  const key = new T.DirectionalLight(0xffefe0, 2.2),
    rim = new T.DirectionalLight(0xdaf1ff, 2.5);
  key.position.set(-4, 6, 5);
  rim.position.set(3, 3, -4);
  scene.add(key, rim, new T.HemisphereLight(0xfff7f1, 0xffddde, 1.68));
  let draft,
    model,
    renderer,
    angle,
    start,
    request = 0;
  function render() {
    if (!model) return;
    if (!renderer)
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    const ratio = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
    cam.top = Math.max(
      draft.shape === 1 && !draft.ears && !draft.hair && !draft.extra
        ? 1.04
        : 1.23,
      0.83 / Math.max(0.1, ratio),
    );
    const center =
      draft.shape === 1 && !draft.ears && !draft.hair && !draft.extra
        ? 0.84
        : 1.01;
    cam.position.y = center;
    cam.lookAt(0, center, 0);
    cam.bottom = -cam.top;
    cam.left = -cam.top * ratio;
    cam.right = -cam.left;
    cam.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth * 2, canvas.clientHeight * 2, false);
    model.root.rotation.y = angle;
    renderer.render(scene, cam);
  }
  function refresh() {
    release(model);
    model = companion(draft);
    scene.add(model.root);
    for (const k in draft) $("m-" + k).value = draft[k];
    render();
  }
  for (const [set, id, type] of [
    [colors, "tints", "color"],
    [choices, "parts", "select"],
    [measurements, "proportion", "range"],
  ]) {
    for (const [k, title] of Object.entries(set)) {
      const label = document.createElement("label"),
        input = document.createElement(type === "select" ? "select" : "input");
      label.textContent =
        type === "select"
          ? {
              shape: "体型",
              ears: "耳形",
              hair: "发型",
              outfit: "衣着",
              extra: "配饰",
              mouth: "嘴型",
              tail: "尾巴",
            }[k]
          : title;
      if (type === "select")
        title.forEach((v, i) => input.add(new Option(v, i)));
      else input.type = type;
      input.id = "m-" + k;
      input.oninput = () => {
        draft[k] = type === "color" ? input.value : Number(input.value);
        if (!request)
          request = requestAnimationFrame(() => {
            request = 0;
            if (dialog.open) refresh();
          });
      };
      label.append(input);
      $(id).append(label);
    }
  }
  function open(p, status, file) {
    const source = $("sourceLook");
    $("stage").classList.toggle("compare", !!file);
    source.hidden = !file;
    if (file) source.src = URL.createObjectURL(file);

    draft = profile(p);
    angle = draft.shape === 1 ? 0 : -0.21;
    $("match").textContent = status;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("adjustments").scrollTop = 0;
    refresh();
  }
  $("originalMuse").onclick = () =>
    open(originalMuse, "原始米白绒团 · 左右拖动查看侧面，也可自定义装扮。");
  $("sculpt").onclick = () =>
    open(guest.selected?.profile, "左右拖动看全身，按你的 Muse 特征调整。");
  $("cancelShape").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    release(model);
    model = null;
    renderer?.dispose();
    renderer = null;
    const src = $("sourceLook");
    if (src.hasAttribute("src")) {
      URL.revokeObjectURL(src.src);
      src.removeAttribute("src");
    }
  });
  $("saveShape").onclick = async () => {
    const ok = await guest.apply({ kind: "sculpt", profile: draft });
    if (ok) {
      dialog.close();
      $("doneAvatar").click();
    }
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    start = [e.clientX, angle];
  };
  canvas.onpointermove = (e) => {
    if (start) {
      angle = start[1] + (e.clientX - start[0]) * 0.019;
      render();
    }
  };
  canvas.onlostpointercapture = () => (start = null);
  $("turnLeft").onclick = () => {
    angle -= Math.PI / 2;
    render();
  };
  $("turnRight").onclick = () => {
    angle += Math.PI / 2;
    render();
  };
  window.addEventListener("resize", () => {
    if (dialog.open) render();
  });
  let serial = 0;
  return async (file, bust) => {
    const id = ++serial;
    $("avatarInfo").textContent = "正在分析参考图…";
    try {
      if (file.size > 12582912 || !/^image\/(png|webp|jpeg)$/.test(file.type))
        throw Error("请使用 12 MB 内的 PNG、WebP 或 JPG");
      const data = await infer(file, bust);
      if (id !== serial || !$("wardrobe").open) return;
      $("avatarInfo").textContent = "预览确认后才会替换住户";
      open(
        data,
        bust
          ? "半身图只能估算脸部与配色，请补齐身体特征。"
          : "已估算轮廓与配色，请对照原图调整服饰、五官和背面。",
        file,
      );
    } catch (e) {
      $("avatarInfo").textContent = e.message || "请换张清晰的全身图";
    }
  };
}
