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
