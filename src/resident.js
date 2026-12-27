import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// No remote URLs in user assets. Store the selected file in this origin only.
async function storage(op, value) {
  if (!window.indexedDB) throw Error("此环境不支持保存形象");
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("pine-room-avatar", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("closet");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      let tx = db.transaction(
          "closet",
          op === "get" ? "readonly" : "readwrite",
        ),
        store = tx.objectStore("closet");
      const handle = "resident:" + location.pathname;
      const req =
        op === "get"
          ? store.get(handle)
          : op === "put"
            ? store.put(value, handle)
            : store.delete(handle);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
function validate(data) {
  const view = new DataView(data);
  if (
    view.byteLength < 24 ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(16, true) !== 0x4e4f534a
  )
    throw Error("需要 GLB 2.0 文件");
  const doc = JSON.parse(
    new TextDecoder().decode(
      new Uint8Array(data, 20, view.getUint32(12, true)),
    ),
  );
  if (
    [...(doc.buffers || []), ...(doc.images || [])].some((b) => b.uri) ||
    doc.extensionsRequired?.some((k) => /draco|meshopt|basisu/i.test(k))
  )
    throw Error("请导出内嵌纹理、无压缩的单个 GLB 文件");
  if (
    doc.nodes?.length > 1800 ||
    doc.images?.length > 32 ||
    doc.accessors?.some((x) => x.count > 1800000)
  )
    throw Error("模型太复杂，请先减面再导入");
}
async function model(file) {
  const bytes = await file.arrayBuffer();
  validate(bytes);
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (!url.startsWith("blob:")) throw Error("仅支持内嵌资源");
    return url;
  });
  const gltf = await new GLTFLoader(manager).parseAsync(bytes, "");
  const root = new T.Group(),
    visual = new T.Group(),
    model = gltf.scene;
  root.add(visual);
  visual.add(model);
  const bounds = new T.Box3().setFromObject(model),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3());
  if (!Number.isFinite(size.y) || size.y < 0.0001)
    throw Error("未找到有效的三维模型");
  const ratio = Math.min(1.72 / size.y, 1.62 / Math.max(size.x, size.z));
  visual.scale.setScalar(ratio);
  visual.position.set(
    -center.x * ratio,
    -bounds.min.y * ratio,
    -center.z * ratio,
  );
  let faces = 0;
  model.traverse((o) => {
    if (o.isLight) o.visible = false;
    if (o.isMesh) {
      faces +=
        (o.geometry.index?.count ||
          o.geometry.getAttribute("position")?.count ||
          0) / 3;
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  if (!faces || faces > 250000) throw Error("请使用 25 万面以内的模型");
  const mixer = new T.AnimationMixer(model),
    clips = gltf.animations;
  const match = (re) => clips.find((c) => re.test(c.name));
  const idle = match(/idle|stand|待机|站立/i);
  let last;
  return {
    root,
    label: "3D 模型 · " + clips.length + " 段动画",
    tick(s) {
      const action =
        s.wave > 0
          ? /wave|挥手/i
          : s.moving
            ? /walk|run|走/i
            : [
                /work|typ|sit|工作|坐/i,
                /think|思考/i,
                /wait|idle|等待/i,
                /read|sit|阅读|坐/i,
                /sleep|lie|睡/i,
                /wave|cheer|挥手/i,
              ][s.current];
      const specific = match(action),
        clip = specific || idle;
      if (clip !== last) {
        if (last) mixer.clipAction(last).fadeOut(0.2);
        if (clip) mixer.clipAction(clip).reset().fadeIn(0.2).play();
        last = clip;
      }
      mixer.update(s.dt);
      root.rotation.x = !specific ? -1.57 * s.sleep : 0;
      root.position.set(
        0,
        s.sleep * 0.22 +
          (s.moving ? Math.abs(s.cycle) * 0.07 : 0) +
          s.sit * (specific ? 0.29 : 0.08),
        s.sleep * 0.42,
      );
      root.scale.y = 1 + (clip ? 0 : 0.012 * Math.sin(2 * s.t));
      root.rotation.z = s.wave > 0 && !specific ? 0.09 * Math.sin(s.t * 10) : 0;
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    },
  };
}
async function portrait(file, cutout) {
  const url = URL.createObjectURL(file),
    img = new Image();
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  const c = document.createElement("canvas"),
    r = img.naturalWidth / img.naturalHeight;
  c.width = cutout ? Math.round(960 * Math.min(1, r)) : 768;
  c.height = cutout ? Math.round(960 * Math.min(1, 1 / r)) : 768;
  if (!c.width || !c.height) throw Error("图片比例不适合");
  const g = c.getContext("2d");
  let d = Math.min(img.naturalWidth, img.naturalHeight);
  if (cutout) g.drawImage(img, 0, 0, c.width, c.height);
  else
    g.drawImage(
      img,
      (img.naturalWidth - d) / 2,
      (img.naturalHeight - d) / 2,
      d,
      d,
      0,
      0,
      768,
      768,
    );
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const root = new T.Group(),
    scale = Math.min(1.75, 1.5 / r);
  let geo = cutout
    ? new T.PlaneGeometry(scale * r, scale)
    : new T.CircleGeometry(0.423, 64);
  const image = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.16 }),
  );
  image.castShadow = true;
  if (!cutout) {
    const disk = new T.Mesh(
      new T.CylinderGeometry(0.45, 0.45, 0.23, 64),
      new T.MeshStandardMaterial({ color: 0xffdfad }),
    );
    disk.rotation.x = Math.PI / 2;
    disk.position.y = 0.055;
    root.add(disk);
  }
  root.add(image);
  image.position.set(0, cutout ? scale * 0.5 : 0.055, cutout ? 0 : 0.148);
  return {
    root,
    label: cutout ? "全身立绘" : "头像装扮",
    portrait: !cutout,
    tick(s) {
      const view = s.camera.position.clone().sub(s.actor.position);
      root.rotation.order = "YXZ";
      root.rotation.y = Math.atan2(view.x, view.z) - s.actor.rotation.y;
      if (cutout) {
        root.position.y =
          (s.moving ? 0.064 * Math.abs(s.cycle) : 0.005) +
          s.sleep * 0.29 +
          s.sit * 0.13;
        root.rotation.z =
          0.048 * s.cycle + (s.wave > 0 ? 0.09 * Math.sin(s.t * 9) : 0);
        root.scale.y = 1 - 0.11 * s.sit + 0.012 * Math.sin(s.t * 2);
        root.rotation.x = -s.sleep * 1.5;
      } else {
        root.position.set(
          0,
          1.25 + 0.02 * Math.sin(s.t * 2) - s.sleep * 0.86 + s.sit * 0.04,
          -0.57 * s.sleep,
        );
        root.rotation.z = s.head.rotation.z;
        root.rotation.x = -0.32 - 0.9 * s.sleep;
      }
    },
  };
}

function release(a) {
  if (!a) return;
  a.root?.removeFromParent();
  a.dispose?.();
  a.root?.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat().filter(Boolean)) {
      for (const item of Object.values(m)) if (item?.isTexture) item.dispose();
      m.dispose();
    }
  });
}
export function residents({ actor, body, head, original, onMessage, plush }) {
  let active,
    serial = 0,
    obj = null;
  async function apply(spec, persist = true) {
    const n = ++serial;
    let a;
    try {
      if (spec?.name && typeof spec.name !== "string")
        throw Error("昵称需为文本");
      if (!spec || spec.kind === "default") a = { label: "示范机器人" };
      else if (spec.kind === "plush") a = { label: "毛绒装扮", plush: true };
      else {
        let { file, kind = "portrait" } = spec;
        if (!(file instanceof Blob) || file.size > 12582912)
          throw Error("请选择 12 MB 以内的本地形象");
        if (!["glb", "portrait", "cutout"].includes(kind))
          throw Error("不支持这种形象格式");
        if (kind !== "glb" && !/^image\/(png|webp|jpeg)$/.test(file.type))
          throw Error("支持 PNG、WebP 或 JPG");
        a =
          kind === "glb"
            ? await model(file)
            : await portrait(file, kind === "cutout");
      }
      if (n !== serial) {
        release(a);
        return false;
      }
      release(active);
      active = a;
      obj = spec;
      for (const node of original)
        node.visible = !(a.plush || a.root) || !!a.portrait;
      body.visible = !a.root || !!a.portrait;
      head.visible = !a.root;
      plush(!!a.plush, spec);
      if (a.root) actor.add(a.root);
      onMessage(a.label, spec);
      if (persist)
        try {
          await storage(
            !spec || spec.kind === "default" ? "delete" : "put",
            spec,
          );
        } catch {
          if (n === serial) onMessage(a.label + " · 仅本次生效", spec);
        }
      return true;
    } catch (e) {
      if (n === serial)
        onMessage("导入失败 · " + (e.message || "请检查文件"), obj, true);
      return false;
    }
  }
  return {
    apply,
    get selected() {
      return obj;
    },
    tick(s) {
      active?.tick?.(s);
    },
    async restore() {
      const id = serial;
      try {
        let spec = await storage("get");
        if (id === serial && spec) await apply(spec, false);
      } catch {}
    },
  };
}
