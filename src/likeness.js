import { profile } from "./companion.js";
// Only color and silhouette measurements leave this function. No texture is created.
export async function infer(file, bust = false) {
  const url = URL.createObjectURL(file),
    img = new Image();
  try {
    img.src = url;
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  const canvas = document.createElement("canvas");
  const scale = 192 / Math.max(img.naturalWidth, img.naturalHeight);
  const w = (canvas.width = Math.round(img.naturalWidth * scale)),
    h = (canvas.height = Math.round(img.naturalHeight * scale));
  if (Math.min(w, h) < 28) throw Error("请裁出完整的单个角色");
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data,
    N = w * h;
  const rgb = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mid = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const median = (arr) =>
    [0, 1, 2].map((k) => mid(arr.map((i) => data[4 * i + k])));
  const border = [];
  for (let i = 0; i < N; i++)
    if (i < w || i >= N - w || i % w === 0 || i % w === w - 1) border.push(i);
  const bg = median(border),
    transparent =
      border.filter((i) => data[i * 4 + 3] < 70).length > border.length * 0.22;
  const mark = new Uint8Array(N);
  function flood(seeds, ok, val) {
    const queue = [];
    const visit = (i) => {
      if (!mark[i] && ok(i)) {
        mark[i] = val;
        queue.push(i);
      }
    };
    seeds.forEach(visit);
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k];
      if (i % w) visit(i - 1);
      if (i % w < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < N - w) visit(i + w);
    }
    return queue;
  }
  flood(
    border,
    (i) => data[4 * i + 3] < 90 || (!transparent && dist(rgb(i), bg) < 40),
    1,
  );
  let main = [],
    score = 0;
  for (let i = 0; i < N; i++)
    if (!mark[i]) {
      const obj = flood([i], (j) => data[4 * j + 3] >= 90, 2);
      const s = obj.reduce(
        (n, j) =>
          n +
          (Math.abs((j % w) / w - 0.5) < 0.3 && Math.abs(j / N - 0.48) < 0.32
            ? 3
            : 1),
        0,
      );
      if (s > score) {
        score = s;
        main = obj;
      } else if (!obj.length) mark[i] = 1;
    }
  if (main.length < N * 0.034)
    throw Error("轮廓不清晰，请用纯色背景或透明全身图");
  const X = (i) => i % w,
    Y = (i) => Math.floor(i / w);
  const xs = main.map(X),
    ys = main.map(Y),
    x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    W = Math.max(...xs) - x0 + 1,
    H = Math.max(...ys) - y0 + 1;
  const pixels = main.map((i) => ({
    x: (X(i) - x0) / W,
    y: (Y(i) - y0) / H,
    i,
  }));
  function area(x, y, dx, dy) {
    return pixels.filter(
      (v) => Math.abs(v.x - x) < dx && Math.abs(v.y - y) < dy,
    );
  }
  const pick = (arr, alt) =>
    arr.length > 4 ? median(arr.map((v) => v.i)) : alt;
  function span(y) {
    const a = area(0.5, y, 0.51, 0.04).map((v) => v.x);
    return a.length ? Math.max(...a) - Math.min(...a) : 0.5;
  }
  function top(x) {
    const a = area(x, 0.5, 0.096, 0.51).map((v) => v.y);
    return Math.min(1, ...a);
  }
  const crown = top(0.5),
    left = top(0.235),
    right = top(0.765);
  const rise = crown - Math.max(left, right);
  const ears =
    rise > 0.126 ? 3 : rise > 0.036 ? (span(0.04) < 0.55 ? 1 : 2) : 0;
  const faceY = bust ? 0.51 : Math.min(0.44, crown + 0.218);
  const shell = pick(
    [
      ...area(0.132, faceY, 0.085, 0.105),
      ...area(0.868, faceY, 0.085, 0.105),
      ...area(0.5, crown + 0.06, 0.22, 0.048),
    ],
    pick(pixels, [190, 155, 120]),
  );
  const face = pick(area(0.5, faceY, 0.169, 0.093), shell);
  const coat = bust ? shell : pick(area(0.5, 0.658, 0.199, 0.087), shell);
  const feet = bust ? shell : pick(area(0.5, 0.935, 0.45, 0.055), shell);
  const accents = area(0.5, bust ? 0.82 : 0.546, 0.25, 0.057).filter(
    (v) => dist(rgb(v.i), shell) > 49 && dist(rgb(v.i), face) > 43,
  );
  const trim = pick(accents, [239, 157, 77]);
  const luma = (c) => c[0] * 0.28 + c[1] * 0.59 + c[2] * 0.13;
  const bright = luma(face) < 87;
  const candidates = area(0.5, faceY, 0.27, bust ? 0.126 : 0.085).filter(
    (o) =>
      Math.abs(o.x - 0.5) > 0.053 &&
      (bright
        ? luma(rgb(o.i)) > luma(face) + 95
        : luma(rgb(o.i)) < luma(face) - 76),
  );
  const sides = [
    candidates.filter((o) => o.x < 0.5),
    candidates.filter((o) => o.x > 0.5),
  ];
  const both = sides.every((a) => a.length >= 4 && a.length < W * H * 0.018);
  const eyes = both
    ? pick(candidates, [35, 26, 28])
    : bright
      ? [255, 248, 222]
      : [45, 32, 40];
  const color = (a) =>
    "#" + a.map((n) => n.toString(16).padStart(2, "0")).join("");
  const hw = span(faceY),
    bw = span(0.684),
    ratio = W / H;
  const contrast = dist(coat, shell) > 56;
  const seamless =
    !bust &&
    ears === 0 &&
    ratio > 0.66 &&
    ratio < 1.05 &&
    hw * ratio > 0.42 &&
    hw * ratio < 0.67 &&
    span(0.41) > hw * 0.84;
  return profile({
    shape: seamless ? 1 : 0,
    fur: color(shell),
    face: color(face),
    eyes: color(eyes),
    coat: color(coat),
    feet: color(feet),
    trim: color(trim),
    ears,
    hair: crown + 0.117 < Math.min(left, right) ? 1 : 0,
    extra: 0,
    mouth: 0,
    tail: 0,
    outfit: bust
      ? 0
      : contrast
        ? 3
        : dist(shell, trim) > 62 && accents.length > W * H * 0.013
          ? 1
          : 0,
    width: bust ? 50 : 52 + 125 * (hw * ratio - 0.56),
    round: dist(face, shell) < 16 ? 67 : 47,
    build: seamless
      ? 50 + 110 * (ratio - 0.85)
      : bust
        ? 48
        : 50 + 155 * (ratio * bw - 0.475),
    height: seamless
      ? 50 + 75 * (0.85 - ratio)
      : bust
        ? 49
        : 52 + 110 * (0.61 - ratio),
    gap: both
      ? 54 +
        (mid(sides[1].map((a) => a.x)) - mid(sides[0].map((a) => a.x)) - 0.29) *
          210
      : 50,
    size: both
      ? 18 + (Math.sqrt(candidates.length / 2 / Math.PI) / W) * 800
      : 54,
    tuft: 42,
  });
}
