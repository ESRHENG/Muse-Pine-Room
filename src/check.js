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
