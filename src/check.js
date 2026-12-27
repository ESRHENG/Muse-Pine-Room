// Appended only in the temporary QA bundle.
window.roomTest = {
  settle(id) {
    manual(id);
    for (let i = 0; i < 360; i++) {
      advance(1 / 60, i / 60);
      if (phase === "settle" && pose === 1 && elapsed > 0.87) break;
    }
    sync();
    return [phase, current, pose, actor.position.toArray()];
  },
  sweep() {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        this.settle(i);
        manual(j);
        for (let f = 0; f < 420; f++) {
          advance(1 / 60, f / 60);
          let { x, y, z } = actor.position;
          if (
            !Number.isFinite(x + y + z) ||
            x < -3.6 ||
            x > 3.6 ||
            z < -2.9 ||
            z > 3 ||
            (x > -1.985 && x < -0.89 && z > 0.88 && z < 2.55)
          )
            throw Error("path " + [i, j, x, y, z]);
        }
        if (phase !== "settle" || current !== j || pose !== 1)
          throw Error("arrival " + [i, j]);
      }
    for (let i = 0; i < 170; i++) {
      manual(Math.floor(rand() * 6));
      for (let f = 0; f < 21; f++) advance(0.027, f * 0.027);
    }
    this.settle(5);
    return [current, phase, pose];
  },
  jump(i) {
    prefs.light = i;
    sync();
  },
  camera() {
    return [camera.zoom, camera.position.x, camera.position.z];
  },
  flags() {
    return [prefs.lamp, prefs.curtain, prefs.music, mode, asleep, liveStatus];
  },
  expire() {
    liveAt = Date.now() - 121000;
    advance(0.03, 0);
    sync();
  },
  demo() {
    for (let i = 0; i < 99; i++) advance(0.1, i * 0.1);
    sync();
    return wanted;
  },
  pose() {
    return [phase, current, pose, elapsed];
  },
  hit(x, y) {
    return pick({ clientX: x, clientY: y })?.label;
  },
};
window.roomTest.v2 = async function () {
  for (let i = 0; i < rooms.length; i++) {
    prefs.theme = i;
    for (let light = 1; light <= 4; light++) {
      this.jump(light);
      if (activeTheme !== i || slot !== light - 1 || !sky.map)
        throw Error("invalid theme");
    }
  }
  for (let i = 0; i < 6; i++) {
    stay.set(i);
    if (!stay.active || !lens().isPerspectiveCamera) throw Error("camera");
  }
  stay.set(-1);
  if (lens() !== camera) throw Error("reset");
  this.settle(5);
  const a = await window.MuseRoom.setAppearance({
    kind: "plush",
    color: "#3c3748",
  });
  for (let i = 0; i < 54; i++) advance(1 / 60, i / 60);
  if (!a || !coat[0].visible || eyes[0].scale.y < 0.007) throw Error("coat");
  if (
    await window.MuseRoom.setAppearance({
      kind: "glb",
      file: new Blob(["test"]),
    })
  )
    throw Error("invalid file");
  if (!coat[0].visible) throw Error("lost previous");
  return "24 light setups, 6 interior cameras, avatar fallback passed";
};

// Verify geometry, animation attachment and screenshot migration with synthetic input.
window.roomTest.character = async function () {
  const c = document.createElement("canvas"),
    ctx = c.getContext("2d");
  c.width = 140;
  c.height = 210;
  function disc(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of [-1, 1]) {
    disc(70 + s * 26, 38, 12, 34, "#8855bb");
    disc(70 + s * 19, 186, 16, 17, "#5a3189");
  }
  disc(70, 145, 41, 43, "#318875");
  disc(70, 84, 54, 49, "#8855bb");
  disc(70, 88, 39, 32, "#ffe0bf");
  for (const s of [-1, 1]) disc(70 + s * 15, 88, 5, 6, "#271626");
  const file = await new Promise((resolve) => c.toBlob(resolve));
  if (!(await window.MuseRoom.setAppearance({ kind: "cutout", file })))
    throw Error("photo import");
  const spec = guest.selected;
  if (
    spec.kind !== "sculpt" ||
    spec.file ||
    spec.profile.ears !== 3 ||
    spec.profile.fur !== "#8855bb" ||
    spec.profile.coat !== "#318875"
  )
    throw Error("shape estimate " + JSON.stringify(spec));
  const model = actor.getObjectByName("Muse · full body");
  let objects = 0;
  model.traverse((m) => {
    if (!m.isMesh) return;
    if (
      m.material.map ||
      m.geometry.type === "PlaneGeometry" ||
      m.geometry.type === "CircleGeometry"
    )
      throw Error("flat avatar");
    objects++;
  });
  if (body.visible || objects < 24) throw Error("incomplete body");
  const dims = new T.Box3().setFromObject(model).getSize(new T.Vector3());
  if (!(dims.z > 0.45 && dims.x > 0.55 && dims.y > 1.3)) throw Error("volume");
  for (let i = 0; i < 6; i++) {
    this.settle(i);
    guest.tick({
      rig: { body, head, eyes, arms, legsBot, book },
      t: 0,
      cycle: 0,
      sleep: i === 4 ? 1 : 0,
      sit: i === 0 || i === 3 ? 1 : 0,
    });
    if (
      model.children[0].rotation.x !== body.rotation.x ||
      actor.getObjectByName("Muse · full body") !== model
    )
      throw Error("lost rig");
  }
  return { objects, profile: spec.profile };
};

// Test the unmodified first visit before exercising the other residents.
window.roomTest.classic = function () {
  const model = actor.getObjectByName("Muse · full body");
  if (!model || guest.selected?.profile?.shape !== 1 || body.visible)
    throw Error("initial resident");
  const surfaces = [];
  model.traverse((o) => {
    if (o.isSkinnedMesh) surfaces.push(o);
    if (o.isMesh && (o.material.map || o.geometry.type === "PlaneGeometry"))
      throw Error("avatar texture");
  });
  if (
    surfaces.length !== 2 ||
    surfaces[0].skeleton !== surfaces[1].skeleton ||
    surfaces[0].skeleton.bones.length !== 2
  )
    throw Error("skin");
  const fur = surfaces[1].geometry;
  for (let i = 0; i < 6; i++) {
    this.settle(i);
    guest.tick({
      rig: { body, head, eyes, arms, legsBot, book },
      t: 1,
      cycle: 0,
      sleep: i === 4 ? 1 : 0,
      sit: i === 0 || i === 3 ? 1 : 0,
      current: i,
      pose: 1,
      low: i === 1,
      close: true,
    });
    model.updateWorldMatrix(true, true);
    model.traverse((o) => {
      if (!o.matrixWorld.elements.every(Number.isFinite))
        throw Error("non-finite pose");
    });
    if (fur.drawRange.count < fur.index.count !== (i === 1))
      throw Error("detail level");
    if (model.children[0].rotation.x !== body.rotation.x) throw Error("pose");
  }
  return {
    poses: 6,
    bodyVertices: surfaces[0].geometry.attributes.position.count,
    torsoFibers: fur.index.count / 6,
  };
};
