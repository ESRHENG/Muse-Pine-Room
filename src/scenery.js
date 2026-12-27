// Compact, deterministic landscape illustrations for the window and room selector.
export const rooms = [
  [
    "松间木屋",
    "PINE LODGE",
    "#b5542e",
    "#dfbf98",
    "#fff1d4",
    [
      "f8e2c0",
      "c18a56",
      "9e613a",
      "643826",
      "39766a",
      "e4793f",
      "e7b666",
      "52887c",
      "f3dcac",
      "e5b07a",
    ],
  ],
  [
    "潮汐海岸",
    "TIDAL BAY",
    "#147785",
    "#aed7d7",
    "#ecffff",
    [
      "effaf6",
      "daa975",
      "ae7b54",
      "315868",
      "116b82",
      "3ea5ab",
      "ff9f57",
      "287f9b",
      "e3efe8",
      "ebcd9f",
    ],
  ],
  [
    "樱庭和室",
    "SAKURA INN",
    "#ae5067",
    "#eac4ce",
    "#fff0e8",
    [
      "ffecdf",
      "ab6952",
      "854739",
      "4a282d",
      "ac5465",
      "d58495",
      "bc3c57",
      "bb6276",
      "f8d2c8",
      "d4a978",
    ],
  ],
  [
    "霓虹天台",
    "NEON LOFT",
    "#7252d8",
    "#aeb2e4",
    "#f0e1ff",
    [
      "67608f",
      "474568",
      "35314f",
      "211f3b",
      "37b0ce",
      "7966ce",
      "f763ab",
      "554988",
      "c890ea",
      "655c7e",
    ],
  ],
  [
    "极光雪境",
    "NORTH STAR",
    "#396c8e",
    "#b6cade",
    "#f0faff",
    [
      "dce6ec",
      "957459",
      "785441",
      "48352f",
      "446782",
      "728fa9",
      "ae442f",
      "425e7c",
      "e6eef1",
      "c99f79",
    ],
  ],
];
export function scenery(k, stage, weather, c) {
  let seed = 85247 + k,
    r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const { sin, cos, PI } = Math,
    dark = stage === 3,
    dusk = stage === 2,
    wet = ["雨", "雪", "雾", "多云"].includes(weather);
  const cols = dark
    ? [
        ["#091631", "#557498"],
        ["#0e2247", "#317f96"],
        ["#251839", "#a97490"],
        ["#130f42", "#ac3eaa"],
        ["#061737", "#165974"],
        ["#202437", "#715e69"],
      ][k]
    : dusk
      ? ["#6357a4", "#ffaf83"]
      : stage === 0
        ? ["#81a4cf", "#ffd4ae"]
        : ["#49afdf", "#fbf1d3"];
  const grad = (a, b, y, h) => {
    const g = c.createLinearGradient(0, y, 0, h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const rect = (x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const dot = (x, y, d, f, d2 = d) => {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, d, d2, 0, 0, 2 * PI);
    c.fill();
  };
  const poly = (a, f) => {
    c.beginPath();
    for (const p of a) c.lineTo(...p);
    c.closePath();
    c.fillStyle = f;
    c.fill();
  };
  const line = (a, f, width) => {
    c.beginPath();
    for (const p of a) c.lineTo(...p);
    c.lineWidth = width;
    c.strokeStyle = f;
    c.stroke();
  };
  const glow = (x, y, d, col) => {
    let g = c.createRadialGradient(x, y, 0, x, y, d);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    dot(x, y, d, g);
  };
  rect(0, 0, 1000, 1000, grad(...cols, 0, 675));
  if (dark)
    for (let i = 0; i < 270; i++)
      dot(r() * 1000, r() * 520, r() * 2, "#fff6d7");
  if (!wet) {
    let sx = k === 3 ? 195 : 573,
      sy = dusk ? 388 : 285;
    glow(sx, sy, 229, "#ffe59b99");
    dot(sx, sy, dark ? 51 : 72, dark ? "#fffada" : "#fff5ca");
  }
  if (!dark)
    for (let j = 0; j < 8; j++) {
      let x = r() * 1000,
        y = r() * 335 + 69;
      for (let i = 0; i < 14; i++)
        dot(
          x + r() * 192,
          y - r() * 17,
          r() * 85 + 14,
          "#fffbee25",
          r() * 17 + 3,
        );
    }
  if (k === 4 && (dusk || dark)) {
    for (let a = 0; a < 2; a++)
      for (let x = 0; x < 1000; x += 2) {
        let y = 211 + 122 * sin(x * 0.007 + a) + 0.08 * x;
        let g = c.createLinearGradient(0, y - 213, 0, y + 87);
        g.addColorStop(0, "#35ffbf00");
        g.addColorStop(0.77, a ? "#96ffec52" : "#8dff8477");
        g.addColorStop(1, "#9264ff00");
        rect(x, y - 219 + r() * 8, 2, 315, g);
      }
  }
  if (k === 5) {
    rect(
      0,
      0,
      1000,
      1000,
      grad(dark ? "#172035" : "#b5c7ce", dark ? "#95786f" : "#fff6dc", 0, 720),
    );
    if (!wet) dot(545, 275, 63, "#fffaec");
    for (let j = 0; j < 3; j++) {
      let x = 0;
      while (x < 1000) {
        const y = 246 + j * 170 + r() * 279,
          w = 36 + 100 * r();
        rect(
          x,
          y,
          w,
          1000 - y,
          (dark
            ? ["#454354", "#32303d", "#181928"]
            : ["#a2a0a3", "#767b80", "#4e5256"])[j],
        );
        rect(x + 12, y - 16, w * 0.22, 20, "#69666a");
        for (let a = x + 7; a < x + w - 3; a += 14)
          for (let b = y + 12; b < 1000; b += 17)
            if (r() > 0.58) rect(a, b, 7, 9, dark ? "#ffc985" : "#d7d1c6");
        x += w + 1;
      }
    }
    for (let i = 0; i < 12; i++) rect(i * 92, 730, 8, 270, "#232229");
    rect(0, 717, 1000, 16, "#25262a");
  } else if (k === 1) {
    rect(
      0,
      545,
      1000,
      455,
      grad(
        dark ? "#165076" : "#308bb5",
        dark ? "#142f50" : "#39c7bb",
        545,
        997,
      ),
    );
    for (let i = 0; i < 345; i++)
      rect(
        r() * 1000,
        550 + r() * 450,
        16 + r() * 88,
        1 + r() * 4,
        "#cafbff4a",
      );
    for (let i = 0; i < 93; i++)
      rect(
        540 + r() * 86 - r() * 130,
        550 + r() * 400,
        12 + r() * 55,
        2 + r() * 4,
        "#fff0af99",
      );
    poly(
      [
        [0, 442],
        [122, 456],
        [284, 541],
        [0, 565],
      ],
      "#435d68",
    );
    poly(
      [
        [650, 686],
        [865, 593],
        [1000, 566],
        [1000, 693],
      ],
      "#1c5661",
    );
    poly(
      [
        [740, 628],
        [771, 389],
        [821, 389],
        [850, 611],
      ],
      "#fff2da",
    );
    for (let j = 0; j < 2; j++)
      rect(764 - 8 * j, 442 + j * 95, 68 + 12 * j, 32, "#db4946");
    rect(752, 371, 91, 25, "#293053");
    rect(770, 323, 53, 48, "#ffcf59");
    poly(
      [
        [748, 325],
        [797, 283],
        [847, 325],
      ],
      "#c23c38",
    );
    glow(795, 350, 76, "#ffce6699");
    for (const [x, y, w] of [
      [264, 697, 90],
      [433, 607, 42],
    ]) {
      poly(
        [
          [x - w * 0.5, y],
          [x, y - w],
          [x, y],
        ],
        "#fff7d5",
      );
      poly(
        [
          [x + 7, y],
          [x + 7, y - w * 0.76],
          [x + w * 0.46, y],
        ],
        "#f7864a",
      );
      poly(
        [
          [x - w * 0.62, y + 9],
          [x + w * 0.62, y + 9],
          [x + w * 0.36, y + 24],
          [x - w * 0.41, y + 21],
        ],
        "#243e5f",
      );
    }
    for (let j = 0; j < 4; j++) {
      let x = r() * 290 + 89,
        y = 231 + r() * 153;
      line(
        [
          [x - 19, y],
          [x, y + 12],
          [x + 20, y - 1],
        ],
        "#2c5677",
        4,
      );
    }
  } else if (k === 3) {
    for (let layer = 0; layer < 3; layer++) {
      let x = -20;
      while (x < 1000) {
        let w = 59 + r() * 103,
          y = 287 + layer * 185 + r() * 288;
        let col = ["#675591", "#423a73", "#191a47"][layer];
        rect(x, y, w, 1030 - y, col);
        rect(x + 13, y - 22, w * 0.35, 25, col);
        if (r() > 0.55) {
          rect(x + w * 0.63, y - 97, 4, 106, col);
          dot(x + w * 0.63, y - 98, 3.5, "#ff6787");
        }
        for (let j = x + 11; j < x + w - 10; j += 17)
          for (let m = y + 16; m < 1000; m += 21)
            if (r() > 0.36)
              rect(
                j,
                m,
                9,
                9,
                ["#ffa4c9", "#66eaff", "#ffdc92", "#b6afff"][
                  Math.floor(r() * 4)
                ],
              );
        if (r() > 0.5)
          rect(x + 3, y, 6, 1010 - y, r() > 0.4 ? "#4fdaf7" : "#f775c4");
        x += w + 2;
      }
    }
    for (let s of [-1, 1]) {
      let a = [
        [469, 200],
        [469 + s * 36, 560],
        [469 + s * 109, 806],
      ];
      line(a, "#ff6b7c", 18);
      line(a, "#ffd688", 5);
    }
    for (let i = 0; i < 10; i++) {
      let d = 6 + i * i * 0.86;
      line(
        [
          [469 - d, 279 + i * 55],
          [469 + d, 312 + i * 55],
        ],
        "#ff8a66",
        6,
      );
      line(
        [
          [469 + d, 279 + i * 55],
          [469 - d, 312 + i * 55],
        ],
        "#ffa27f",
        6,
      );
    }
    for (let y of [459, 619]) {
      rect(410, y, 118, 29, "#322661");
      rect(410, y, 118, 7, "#fcdf73");
    }
    glow(469, 208, 39, "#ff7068cc");
  } else {
    for (let j = 0; j < 3; j++) {
      let a = [[0, 1000]],
        color = (
          dark
            ? ["#465780", "#22395d", "#0d2843"]
            : dusk
              ? ["#bc7880", "#89577a", "#493956"]
              : k === 2
                ? ["#a698b7", "#6e819a", "#485e75"]
                : ["#719fa2", "#3e8382", "#205263"]
        )[j];
      for (let x = 0; x <= 1000; x += 5)
        a.push([
          x,
          492 +
            150 * j +
            70 * sin(x * 0.008 + j * 1.7) +
            22 * cos(0.023 * x - j) +
            r() * 18,
        ]);
      a.push([1000, 1000]);
      poly(a, color);
      if (j === 0 && k !== 0) {
        poly(
          [
            [70, 613],
            [431, 291],
            [839, 634],
          ],
          dark ? "#35436e" : "#657eaa",
        );
        poly(
          [
            [270, 434],
            [431, 291],
            [582, 419],
            [501, 390],
            [457, 421],
            [423, 376],
            [382, 401],
            [359, 389],
          ],
          "#f6f8ff",
        );
      }
      if (j === 1 && k === 2) {
        for (let t = 0; t < 3; t++) {
          let y = 494 + t * 77,
            w = 97 + 31 * t;
          rect(696 - w * 0.47, y, w * 0.94, 88, "#c75c40");
          poly(
            [
              [696 - w, y + 3],
              [696, y - 65],
              [696 + w, y + 3],
              [696, y + 18],
            ],
            "#342441",
          );
          rect(691, 341, 8, 117, "#533239");
        }
      }
    }
    for (let i = 0; i < 88; i++) {
      let x = r() * 1000,
        y = 781 + r() * 239,
        h = 90 + r() * 178;
      for (let j = 0; j < 3; j++) {
        let w = h * (0.13 + j * 0.043),
          a = y - h + j * h * 0.22;
        poly(
          [
            [x, a],
            [x - w, a + h * 0.51],
            [x + w, a + h * 0.51],
          ],
          dark ? "#091b32" : i % 2 ? "#164d4d" : "#266665",
        );
        if (k === 4)
          poly(
            [
              [x, a],
              [x - w * 0.72, a + h * 0.38],
              [x, a + h * 0.29],
              [x + w * 0.68, a + h * 0.35],
            ],
            "#e1f7ff",
          );
      }
      if (dark) dot(x, y, 2 + r() * 3, "#ffdf91");
    }
    if (k === 2) {
      for (let i = 0; i < 36; i++) {
        let x = r() * 350 - 85,
          y = 490 + r() * 412;
        for (let j = 0; j < 16; j++)
          dot(
            x + r() * 115,
            y + r() * 105,
            8 + r() * 33,
            ["#cb6887", "#f098ae", "#ffbbc7", "#ffc8ce"][j % 4],
          );
      }
    }
  }
  if (wet) rect(0, 0, 1000, 1000, weather === "雪" ? "#c6dced44" : "#4454744d");
  if (!dark && k !== 3)
    rect(0, 0, 1000, 1000, grad("#fff9e200", "#ffeecc25", 0, 800));
}
