// Driftwood: Red Rock, the desert nine. Same units and hole format as world.js.
// WA = dry washes (sand), arch = rock arches [x, d, half span, height, thickness, turn], pueblo = the clubhouse
'use strict';
const DESERT = ({ sm, mix, noi, fbm }) => {
  // broken into ledges, the way canyon walls step back
  const ter = (v, s) => {
    if (v <= 0) return v;
    const q = v / s,
      i = Math.floor(q),
      f = q - i;
    return s * (i + sm(0.48, 0.7, f) * 0.88 + f * 0.12);
  };
  const mesa = (x, d, m, a, b, h, k = 0.011) =>
    ter(
      sm(a, b, m + 16 * noi(x * 0.021 + 3, d * 0.021)) * h * (0.55 + 0.75 * Math.max(0, noi(x * k + 5, d * k) * 0.5 + 0.5)),
      8.5,
    );
  const dune = (x, d) => 1.1 * Math.pow(Math.abs(Math.sin(x * 0.045 + d * 0.021 + noi(x * 0.02, d * 0.02) * 2.2)), 1.6);
  const low = c => Math.min(c.f, c.g),
    PN = [
      [-7, -2],
      [6, 4],
      [0, 6],
      [7, -4],
      [-4, 4],
      [1, -5],
    ],
    SAG = [
      [10, 0.2],
      [11, 0.36],
      [13, 0.5],
      [17, 1],
    ];
  const teeUp = (o, x, d, h, x0, a = 18, b = 42) => mix(o.teeY(d) + 0.4 * noi(x * 0.08, d * 0.08), h, sm(a, b, Math.abs(x - x0)));
  const HOLES = [
    // a dry river cuts the fairway just where a good drive wants to finish
    {
      name: 'Arroyo',
      par: 4,
      dry: 1,
      FW: [
        [0, 126, 15],
        [6, 192, 18],
        [-14, 250, 17],
        [-44, 298, 13],
      ],
      RV: [],
      WA: [
        [
          [-240, 166, 7],
          [-90, 206, 7],
          [0, 228, 6],
          [90, 250, 7],
          [250, 296, 8],
        ],
      ],
      SH: [],
      GREEN: [-66, 336, 15, 12],
      BK: [
        [-47, 330, 5],
        [-52, 342, 4.5],
        [-88, 330, 5],
        [34, 196, 6],
      ],
      TEES: { black: [0, -8], blue: [2, 12], white: [4, 32] },
      PINS: PN,
      B: { x0: -220, x1: 190, z0: -470, z1: 70 },
      WL: -9,
      gy: 4.4,
      chute: [
        [
          [2, -60, 22],
          [2, 100, 26],
        ],
      ],
      teeY: d => 2.6 + 7 * (1 - sm(20, 92, d)),
      land(x, d, c, m) {
        let h = 2.6 + 1.2 * fbm(x * 0.014, d * 0.014) * sm(-10, 25, low(c)) + 0.45 * noi(x * 0.04, d * 0.04);
        h += mesa(x, d, m, 34, 120, 46) * sm(9, 36, c.b);
        if (d < 96) h = mix(teeUp(this, x, d, h, 2), h, sm(72, 96, d));
        return h;
      },
      trees: 900,
      tall: 1,
      mix: SAG,
      open: [
        [
          [2, -70, 20],
          [4, 120, 26],
        ],
      ],
      clear: () => false,
      thin: () => 1,
      small: () => 1,
    },
    // a short iron through a crowd of stone pillars
    {
      name: 'Hoodoo',
      par: 3,
      dry: 1,
      FW: [
        [-14, 144, 7],
        [-16, 156, 7],
      ],
      RV: [],
      WA: [
        [
          [-200, 70, 6],
          [-40, 84, 7],
          [30, 92, 6],
          [200, 80, 7],
        ],
      ],
      SH: [],
      GREEN: [8, 152, 13.5, 11],
      BK: [
        [-9, 143, 4],
        [25, 149, 4.5],
        [8, 136, 4],
      ],
      stacks: [
        [-34, 146, 5, 25],
        [-46, 130, 4.4, 17],
        [-28, 172, 5.4, 30],
        [-6, 182, 4.2, 19],
        [16, 186, 6, 33],
        [36, 172, 5, 23],
        [45, 146, 5.4, 28],
        [40, 122, 4, 14],
        [-56, 158, 6, 34],
        [62, 164, 6, 36],
        [-40, 108, 3.6, 11],
        [54, 104, 4.4, 16],
      ],
      TEES: { black: [0, -8], blue: [1, 8], white: [2, 24] },
      PINS: PN,
      B: { x0: -180, x1: 180, z0: -340, z1: 80 },
      WL: -9,
      gy: 4.6,
      chute: [
        [
          [1, -70, 22],
          [2, 36, 26],
        ],
      ],
      teeY: d => 14 + Math.max(0, 20 - d) * 0.05,
      land(x, d, c, m) {
        let h = 3 + 1 * fbm(x * 0.016, d * 0.016) * sm(-6, 20, low(c)) + 0.5 * noi(x * 0.05, d * 0.05);
        h += mesa(x, d, m, 44, 130, 56) * sm(9, 36, c.b);
        const q = 1 - sm(33, 58, d + 3 * noi(x * 0.06, d * 0.06));
        h = mix(h, Math.max(this.teeY(d) + 0.4 * noi(x * 0.08, d * 0.08), h * sm(24, 60, Math.abs(x - 1))), q);
        return h;
      },
      trees: 520,
      tall: 0.85,
      mix: SAG,
      open: [
        [
          [1, -80, 20],
          [2, 40, 28],
        ],
        [
          [2, 20, 18],
          [8, 152, 26],
        ],
      ],
      clear: () => false,
      thin: () => 1,
      small: () => 1,
    },
    // a long walk on the edge of the canyon, with one big bite taken out of the way home
    {
      name: 'Rim',
      par: 5,
      dry: 1,
      FW: [
        [-4, 138, 15],
        [-14, 210, 17],
        [-28, 288, 17],
        [-38, 352, 16],
        [-42, 418, 13],
        [-20, 470, 11],
      ],
      RV: [
        [
          [112, -140, 56],
          [96, 40, 54],
          [108, 190, 58],
          [84, 300, 54],
          [104, 400, 56],
          [116, 520, 54],
          [130, 700, 60],
        ],
        [
          [80, 404, 20],
          [28, 406, 16],
          [2, 410, 11],
        ],
      ],
      SH: [],
      GREEN: [16, 484, 15, 12],
      BK: [
        [-34, 216, 6],
        [4, 282, 5.5],
        [-58, 346, 6],
        [-2, 480, 4.5],
        [18, 502, 5],
        [-22, 410, 4.5],
      ],
      wet: 'Canyon',
      windy: 2,
      TEES: { black: [0, -60], blue: [1, -34], white: [2, -6] },
      PINS: PN,
      B: { x0: -190, x1: 230, z0: -630, z1: 140 },
      WL: -32,
      gy: 8.2,
      gorge: { wall: 7, lost: 36 },
      chute: [
        [
          [0, -130, 20],
          [0, 60, 24],
        ],
      ],
      teeY: d => 9 + Math.max(0, 30 - d) * 0.06,
      land(x, d, c, m) {
        let h = 7.4 + 1.4 * fbm(x * 0.014, d * 0.014) * sm(-6, 22, low(c)) + 0.5 * noi(x * 0.04, d * 0.04);
        h += mesa(x, d, m, 34, 120, 50) * sm(6, 44, c.r);
        if (d < 70) h = mix(teeUp(this, x, d, h, 1, 16, 40), h, sm(46, 70, d));
        return h;
      },
      trees: 800,
      tall: 0.9,
      mix: SAG,
      open: [
        [
          [0, -140, 18],
          [0, 120, 24],
        ],
      ],
      clear: (x, d) => x > 34 && d < 390,
      thin: () => 1,
      small: () => 1,
    },
    // drivable, if your drive goes through the arch
    {
      name: 'The Arch',
      par: 4,
      dry: 1,
      FW: [
        [16, 126, 14],
        [46, 184, 16],
        [44, 236, 14],
        [20, 270, 9],
      ],
      RV: [],
      WA: [],
      arch: [
        [-5, 206, 25, 31, 5.2, 0.05],
        [-74, 250, 17, 20, 4, 0.7],
      ],
      SH: [],
      GREEN: [-8, 294, 15.5, 12.5],
      BK: [
        [-28, 288, 5],
        [-24, 302, 4.5],
        [8, 304, 4.5],
        [8, 284, 4],
        [66, 190, 6],
      ],
      lay: 3,
      TEES: { black: [-2, -2], blue: [0, 16], white: [2, 36] },
      PINS: PN,
      B: { x0: -190, x1: 200, z0: -430, z1: 80 },
      WL: -9,
      gy: 4.8,
      chute: [
        [
          [0, -70, 22],
          [2, 100, 26],
        ],
      ],
      teeY: d => 3 + 8 * (1 - sm(24, 96, d)),
      land(x, d, c, m) {
        let h = 2.8 + 1.3 * fbm(x * 0.015, d * 0.015) * sm(-10, 25, low(c)) + 0.5 * noi(x * 0.04, d * 0.04);
        const e = Math.hypot(x + 5, (d - 206) * 1.4);
        h += mesa(x, d, Math.min(m, Math.abs(x + 4) < 70 && d < 310 ? m * 0.35 : m), 34, 120, 52);
        h += 3 * sm(44, 24, e) * (1 - sm(14, 6, Math.abs(x + 5)));
        if (d < 100) h = mix(teeUp(this, x, d, h, 1), h, sm(76, 100, d));
        return h;
      },
      trees: 760,
      tall: 0.9,
      mix: SAG,
      open: [
        [
          [0, -80, 20],
          [4, 120, 28],
        ],
        [
          [0, 60, 18],
          [-8, 294, 24],
        ],
      ],
      clear: () => false,
      thin: (x, d) => (Math.abs(x + 4) < 40 && d > 100 ? 0.5 : 1),
      small: (x, d) => (Math.abs(x + 4) < 30 && d > 100 ? 0.5 : 1),
    },
    // palms, a still pool and nothing else for miles
    {
      name: 'Oasis',
      par: 3,
      dry: 1,
      FW: [
        [24, 150, 7],
        [27, 164, 7],
      ],
      RV: [],
      PO: [
        [-4, 132, 30, 17],
        [-24, 160, 15, 22],
      ],
      SH: [],
      GREEN: [6, 168, 13.5, 11],
      BK: [
        [24, 178, 4.5],
        [4, 184, 4.5],
        [-7, 182, 4],
      ],
      wet: 'Oasis',
      reeds: 520,
      TEES: { black: [0, -6], blue: [1, 10], white: [2, 26] },
      PINS: PN,
      B: { x0: -180, x1: 180, z0: -360, z1: 80 },
      WL: -0.9,
      gy: 2.5,
      chute: [
        [
          [1, -70, 22],
          [2, 40, 24],
        ],
      ],
      teeY: d => 3.4 + 4 * (1 - sm(26, 60, d)),
      land(x, d, c, m) {
        let h =
          1.5 +
          0.7 * fbm(x * 0.02, d * 0.02) * sm(-6, 20, low(c)) +
          dune(x, d) * 5.5 * sm(10, 60, m) +
          0.3 * noi(x * 0.06, d * 0.06);
        h += mesa(x, d, m, 80, 170, 60);
        if (d < 66) h = mix(teeUp(this, x, d, h, 1), h, sm(42, 66, d));
        return h;
      },
      trees: 330,
      tall: 0.95,
      mix: [
        [16, 0.62],
        [15, 0.78],
        [17, 1],
      ],
      open: [
        [
          [1, -80, 20],
          [2, 40, 26],
        ],
        [
          [2, 20, 16],
          [6, 168, 21],
        ],
      ],
      clear: (x, d) => Math.hypot(x - 2, d - 160) > 86,
      thin: () => 1,
      small: () => 1,
    },
    // the green is on the table. There is a ramp, if you ask nicely
    {
      name: 'Tabletop',
      par: 4,
      dry: 1,
      FW: [
        [0, 136, 15],
        [8, 204, 18],
        [24, 262, 16],
        [31, 296, 9],
        [37, 328, 6],
      ],
      RV: [],
      WA: [
        [
          [-220, 120, 6],
          [-60, 108, 7],
          [20, 100, 6],
          [210, 122, 7],
        ],
      ],
      SH: [],
      GREEN: [42, 354, 15, 12.5],
      BK: [
        [-14, 212, 6],
        [34, 206, 5.5],
        [24, 350, 4],
        [56, 342, 4],
      ],
      TEES: { black: [0, -10], blue: [1, 10], white: [3, 30] },
      PINS: PN,
      B: { x0: -190, x1: 240, z0: -490, z1: 80 },
      WL: -9,
      gy: 12.8,
      chute: [
        [
          [1, -70, 22],
          [2, 90, 26],
        ],
      ],
      teeY: d => 2.8 + 7 * (1 - sm(20, 88, d)),
      land(x, d, c, m) {
        let h = 2.8 + 1.3 * fbm(x * 0.014, d * 0.014) * sm(-10, 25, low(c)) + 0.5 * noi(x * 0.04, d * 0.04);
        h += mesa(x, d, m, 40, 130, 44) * sm(9, 36, c.b);
        const w = 2.2 * noi(x * 0.12, d * 0.12),
          t = 12.6 - h;
        h += t * (1 - sm(11, 18, c.g + w));
        const rx = x - (30 + (d - 296) * 0.14);
        h = Math.max(h, mix(3, 12.4, sm(290, 340, d)) * (1 - sm(11, 18, Math.abs(rx))) * (d < 352 ? 1 : 0));
        if (d < 92) h = mix(teeUp(this, x, d, h, 2), h, sm(68, 92, d));
        return h;
      },
      trees: 820,
      tall: 1,
      mix: SAG,
      open: [
        [
          [1, -80, 20],
          [2, 110, 26],
        ],
        [
          [8, 204, 20],
          [42, 354, 26],
        ],
      ],
      clear: () => false,
      thin: () => 1,
      small: () => 1,
    },
    // down in the slot, the walls play too
    {
      name: 'Slot',
      par: 4,
      dry: 1,
      FW: [
        [0, 128, 13.5],
        [-8, 182, 14.5],
        [-28, 236, 14.5],
        [-30, 288, 12],
      ],
      RV: [
        [
          [34, 36, 2.6],
          [24, 110, 2.6],
          [14, 172, 2.8],
          [-6, 232, 2.8],
          [-6, 290, 3],
          [14, 330, 3],
          [20, 420, 3],
        ],
      ],
      SH: [],
      GREEN: [-14, 336, 13.5, 11.5],
      BK: [
        [-32, 332, 4.5],
        [-20, 320, 4],
        [-44, 240, 5],
      ],
      wet: 'Creek',
      TEES: { black: [0, -10], blue: [0, 8], white: [0, 28] },
      PINS: PN,
      B: { x0: -160, x1: 160, z0: -460, z1: 80 },
      WL: -0.9,
      gy: 3.4,
      chute: [
        [
          [0, -90, 15],
          [0, 100, 18],
        ],
        [
          [14, 40, 12],
          [10, 128, 17],
          [2, 182, 18],
          [-18, 236, 19],
          [-18, 290, 18],
          [0, 336, 18],
        ],
      ],
      teeY: d => 2.4 + 7 * (1 - sm(20, 86, d)),
      land(x, d, c, m) {
        let h = 2.2 + 0.9 * fbm(x * 0.016, d * 0.016) * sm(-10, 20, low(c)) + 0.4 * noi(x * 0.05, d * 0.05);
        const n = noi(x * 0.05, d * 0.05);
        h += ter(sm(9, 40, m + 7 * n) * (40 + 16 * noi(x * 0.018, d * 0.018)), 10);
        if (d < 90) h = mix(teeUp(this, x, d, h, 0, 15, 24), h, sm(66, 90, d));
        return h;
      },
      trees: 330,
      tall: 0.7,
      mix: [
        [15, 0.4],
        [13, 0.6],
        [17, 1],
      ],
      open: [
        [
          [0, -90, 14],
          [0, 130, 18],
        ],
        [
          [0, 20, 10],
          [-28, 240, 14],
        ],
      ],
      clear: (x, d) => false,
      thin: () => 1,
      small: () => 0.8,
    },
    // the river turns all the way round on itself, a long way down. Two carries, no other way
    {
      name: 'Horseshoe',
      par: 4,
      dry: 1,
      FW: [
        [-46, 172, 14],
        [-36, 212, 18],
        [-24, 246, 13],
      ],
      RV: [
        [
          [-260, 96, 26],
          [-60, 108, 27],
          [34, 134, 28],
          [74, 216, 30],
          [42, 292, 27],
          [-60, 308, 26],
          [-270, 316, 26],
        ],
      ],
      SH: [],
      lay: 3,
      GREEN: [2, 360, 15.5, 12.5],
      BK: [
        [-60, 206, 5],
        [-14, 214, 5],
        [-18, 366, 4.5],
        [22, 354, 4.5],
        [4, 378, 5],
      ],
      wet: 'River',
      windy: 2,
      TEES: { black: [0, 8], blue: [-2, 24], white: [-4, 40] },
      PINS: PN,
      B: { x0: -210, x1: 210, z0: -500, z1: 90 },
      WL: -38,
      gy: 8.4,
      gorge: { wall: 7, lost: 42 },
      chute: [
        [
          [-1, -70, 22],
          [-4, 56, 26],
        ],
      ],
      teeY: d => 11,
      land(x, d, c, m) {
        let h = 7.6 + 1.2 * fbm(x * 0.016, d * 0.016) * sm(-6, 20, low(c)) + 0.5 * noi(x * 0.05, d * 0.05);
        h += mesa(x, d, m, 42, 130, 46) * sm(6, 40, c.r) * (d > 120 && d < 300 && x < 60 ? 0.25 : 1);
        if (d < 62) h = mix(teeUp(this, x, d, h, -2, 18, 44), h, sm(38, 62, d));
        return h;
      },
      trees: 560,
      tall: 0.8,
      mix: SAG,
      open: [
        [
          [-1, -80, 20],
          [-4, 70, 28],
        ],
        [
          [-4, 60, 24],
          [-36, 212, 24],
        ],
        [
          [-30, 230, 22],
          [2, 360, 26],
        ],
      ],
      clear: () => false,
      thin: () => 1,
      small: () => 0.9,
    },
    // the last one is played by moonlight, to the lights of the pueblo
    {
      name: 'Starlight',
      par: 5,
      dry: 1,
      FW: [
        [0, 142, 16],
        [14, 214, 18],
        [34, 288, 17],
        [12, 358, 16],
        [-18, 416, 14],
      ],
      RV: [],
      WA: [
        [
          [230, 296, 8],
          [110, 312, 8],
          [20, 322, 7],
          [-70, 336, 7],
          [-240, 300, 8],
        ],
      ],
      SH: [],
      GREEN: [-34, 482, 16, 12.5],
      BK: [
        [-54, 474, 5],
        [-16, 490, 4.5],
        [-14, 476, 4],
        [52, 282, 6],
        [-10, 220, 6],
        [-36, 412, 5],
      ],
      pueblo: [-34, 536],
      TEES: { black: [0, -62], blue: [1, -36], white: [2, -8] },
      PINS: PN,
      B: { x0: -200, x1: 220, z0: -660, z1: 140 },
      WL: -9,
      gy: 4.8,
      chute: [
        [
          [0, -130, 20],
          [1, 120, 24],
        ],
      ],
      teeY: d => 2.8 + 7 * (1 - sm(20, 92, d)),
      land(x, d, c, m) {
        let h = 2.8 + 1.3 * fbm(x * 0.013, d * 0.013) * sm(-10, 25, low(c)) + 0.5 * noi(x * 0.04, d * 0.04);
        h += mesa(x, d, m, 40, 130, 50) * sm(9, 36, c.b);
        if (d < 94) h = mix(teeUp(this, x, d, h, 1), h, sm(70, 94, d));
        const q = Math.max(Math.abs(x + 34) - 30, Math.abs(d - 536) - 18);
        return mix(6.2, h, sm(0, 24, q));
      },
      trees: 1050,
      tall: 1.05,
      mix: SAG,
      open: [
        [
          [1, -140, 18],
          [0, 130, 24],
        ],
        [
          [-34, 480, 26],
          [-34, 560, 38],
        ],
      ],
      clear: () => false,
      thin: () => 1,
      small: () => 1,
    },
  ];
  // twelve paints: two of bare ground, sage, rough, two of fairway, green, sand, lit rock, shaded rock, deep and light water
  const MOOD = [
    {
      n: 'First light',
      el: 20,
      az: -70,
      sh: '#7a6aa6',
      li: '#ffe0b4',
      top: '#5b93c8',
      hor: '#ffc9a0',
      fog: '#f0c0a4',
      d: 0.001,
      c: 0.4,
      k: 0.8,
      dr: '#ffd9a0',
      mist: [0, 0],
      pk: [0.34, 0.17, 1, 0],
      p: [
        '#c4683c',
        '#d98d52',
        '#8d8a50',
        '#a08a44',
        '#6a8a3e',
        '#8aa64c',
        '#a2bf62',
        '#f6d3a2',
        '#d9743f',
        '#7c3f55',
        '#2a7f88',
        '#7cc4b8',
      ],
    },
    {
      n: 'Long shadows',
      el: 27,
      az: -112,
      sh: '#6f68a8',
      li: '#ffeac2',
      top: '#3c84c6',
      hor: '#fbdcb4',
      fog: '#efcbac',
      d: 0.001,
      c: 0.3,
      k: 0.86,
      dr: '#ffe2b0',
      mist: [0, 0],
      pk: [-0.42, 0.2, 1, 0],
      p: [
        '#cf7443',
        '#e09a5e',
        '#93925a',
        '#a8924a',
        '#688c42',
        '#88a94f',
        '#a0c264',
        '#f8dab0',
        '#e28048',
        '#8a4356',
        '#2a7f88',
        '#7cc4b8',
      ],
    },
    {
      n: 'Canyon wind',
      el: 36,
      az: -140,
      sh: '#6470b2',
      li: '#fff2d8',
      top: '#2f7ccc',
      hor: '#dfe9e6',
      fog: '#dccfc4',
      d: 0.0008,
      c: 0.56,
      k: 0.7,
      dr: '#fff0cc',
      mist: [-16, 0.35],
      pk: [0.6, 0.22, 1, 0],
      p: [
        '#c96d40',
        '#dd9a60',
        '#8b9058',
        '#a39048',
        '#648c42',
        '#82aa50',
        '#9cc264',
        '#f8dcb2',
        '#da7a48',
        '#7b4058',
        '#1c7c84',
        '#6cc6b4',
      ],
    },
    {
      n: 'Clear noon',
      el: 50,
      az: -100,
      sh: '#6a78bc',
      li: '#fffaec',
      top: '#1f6fca',
      hor: '#bfe0ee',
      fog: '#d8d6cc',
      d: 0.0007,
      c: 0.26,
      k: 0.66,
      dr: '#ffffff',
      mist: [0, 0],
      pk: [0.16, 0.15, 1, 0],
      p: [
        '#d47a48',
        '#e6a566',
        '#8f985c',
        '#aa984e',
        '#5f9146',
        '#7eb054',
        '#9ac868',
        '#fbe4bc',
        '#e58850',
        '#8a4a5c',
        '#1c7c84',
        '#6cc6b4',
      ],
    },
    {
      n: 'Heat haze',
      el: 44,
      az: -60,
      sh: '#7484b8',
      li: '#fff4d6',
      top: '#3f93cc',
      hor: '#ffe6bc',
      fog: '#f4ddb8',
      d: 0.0015,
      c: 0.2,
      k: 0.62,
      dr: '#ffedc0',
      mist: [0, 0],
      pk: [-0.24, 0.12, 1, 0],
      p: [
        '#e2aa68',
        '#efc588',
        '#a2a060',
        '#b8a450',
        '#5c9048',
        '#7bb056',
        '#98c86a',
        '#fbe7c0',
        '#dd8f58',
        '#94586a',
        '#127a80',
        '#62d0bc',
      ],
    },
    {
      n: 'Late gold',
      el: 19,
      az: -128,
      sh: '#75609e',
      li: '#ffd79a',
      top: '#4a78b8',
      hor: '#ffbe80',
      fog: '#eeb48c',
      d: 0.0011,
      c: 0.48,
      k: 0.84,
      dr: '#ffcf80',
      mist: [0, 0],
      pk: [-0.55, 0.24, 1, 0],
      p: [
        '#bd5e38',
        '#d4854a',
        '#8a834a',
        '#9c8640',
        '#68883c',
        '#8aa449',
        '#a2ba5c',
        '#f6cc94',
        '#de7038',
        '#713a56',
        '#2a7f88',
        '#7cc4b8',
      ],
    },
    {
      n: 'Between the walls',
      el: 58,
      az: -150,
      sh: '#8a5a7c',
      li: '#ffe6b8',
      top: '#3a80c4',
      hor: '#ffd8a8',
      fog: '#e8ac84',
      d: 0.0016,
      c: 0.24,
      k: 0.6,
      dr: '#ffe0a0',
      mist: [0, 0],
      pk: [0.5, 0.1, 1, 0],
      p: [
        '#c86a3c',
        '#dc9254',
        '#87904e',
        '#a08e46',
        '#5c8a40',
        '#7ba84c',
        '#96c060',
        '#f6d6a4',
        '#ea8646',
        '#8c3f50',
        '#2a848a',
        '#84ccb8',
      ],
    },
    {
      n: 'Red sunset',
      el: 13,
      az: -34,
      sh: '#6d62a6',
      li: '#ffc48c',
      top: '#3b5798',
      hor: '#ff9c68',
      fog: '#dd9484',
      d: 0.0011,
      c: 0.62,
      k: 0.6,
      dr: '#ffba80',
      mist: [-20, 0.4],
      pk: [0.44, 0.19, 1, 0],
      p: [
        '#a9503a',
        '#c67646',
        '#7e7c4c',
        '#94803e',
        '#64823c',
        '#86a048',
        '#9eb85a',
        '#f2be88',
        '#cf6038',
        '#5e3558',
        '#3a5f8c',
        '#e89a78',
      ],
    },
    {
      n: 'Moonlight',
      el: 32,
      az: -24,
      sh: '#46549c',
      li: '#c6d2f2',
      top: '#0d1746',
      hor: '#4a5c9e',
      fog: '#46548c',
      d: 0.001,
      c: 0.3,
      k: 0.52,
      dr: '#ffe08c',
      mist: [0, 0],
      pk: [0.42, 0.19, 1, 1],
      p: [
        '#7a5868',
        '#987484',
        '#65788a',
        '#7f8a78',
        '#5a8a70',
        '#76a682',
        '#94c096',
        '#d8cce0',
        '#a0788c',
        '#443a66',
        '#22356c',
        '#7c9ad0',
      ],
    },
  ];
  // ---- plants, painted dab by dab on a second sheet
  function plants(rnd) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 2048;
    const c = cv.getContext('2d');
    c.scale(2, 2);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const dab = (x, y, w, h, a, f, al = 0.94) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        c.globalAlpha = al;
        c.fillStyle = f;
        c.beginPath();
        c.moveTo(-w, 0);
        c.bezierCurveTo(-w * 0.7, -h * 1.3, w * 0.4, -h * 1.1, w * 1.25, h * 0.25);
        c.bezierCurveTo(w * 0.3, h * 0.9, -w * 0.6, h * 1.2, -w, 0);
        c.fill();
        c.restore();
      },
      pick = a => a[(rnd() * a.length) | 0];
    const G = ['#1c4038', '#2c5a42', '#4a7a48', '#76a052', '#b9c46c'];
    // a ribbed limb: strokes laid side by side, dark on the right and lit on the left
    const limb = (P, w) => {
      const n = Math.round(w / 3.4);
      c.globalAlpha = 1;
      const line = (o, col, lw) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        P.forEach((p, i) => {
          const a = P[Math.max(0, i - 1)],
            b = P[Math.min(P.length - 1, i + 1)],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
            x = p[0] + ((b[1] - a[1]) / L) * -o,
            y = p[1] + ((b[0] - a[0]) / L) * o;
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        });
        c.stroke();
      };
      line(0, G[0], w);
      const s = P[0][1] > P[P.length - 1][1] ? 1 : -1;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1;
        line(u * w * 0.43 * s, G[Math.max(0, Math.min(4, Math.round(2.1 - u * 1.9 + (i % 2 ? -0.7 : 0.5))))], 3.1);
      }
      for (let k = 0; k < P.length * 5; k++) {
        const p = P[(rnd() * P.length) | 0];
        dab(p[0] + (rnd() - 0.62) * w * 0.7, p[1] + rnd() * 10, 5, 1.4, 1.57, pick(['#d8d68c', '#9dbb5e', '#5d8a4a']), 0.8);
      }
    };
    const curve = (a, b, q, n = 16) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          u = 1 - t;
        return [a[0] * u * u + 2 * q[0] * u * t + b[0] * t * t, a[1] * u * u + 2 * q[1] * u * t + b[1] * t * t];
      });
    const crown = (x, y, n) => {
      for (let i = 0; i < n; i++)
        dab(x + (rnd() - 0.5) * 22, y + (rnd() - 0.5) * 8, 4, 2.6, rnd() * 6, pick(['#fff3dc', '#f4d9c4', '#e8a07c']));
    };
    // 0 saguaro with arms, 1 a younger one
    limb([...curve([128, 300], [62, 190], [60, 310]), [60, 150]], 27);
    limb([...curve([128, 340], [198, 220], [204, 350]), [199, 120]], 28);
    limb(
      [
        [128, 508],
        [126, 300],
        [128, 34],
      ],
      42,
    );
    crown(128, 22, 16);
    crown(60, 140, 8);
    crown(199, 110, 8);
    c.save();
    c.translate(256, 0);
    limb([...curve([128, 360], [182, 280], [186, 366]), [183, 214]], 26);
    limb(
      [
        [128, 508],
        [130, 300],
        [128, 110],
      ],
      40,
    );
    crown(128, 98, 14);
    crown(183, 203, 7);
    c.restore();
    // 2 joshua tree
    c.save();
    c.translate(512, 0);
    const J = (x, y, a, l, w, k) => {
      const X = x + Math.cos(a) * l,
        Y = y + Math.sin(a) * l;
      for (const [o, q] of [
        [2, '#3c2a28'],
        [-1, '#7b5c48'],
        [-3, '#a98868'],
      ]) {
        c.globalAlpha = 1;
        c.strokeStyle = q;
        c.lineWidth = o == 2 ? w : w * 0.5;
        c.beginPath();
        c.moveTo(x + o, y);
        c.lineTo(X + o, Y);
        c.stroke();
      }
      if (k)
        for (const e of [-0.62, 0.55].concat(rnd() < 0.5 ? [0.02] : []))
          J(X, Y, a + e + (rnd() - 0.5) * 0.3, l * (0.62 + rnd() * 0.2), w * 0.72, k - 1);
      else
        for (let L = 0; L < 3; L++)
          for (let i = 0; i < 30; i++) {
            const q = rnd() * 6.28,
              r = 9 + rnd() * 17 - L * 3;
            dab(
              X + Math.cos(q) * r - L * 3,
              Y + Math.sin(q) * r * 0.9 - L * 4,
              9,
              1.9,
              q,
              [
                ['#25433a', '#33543f'],
                ['#4f7448', '#648a4e'],
                ['#a3b45e', '#d8d27e'],
              ][L][i % 2],
            );
          }
    };
    J(128, 508, -1.57, 150, 26, 3);
    c.restore();
    // 3 palo verde: a green-gold cloud on green legs
    c.save();
    c.translate(768, 0);
    for (const a of [-34, 4, 40]) {
      c.globalAlpha = 1;
      for (const [o, q, w] of [
        [1, '#4c5a30', 10],
        [-2, '#8f9c4a', 5],
      ]) {
        c.strokeStyle = q;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(128 + a * 0.12 + o, 508);
        c.quadraticCurveTo(128 + a * 0.4 + o, 430, 128 + a * 1.6 + o, 320);
        c.stroke();
      }
    }
    for (let L = 0; L < 4; L++)
      for (const [x, y, r] of [
        [0, 250, 80],
        [-54, 290, 54],
        [58, 284, 56],
        [8, 196, 56],
        [-34, 226, 48],
        [42, 224, 46],
      ])
        for (let i = 0; i < [86, 64, 40, 18][L]; i++) {
          const q = rnd() * 6.28,
            e = Math.sqrt(rnd()) * r * (1 - L * 0.1);
          dab(
            128 + x + Math.cos(q) * e - L * 7,
            y + Math.sin(q) * e * 0.72 - L * 9,
            5 + rnd() * 6,
            2 + rnd() * 2.4,
            rnd() * 6.3,
            ['#4a5c2c', '#7c8c34', '#b6ab3c', '#f0d458'][L],
          );
        }
    c.restore();
    // 4 reeds
    c.save();
    c.translate(0, 512);
    for (const [cs, n, h] of [
      [['#2f5a3c', '#47743f'], 46, 300],
      [['#6f9a48', '#94b050', '#cfc868'], 52, 440],
    ])
      for (let i = 0; i < n; i++) {
        const x = 128 + (rnd() - 0.5) * 200,
          H = h * (0.55 + rnd() * 0.45),
          l = (rnd() - 0.5) * 46;
        c.strokeStyle = pick(cs);
        c.lineWidth = 2.2 + rnd() * 2.6;
        c.globalAlpha = 0.95;
        c.beginPath();
        c.moveTo(x, 512);
        c.quadraticCurveTo(x + l * 0.2, 512 - H * 0.6, x + l, 512 - H);
        c.stroke();
      }
    c.restore();
    // 5 cottonwood
    c.save();
    c.translate(256, 512);
    c.globalAlpha = 1;
    for (const [o, q, w] of [
      [3, '#4c3d36', 16],
      [-2, '#a8927a', 8],
    ]) {
      c.strokeStyle = q;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(128 + o, 508);
      c.quadraticCurveTo(120 + o, 400, 132 + o, 260);
      c.stroke();
      c.lineWidth = w * 0.5;
      for (const a of [-56, 52]) {
        c.beginPath();
        c.moveTo(127 + o, 400);
        c.quadraticCurveTo(128 + a * 0.4 + o, 330, 128 + a + o, 260);
        c.stroke();
      }
    }
    for (let L = 0; L < 4; L++)
      for (const [x, y, r] of [
        [0, 130, 72],
        [-54, 200, 56],
        [56, 196, 58],
        [0, 240, 64],
        [-40, 100, 46],
        [44, 104, 44],
        [72, 262, 38],
        [-72, 266, 38],
      ])
        for (let i = 0; i < [92, 66, 42, 18][L]; i++) {
          const q = rnd() * 6.28,
            e = Math.sqrt(rnd()) * r * (1 - L * 0.1);
          dab(
            128 + x + Math.cos(q) * e - L * 8,
            y + Math.sin(q) * e * 0.92 - L * 9,
            5 + rnd() * 6,
            3 + rnd() * 3,
            rnd() * 6.3,
            ['#3d5a2c', '#75883a', '#c0a83e', '#f6d766'][L],
          );
        }
    c.restore();
    // 6 date palm
    c.save();
    c.translate(512, 512);
    for (const [o, q, w] of [
      [3, '#4a3430', 17],
      [-1, '#8c6a4c', 12],
      [-4, '#c49a68', 5],
    ]) {
      c.globalAlpha = 1;
      c.strokeStyle = q;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(134 + o, 508);
      c.quadraticCurveTo(112 + o, 330, 130 + o, 130);
      c.stroke();
    }
    for (let y = 140; y < 500; y += 11) dab(126 - Math.sin(((y - 130) / 380) * 3.1) * 10, y, 8, 1.8, 0.12, '#5c4236', 0.7);
    for (let L = 0; L < 3; L++)
      for (let i = 0; i < 13; i++) {
        const a = (-Math.PI * (i + 0.5)) / 13 + (L - 1) * 0.09,
          r = [118, 112, 96][L] * (0.86 + rnd() * 0.2),
          ex = 128 + Math.cos(a) * r,
          ey = 128 + Math.sin(a) * r * 0.72 + (1 - Math.abs(Math.sin(a))) * 62,
          qx = 128 + Math.cos(a) * r * 0.6,
          qy = 112 + Math.sin(a) * r * 0.95;
        for (let k = 0; k < 20; k++) {
          const t = k / 19,
            u = 1 - t,
            x = 128 * u * u + 2 * qx * u * t + ex * t * t - L * 3,
            y = 128 * u * u + 2 * qy * u * t + ey * t * t - L * 4,
            s = (1 - Math.abs(t - 0.45) * 1.3) * 15;
          for (const e of [-1, 1])
            dab(
              x,
              y + e * 2,
              Math.max(3, s),
              1.5,
              Math.atan2(ey - qy, ex - qx) + e * 0.75,
              [
                ['#163c34', '#1f4e3a'],
                ['#35693f', '#4a7f45'],
                ['#8fae50', '#cfd070'],
              ][L][k % 2],
              0.92,
            );
        }
      }
    for (let i = 0; i < 26; i++) dab(128 + (rnd() - 0.5) * 36, 142 + rnd() * 20, 4, 3, rnd() * 6, pick(['#b8621f', '#e09a3a']));
    c.restore();
    // 7 sage, agave and prickly pear, all low to the ground
    c.save();
    c.translate(768, 512);
    for (let L = 0; L < 4; L++)
      for (const [x, y, r] of [
        [-52, 458, 46],
        [10, 440, 54],
        [66, 464, 42],
      ])
        for (let i = 0; i < [74, 54, 34, 16][L]; i++) {
          const q = rnd() * 6.28,
            e = Math.sqrt(rnd()) * r * (1 - L * 0.12),
            Y = y + Math.sin(q) * e * 0.9 - L * 5;
          if (Y > 508) continue;
          dab(
            128 + x + Math.cos(q) * e - L * 5,
            Y,
            7 + rnd() * 5,
            1.8 + rnd() * 1.6,
            -1.57 + (x + Math.cos(q) * e) / 90 + (rnd() - 0.5) * 0.7,
            ['#3f4e44', '#65785a', '#93a072', '#d4d49a'][L],
          );
        }
    for (const [x, y, r] of [
      [176, 470, 17],
      [196, 446, 15],
      [170, 440, 13],
      [206, 474, 14],
    ]) {
      c.globalAlpha = 1;
      c.fillStyle = '#2f5a42';
      c.beginPath();
      c.ellipse(x + 2, y + 1, r * 0.8, r * 1.1, 0.2, 0, 7);
      c.fill();
      c.fillStyle = '#6f9a50';
      c.beginPath();
      c.ellipse(x - 2, y - 2, r * 0.62, r * 0.9, 0.2, 0, 7);
      c.fill();
      dab(x - 1, y - r, 4, 3, 0, '#d8436a');
    }
    c.restore();
    return cv;
  }
  return { HOLES, MOOD, plants };
};
