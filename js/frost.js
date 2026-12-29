// Driftwood: Frostline, the mountain nine in the snow. Water is frozen and part of the ground, deep rough is deep snow.
// Same units and hole format as world.js. Extras: lift [x, d, x, d, cable height], chalet [x, d, half width, half depth, turn],
// snowmen [x, d, size], gates [x, d] pairs of slalom poles, flakes how hard it snows
'use strict';
const FROST = ({ sm, mix, noi, fbm }) => {
  const low = c => Math.min(c.f, c.g),
    PN = [
      [-5, -2],
      [5, 3],
      [0, 5],
      [6, -3],
      [-4, 4],
      [1, -5],
    ],
    PINE = [
      [0, 0.55],
      [1, 1],
    ];
  const teeUp = (o, x, d, h, x0, a = 18, b = 42) =>
    mix(o.teeY(d) + 0.35 * noi(x * 0.08, d * 0.08), h, sm(a, b, Math.abs(x - x0)));
  // drifts: soft ridges the wind has pushed up
  const drift = (x, d, c, amp = 1) =>
    2.8 +
    amp * (1.8 * noi(x * 0.012 + 4, d * 0.012) + 0.9 * Math.abs(noi(x * 0.03 + 1, d * 0.021))) * sm(-8, 24, low(c)) +
    0.25 * noi(x * 0.05, d * 0.05);
  // walls of the valley: steep, broken, more rock the higher they go
  const peaks = (x, d, m, a, b, h) =>
    sm(a, b, m) * h * (0.55 + 0.5 * noi(x * 0.009 + 11, d * 0.009) + 0.3 * Math.abs(noi(x * 0.026, d * 0.026 + 7)));
  // a slope from height a to height b between two distances, straight in the middle and eased at both ends
  const ramp = (d, d0, d1, a, b) => {
    const t = Math.min(1, Math.max(0, (d - d0) / (d1 - d0))),
      e = 0.16,
      k = 1 / (1 - e),
      q = t < e ? (k * t * t) / (2 * e) : t > 1 - e ? 1 - (k * (1 - t) * (1 - t)) / (2 * e) : k * (t - e / 2);
    return mix(a, b, q);
  };
  const base = {
    snow: 1,
    ice: 1,
    WL: -0.9,
    SH: [],
    RV: [],
    PINS: PN,
    tall: 1,
    mix: PINE,
    clear: () => false,
    thin: () => 1,
    small: () => 1,
    wet: 'Ice',
    flakes: 0.35,
  };
  const HOLES = [
    // the chairlift runs right across the fairway, and it never stops
    {
      ...base,
      name: 'First Chair',
      par: 4,
      FW: [
        [0, 126, 14],
        [-8, 188, 16],
        [6, 246, 15],
        [30, 296, 12],
      ],
      GREEN: [48, 338, 13.5, 11],
      BK: [
        [31, 332, 4.5],
        [63, 344, 4.5],
        [-28, 214, 6],
        [26, 224, 5],
      ],
      TEES: { black: [0, -20], blue: [2, 4], white: [4, 28] },
      B: { x0: -200, x1: 210, z0: -470, z1: 90 },
      gy: 5,
      chute: [
        [
          [2, -80, 20],
          [2, 100, 24],
        ],
      ],
      teeY: d => 3 + 7 * (1 - sm(20, 96, d)),
      land(x, d, c, m) {
        let h = drift(x, d, c) + peaks(x, d, m, 34, 130, 44);
        if (d < 98) h = mix(teeUp(this, x, d, h, 2), h, sm(74, 98, d));
        return h;
      },
      trees: 1250,
      open: [
        [
          [2, -90, 18],
          [2, 120, 22],
        ],
        [
          [-84, 96, 7],
          [78, 300, 7],
        ],
      ],
      lift: [-84, 96, 78, 300, 15],
      chalet: [-58, 62, 9, 6, 0.5],
      snowmen: [
        [22, 150, 1],
        [-26, 262, 1.2],
      ],
    },
    // a tee on top of the mountain and a green a long, long way down
    {
      ...base,
      name: 'The Drop',
      high: 1,
      par: 3,
      FW: [
        [6, 160, 8],
        [4, 172, 8],
      ],
      GREEN: [2, 186, 14, 11.5],
      BK: [
        [-16, 180, 4.5],
        [19, 190, 4.5],
        [2, 203, 4],
      ],
      PO: [[-34, 150, 22, 16]],
      TEES: { black: [0, -18], blue: [1, 0], white: [2, 18] },
      B: { x0: -190, x1: 190, z0: -370, z1: 90 },
      gy: 4.4,
      look: [0, 4, 186],
      chute: [
        [
          [1, -80, 16],
          [1, 20, 16],
          [3, 120, 34],
        ],
      ],
      // three ledges stepping down the summit, so every tee looks straight over the edge
      teeY: d => 62 - 0.44 * Math.max(-20, Math.min(22, d)),
      land(x, d, c, m) {
        const v = drift(x, d, c, 0.8) + peaks(x, d, m, 26, 120, 40);
        // the summit: flat on top, a long steep snowfield below it
        const w = Math.abs(x - 1),
          top = this.teeY(d) - 26 * sm(13, 60, w) - 14 * sm(60, 150, w) + 1.2 * noi(x * 0.07, d * 0.07) * sm(8, 20, w);
        return Math.max(v, ramp(d, 23, 116, top, v - 2) + 2.2 * noi(x * 0.05, d * 0.05) * sm(30, 50, d) * sm(140, 110, d));
      },
      trees: 1050,
      open: [
        [
          [1, -90, 14],
          [1, 30, 18],
          [3, 150, 34],
        ],
      ],
      snowmen: [[24, 168, 1.1]],
      flakes: 0.25,
    },
    // a frozen lake fills the inside of the bend. Skid across it if you dare
    {
      ...base,
      name: 'Pond Hockey',
      par: 4,
      FW: [
        [-8, 130, 14],
        [-34, 190, 15],
        [-38, 248, 14],
        [-10, 304, 12],
      ],
      PO: [
        [26, 222, 42, 56],
        [58, 168, 24, 26],
      ],
      GREEN: [26, 330, 13.5, 11],
      BK: [
        [8, 322, 4.5],
        [42, 336, 4.5],
        [-58, 218, 6],
        [26, 346, 4],
      ],
      TEES: { black: [0, -18], blue: [2, 6], white: [4, 28] },
      B: { x0: -200, x1: 200, z0: -460, z1: 90 },
      gy: 3.4,
      chute: [
        [
          [2, -80, 20],
          [0, 104, 24],
        ],
      ],
      teeY: d => 3 + 6 * (1 - sm(18, 94, d)),
      land(x, d, c, m) {
        let h = drift(x, d, c, 0.8) + peaks(x, d, m, 36, 140, 38);
        if (d < 96) h = mix(teeUp(this, x, d, h, 2), h, sm(72, 96, d));
        return h;
      },
      trees: 1150,
      open: [
        [
          [2, -90, 18],
          [0, 120, 22],
        ],
        [
          [0, 120, 20],
          [26, 330, 20],
        ],
      ],
      snowmen: [
        [22, 196, 1.3],
        [34, 240, 1],
        [10, 236, 0.9],
      ],
      chalet: [84, 214, 9, 6, -0.6],
    },
    // it lands on the side of a mountain and just keeps going
    {
      ...base,
      name: 'Runaway',
      high: 1,
      par: 4,
      FW: [
        [0, 146, 15],
        [0, 214, 17],
        [-4, 300, 18],
        [-2, 390, 18],
        [8, 452, 15],
        [18, 484, 12],
      ],
      GREEN: [28, 526, 14, 11.5],
      BK: [
        [11, 519, 4.5],
        [45, 528, 4.5],
        [-22, 466, 6],
        [30, 543, 4.2],
      ],
      TEES: { black: [0, -26], blue: [1, 0], white: [2, 24] },
      B: { x0: -200, x1: 210, z0: -660, z1: 100 },
      gy: 5.4,
      chute: [
        [
          [1, -90, 20],
          [1, 120, 26],
        ],
      ],
      teeY: d => 72 + 0.14 * Math.max(0, Math.min(140, 110 - d)),
      land(x, d, c, m) {
        const v = drift(x, d, c, 0.7),
          line = ramp(d, 178, 424, 69, 1.4),
          // the run is a wide trough, so a ball that strays comes back
          side = Math.max(0, Math.abs(x + 2) - 17);
        let h = v + line + Math.min(9, side * side * 0.012) * sm(170, 220, d) * sm(470, 400, d) + peaks(x, d, m, 34, 130, 30);
        if (d < 130)
          h = mix(this.teeY(d) + 0.3 * noi(x * 0.08, d * 0.08), h, Math.max(sm(18, 44, Math.abs(x - 1)), sm(60, 130, d)));
        return h;
      },
      trees: 1500,
      open: [
        [
          [1, -100, 18],
          [1, 150, 24],
        ],
      ],
      gates: [
        [-12, 250],
        [10, 300],
        [-12, 350],
        [10, 400],
      ],
      flakes: 0.3,
    },
    // a lane through the pines hardly wider than the fairway, with a cabin at the corner
    {
      ...base,
      name: 'Cabin Fever',
      par: 4,
      FW: [
        [0, 124, 11.5],
        [10, 180, 12.5],
        [30, 232, 12],
        [28, 284, 10.5],
      ],
      GREEN: [12, 328, 13, 10.5],
      BK: [
        [-4, 322, 4.5],
        [28, 334, 4.5],
        [12, 206, 5],
        [48, 246, 5],
      ],
      TEES: { black: [0, -20], blue: [2, 4], white: [4, 26] },
      B: { x0: -190, x1: 200, z0: -460, z1: 90 },
      gy: 6.2,
      chute: [
        [
          [2, -80, 17],
          [2, 100, 19],
        ],
      ],
      teeY: d => 4 + 6 * (1 - sm(18, 94, d)),
      land(x, d, c, m) {
        let h = drift(x, d, c, 1.2) + 2.4 * sm(180, 320, d) + peaks(x, d, m, 24, 110, 36);
        if (d < 96) h = mix(teeUp(this, x, d, h, 2), h, sm(72, 96, d));
        return h;
      },
      trees: 1900,
      open: [
        [
          [2, -90, 15],
          [2, 122, 16],
        ],
      ],
      chalet: [66, 268, 8, 6, -0.9],
      snowmen: [[50, 286, 1.2]],
      flakes: 0.5,
    },
    // the green floats in a sea of drifts
    {
      ...base,
      name: 'Snowdrift',
      par: 3,
      FW: [
        [-4, 140, 6],
        [-6, 150, 6],
      ],
      GREEN: [-8, 160, 13, 10.5],
      BK: [
        [8, 154, 4.5],
        [-24, 158, 4.5],
        [-10, 175, 4],
      ],
      TEES: { black: [0, -14], blue: [2, 3], white: [4, 20] },
      B: { x0: -170, x1: 170, z0: -350, z1: 80 },
      gy: 5.6,
      chute: [
        [
          [2, -70, 20],
          [2, 60, 26],
        ],
      ],
      teeY: d => 3 + 7 * (1 - sm(16, 74, d)),
      land(x, d, c, m) {
        const w = Math.pow(Math.abs(Math.sin(x * 0.06 + d * 0.035 + noi(x * 0.02, d * 0.02) * 2)), 1.5);
        let h = drift(x, d, c, 0.7) + 4.6 * w * sm(8, 24, low(c)) * sm(40, 80, d) + peaks(x, d, m, 44, 130, 34);
        if (d < 78) h = mix(teeUp(this, x, d, h, 2), h, sm(54, 78, d));
        return h;
      },
      trees: 750,
      open: [
        [
          [2, -80, 18],
          [0, 80, 26],
        ],
        [
          [0, 80, 30],
          [-8, 170, 32],
        ],
      ],
      snowmen: [
        [-34, 132, 1.4],
        [24, 142, 1.1],
        [32, 170, 1.5],
        [-40, 168, 1],
      ],
      flakes: 0.7,
    },
    // three turns downhill, with the gates still up from the race
    {
      ...base,
      name: 'Slalom',
      high: 1,
      par: 4,
      FW: [
        [-6, 130, 13],
        [-32, 184, 13],
        [-14, 238, 13],
        [22, 284, 12.5],
        [20, 334, 11.5],
      ],
      GREEN: [-6, 374, 13.5, 11],
      BK: [
        [-22, 368, 4.5],
        [10, 380, 4.5],
        [-6, 196, 5.5],
        [-2, 282, 5.5],
        [44, 306, 5],
      ],
      TEES: { black: [0, -18], blue: [1, 6], white: [2, 28] },
      B: { x0: -200, x1: 200, z0: -510, z1: 90 },
      gy: 4.8,
      chute: [
        [
          [1, -80, 20],
          [0, 104, 24],
        ],
      ],
      teeY: d => 42 + 0.1 * Math.max(0, Math.min(100, 70 - d)),
      land(x, d, c, m) {
        let h = drift(x, d, c, 0.8) + ramp(d, 60, 346, 38, 0) + peaks(x, d, m, 30, 120, 34);
        if (d < 100)
          h = mix(this.teeY(d) + 0.3 * noi(x * 0.08, d * 0.08), h, Math.max(sm(18, 42, Math.abs(x - 1)), sm(44, 100, d)));
        return h;
      },
      trees: 1300,
      open: [
        [
          [1, -90, 18],
          [0, 124, 22],
        ],
      ],
      gates: [
        [-22, 172],
        [-34, 206],
        [-6, 246],
        [22, 270],
        [30, 312],
        [12, 346],
      ],
      flakes: 0.3,
    },
    // you can barely see the flag, and the wind is no help
    {
      ...base,
      name: 'Whiteout',
      par: 4,
      FW: [
        [0, 124, 14],
        [-10, 184, 15],
        [-4, 242, 14.5],
        [16, 292, 12],
      ],
      GREEN: [30, 336, 13.5, 11],
      BK: [
        [13, 330, 4.5],
        [46, 340, 4.5],
        [-30, 212, 6],
        [16, 216, 5],
      ],
      TEES: { black: [0, -18], blue: [2, 6], white: [4, 28] },
      B: { x0: -200, x1: 200, z0: -470, z1: 90 },
      gy: 21,
      windy: 9,
      chute: [
        [
          [2, -80, 20],
          [0, 104, 24],
        ],
      ],
      teeY: d => 3 + 3 * (1 - sm(18, 94, d)),
      land(x, d, c, m) {
        let h = drift(x, d, c) + ramp(d, 130, 330, 0, 17) + peaks(x, d, m, 36, 140, 36);
        if (d < 96) h = mix(teeUp(this, x, d, h, 2), h, sm(72, 96, d));
        return h;
      },
      trees: 1000,
      open: [
        [
          [2, -90, 18],
          [0, 120, 22],
        ],
      ],
      snowmen: [[-20, 262, 1.2]],
      flakes: 1,
    },
    // home, under the northern lights, with the lodge windows lit
    {
      ...base,
      name: 'Northern Lights',
      par: 5,
      FW: [
        [0, 136, 14.5],
        [12, 206, 16],
        [2, 276, 16],
        [-26, 344, 15],
        [-30, 408, 14],
        [-10, 448, 12],
      ],
      PO: [
        [44, 300, 30, 40],
        [-66, 384, 20, 30],
      ],
      GREEN: [10, 492, 14.5, 11.5],
      BK: [
        [-8, 486, 5],
        [28, 488, 4.5],
        [-16, 226, 6],
        [-2, 330, 5],
        [-8, 420, 5],
      ],
      TEES: { black: [0, -34], blue: [2, -6], white: [4, 24] },
      B: { x0: -210, x1: 210, z0: -660, z1: 100 },
      gy: 5.2,
      chute: [
        [
          [1, -90, 20],
          [0, 112, 25],
        ],
      ],
      teeY: d => 3 + 8 * (1 - sm(18, 98, d)),
      land(x, d, c, m) {
        let h = drift(x, d, c, 0.9) + peaks(x, d, m, 40, 150, 40);
        if (d < 100) h = mix(teeUp(this, x, d, h, 1), h, sm(76, 100, d));
        const q = Math.max(Math.abs(x - 8) - 26, Math.abs(d - 540) - 14);
        return mix(7, h, sm(0, 24, q));
      },
      trees: 1300,
      open: [
        [
          [1, -100, 18],
          [0, 134, 23],
        ],
        [
          [10, 480, 24],
          [8, 560, 42],
        ],
        [
          [-70, 560, 8],
          [-150, 420, 8],
        ],
      ],
      chalet: [8, 542, 20, 9, 0, 1],
      lift: [-46, 560, -150, 400, 14],
      snowmen: [
        [-18, 512, 1.2],
        [36, 512, 1],
      ],
      flakes: 0.4,
      night: 1,
    },
  ];
  const M = (n, el, az, sh, li, top, hor, fog, d, c, k, dr, mist, pk, p, o) => ({
    n,
    el,
    az,
    sh,
    li,
    top,
    hor,
    fog,
    d,
    c,
    k,
    dr,
    mist,
    pk,
    p: p.split(' '),
    ...o,
  });
  // ground, ground, wind-blown snow, light snow over grass, fairway, fairway, green, sand, rock, rock in shade, deep ice, light ice
  const MOOD = [
    M(
      'Alpine dawn',
      14,
      -70,
      '#8d93c8',
      '#ffe0c8',
      '#5f93cf',
      '#ffd0c0',
      '#eccfd2',
      0.0012,
      0.4,
      0.5,
      '#ffffff',
      [0, 0],
      [0.32, 0.27, 1, 0],
      '#dfe4f2 #eef0f8 #fbf3f2 #a9bc9e #6f9c5c #8fb86e #a8cc80 #ecd9ba #a39ca8 #5d5a78 #7fb0cc #d2ebf4',
    ),
    M(
      'Bluebird day',
      38,
      -120,
      '#7f97cc',
      '#fff8ea',
      '#2f7fd0',
      '#cfe6f6',
      '#cfe0ee',
      0.0008,
      0.3,
      0.55,
      '#ffffff',
      [0, 0],
      [-0.2, 0.3, 1, 0],
      '#e3ebf6 #f3f6fb #ffffff #a6bf9c #64985a #86b76a #a0cc7c #f0dfc0 #a8a4ac #5f6080 #6fb0d6 #d6eff9',
    ),
    M(
      'Skating weather',
      30,
      116,
      '#8096c8',
      '#fff4dc',
      '#3f8bd0',
      '#d8e8f2',
      '#d2e0ea',
      0.0009,
      0.42,
      0.55,
      '#ffffff',
      [0, 0],
      [0.4, 0.24, 1, 0],
      '#e0e8f4 #f0f4fa #fffdf6 #a4bc9a #67985a #89b66a #a3ca7c #efddbc #a6a0a8 #5c5c7a #78b2d2 #dcf2fa',
    ),
    M(
      'Fresh powder',
      26,
      -104,
      '#7d8fcc',
      '#fff0d2',
      '#3c86d4',
      '#e2e4ee',
      '#d8deea',
      0.0008,
      0.36,
      0.6,
      '#ffffff',
      [0, 0],
      [0.05, 0.3, 1, 0],
      '#dfe7f5 #f1f4fb #fffaf0 #a2ba98 #659858 #87b668 #a2ca7a #efdcba #a29ca6 #585878 #74aed0 #d6eef8',
    ),
    M(
      'Low sun',
      15,
      84,
      '#8f88c4',
      '#ffd6a4',
      '#5a88c4',
      '#ffd0a0',
      '#e8c8b8',
      0.0012,
      0.46,
      0.7,
      '#fff4e0',
      [0, 0],
      [-0.4, 0.22, 1, 0],
      '#dcdcee #eee6ee #fff0dc #a8b490 #6f9252 #92b062 #acc674 #f0d4aa #a8949c #5e5270 #86a6c4 #dfe4ee',
    ),
    M(
      'Soft snowfall',
      34,
      -60,
      '#93a0c4',
      '#f4f2f0',
      '#8ba3bd',
      '#dbe3ea',
      '#d3dce5',
      0.0022,
      0.8,
      0.3,
      '#ffffff',
      [5, 0.3],
      [0.3, 0.2, 0.7, 0],
      '#dde4ee #ebeff5 #f8f9fb #a5b79e #6b9560 #8bb070 #a5c582 #e8dac0 #a09ca6 #626480 #84aac0 #d6e6ee',
    ),
    M(
      'Alpenglow',
      9,
      62,
      '#8878c0',
      '#ffb59a',
      '#4a68b0',
      '#ff9f98',
      '#d898a8',
      0.0012,
      0.5,
      0.66,
      '#ffe8e4',
      [0, 0],
      [-0.3, 0.3, 1, 0],
      '#d2cce8 #e6d6e8 #ffdcd4 #9ea68e #688a54 #88a864 #a2be76 #ecc6a8 #a88794 #5a4a72 #7a90c0 #e0cee0',
    ),
    M(
      'Whiteout',
      30,
      -30,
      '#a3adc2',
      '#eef0f2',
      '#b4c0cc',
      '#d6dde4',
      '#d2dae2',
      0.0052,
      0.9,
      0.2,
      '#ffffff',
      [8, 0.6],
      [0.3, 0.1, 0.4, 0],
      '#d8dee7 #e4e9ef #f0f3f6 #a4b3a0 #6c9264 #8aac72 #a2c084 #dfd5c2 #a0a0a8 #6a6e84 #8aa8b8 #d2e0e8',
    ),
    M(
      'Northern lights',
      26,
      -20,
      '#5a68b4',
      '#d2e2f4',
      '#0c1640',
      '#2f4a86',
      '#3c5288',
      0.001,
      0.22,
      0.5,
      '#eaf4ff',
      [0, 0],
      [0.45, 0.24, 1, 1],
      '#8a98c8 #a2b0d8 #b8c6e6 #7f9690 #568466 #72a47e #8ebc92 #c8bcc0 #7a7a98 #3c3e68 #3c64a0 #a4c8e4',
      { aur: 1, disc: [0.9994, 0.9997] },
    ),
  ];

  // ---- build the mountain: lifts, chalets, snowmen and gates
  function build({ def, G, H, box, lit, glowM, U, solids, rockP }) {
    const lp = [],
      SNOW = 0xf4f7fc,
      LOG = 0x7a4f33,
      DARK = 0x3e2a20,
      GLOW = 0xffc060,
      STEEL = 0x5d6875,
      at = (x, z, r) => (u, v) => [x + u * Math.cos(r) + v * Math.sin(r), z - u * Math.sin(r) + v * Math.cos(r)];
    const cyl = (a, b, h, col, x, y, z, n = 12) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), lit({ color: col, shininess: 0, opacity: 0 }));
      m.position.set(x, y, z);
      G.add(m);
      return m;
    };
    if (def.chalet) {
      const [x, d, a, b, rot, big] = def.chalet,
        z = -d,
        y0 = Math.min(H(x, z), H(x + a, z), H(x - a, z), H(x, z + b), H(x, z - b)) - 0.5,
        e = big ? 7.4 : 4.6,
        r = big ? 8.6 : 5.6,
        P = at(x, z, rot),
        put = (w, h, dd, u, y, v, c, o) => box(w, h, dd, ...(q => [q[0], y0 + y, q[1]])(P(u, v)), c, rot, o),
        prism = (w, h, dep, v, y, c) => {
          const s = new THREE.Shape();
          s.moveTo(-w, 0);
          s.lineTo(0, h);
          s.lineTo(w, 0);
          s.closePath();
          const g = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false });
          g.translate(0, 0, -dep / 2);
          const m = new THREE.Mesh(g, lit({ color: c, shininess: 0, opacity: 0 })),
            q = P(0, v);
          m.position.set(q[0], y0 + y, q[1]);
          m.rotation.y = rot;
          G.add(m);
        };
      put(a * 2 + 0.6, 1.6, b * 2 + 0.6, 0, 0.8, 0, 0x8d8c94);
      put(a * 2, e, b * 2, 0, e / 2, 0, LOG);
      for (let i = 1; i < (big ? 9 : 6); i++) put(a * 2 + 0.12, 0.12, b * 2 + 0.12, 0, 1.2 + i * 0.78, 0, DARK);
      prism(a, r, b * 2, 0, e, LOG);
      // a thick blanket of snow on both slopes
      const L = Math.hypot(a, r) + 1.2,
        g = Math.atan2(r, a);
      for (const s of [-1, 1])
        for (const [t, y, c, k] of [
          [0.3, 0, DARK, 0],
          [0.75, 0.5, SNOW, -0.3],
        ]) {
          const q = P((s * (a + 0.5)) / 2, 0),
            m = box(L + k, t, b * 2 + 2.6 + k, q[0], y0 + e + r / 2 + 0.1 + y, q[1], c, rot);
          m.rotateZ(-s * g);
        }
      // lit windows, front and sides, and a door
      const w = (u, y, v, ww, hh, side) => {
        put(side ? 0.18 : ww + 0.4, hh + 0.4, side ? ww + 0.4 : 0.18, u, y, v, DARK);
        put(side ? 0.28 : ww, hh, side ? ww : 0.28, u, y, v, GLOW, { glow: 1 });
        const q = P(u + (side ? Math.sign(u) * 0.8 : 0), v + (side ? 0 : Math.sign(v) * 0.8));
        lp.push(q[0], y0 + y, q[1]);
      };
      const N = big ? [-14, -8.5, 8.5, 14] : [-5.2, 5.2];
      for (const u of N) w(u, e * 0.55, b + 0.06, 2.2, 2);
      if (big) {
        for (const u of [-4, 0, 4]) w(u, 4.2, b + 0.06, 3, 5);
        for (const u of [-5, 0, 5]) w(u, e + 3, b + 0.06, 2, 2.2);
        put(a * 2 + 4, 0.4, 5, 0, 1.4, b + 2.6, 0x8f6b4a);
        for (let i = -11; i <= 11; i++) put(0.22, 1.4, 0.22, i * 1.9, 2.2, b + 5, DARK);
        put(a * 2 + 4, 0.2, 0.3, 0, 2.95, b + 5, SNOW);
      } else put(1.7, 2.9, 0.25, 0, 1.5, b + 0.08, DARK);
      for (const s of [-1, 1]) w(s * (a + 0.06), e * 0.55, 0, 2, 1.8, 1);
      const ch = P(a * 0.5, -b * 0.3);
      box(2.2, r + 3.4, 2.2, ch[0], y0 + e + (r + 3.4) / 2 - 1.4, ch[1], 0x7d7c86, rot);
      box(2.7, 0.6, 2.7, ch[0], y0 + e + r + 2, ch[1], SNOW, rot);
      solids.push({ k: 'lodge', x, z, c: Math.cos(rot), s: Math.sin(rot), a: a + 0.4, b: b + 0.4, y0, e, r });
    }
    for (const [x, d, s] of def.snowmen || []) {
      const y = H(x, -d),
        ball = (r, h) => {
          const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 12), lit({ color: SNOW, shininess: 0, opacity: 0 }));
          m.position.set(x, y + h * s, -d);
          G.add(m);
          rockP.push([x, y + h * s, -d, r * s, 'snowman']);
        };
      ball(1.05, 0.75);
      ball(0.76, 2.1);
      ball(0.52, 3.15);
      cyl(0.5 * s, 0.5 * s, 0.1 * s, 0x20242c, x, y + 3.6 * s, -d);
      cyl(0.32 * s, 0.34 * s, 0.6 * s, 0x20242c, x, y + 3.95 * s, -d);
      cyl(0.36 * s, 0.36 * s, 0.14 * s, 0xb9321c, x, y + 3.74 * s, -d);
      cyl(0, 0.1 * s, 0.6 * s, 0xf08a2c, x, y + 3.15 * s, -d + 0.75 * s, 8).rotation.x = Math.PI / 2;
      for (const e of [-1, 1]) {
        box(0.1 * s, 0.1 * s, 0.1 * s, x + e * 0.19 * s, y + 3.32 * s, -d + 0.48 * s, 0x20242c);
        box(1.5 * s, 0.09 * s, 0.09 * s, x + e * 1.2 * s, y + 2.5 * s, -d, DARK).rotateZ(e * 0.5);
      }
      for (const h of [1.8, 2.1, 2.4]) box(0.12 * s, 0.12 * s, 0.1 * s, x, y + h * s, -d + 0.76 * s, 0x20242c);
      cyl(0.6 * s, 0.62 * s, 0.24 * s, 0xb9321c, x, y + 2.72 * s, -d);
    }
    (def.gates || []).forEach(([x, d], i) => {
      const c = i % 2 ? 0x2f6fc0 : 0xd5382a;
      for (const e of [-2.2, 2.2]) {
        const y = H(x + e, -d);
        cyl(0.09, 0.09, 3.2, c, x + e, y + 1.5, -d, 8);
      }
      const y = H(x, -d);
      box(4.4, 1.1, 0.08, x, y + 2.3, -d, c);
      box(4.4, 0.16, 0.1, x, y + 2.3, -d, SNOW);
    });
    if (def.lift) {
      const [x0, d0, x1, d1, h] = def.lift,
        L = Math.hypot(x1 - x0, d1 - d0),
        n = Math.max(2, Math.round(L / 62)),
        rot = Math.atan2(d1 - d0, x1 - x0),
        px = Math.sin(rot),
        pz = Math.cos(rot),
        T = Array.from({ length: n + 1 }, (_, i) => {
          const x = mix(x0, x1, i / n),
            d = mix(d0, d1, i / n);
          return [x, H(x, -d) + (i == 0 || i == n ? 5 : h), -d];
        });
      T.forEach(([x, y, z], i) => {
        const g0 = H(x, z),
          m = cyl(0.42, 0.62, y - g0 + 1.6, STEEL, x, (y + g0) / 2 - 0.2, z, 14);
        m.rotation.y = rot;
        box(0.5, 0.45, 6.6, x, y + 0.5, z, STEEL, rot);
        for (const e of [-1, 1]) box(1.9, 0.5, 0.4, x + px * e * 2.8, y + 0.2, z + pz * e * 2.8, 0xd5382a, rot);
        solids.push({ k: 'pole', x, z, a: 0.6, y0: g0 - 0.5, e: y - g0 + 1 });
        // a hut where the ride starts and ends
        if (i == 0 || i == n) {
          box(7, 0.4, 9, x, y + 1.4, z, 0x33566e, rot);
          box(7.2, 0.6, 9.2, x, y + 1.8, z, SNOW, rot);
        }
      });
      for (const e of [-1, 1])
        for (let i = 0; i < n; i++) {
          const A = T[i],
            B = T[i + 1],
            len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]),
            m = cyl(
              0.05,
              0.05,
              len,
              0x22262c,
              (A[0] + B[0]) / 2 + px * e * 2.8,
              (A[1] + B[1]) / 2,
              (A[2] + B[2]) / 2 + pz * e * 2.8,
              5,
            );
          m.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(),
          );
        }
      // chairs that ride round and round
      const parts = [
          [0.1, 2, 0.1, 0, -1, 0, 0x2a3038],
          [0.9, 0.12, 2.2, 0.3, -2.05, 0, 0xd5382a],
          [0.12, 1, 2.2, -0.2, -1.6, 0, 0xd5382a],
          [0.1, 0.1, 2.3, 0.7, -1.5, 0, 0x2a3038],
        ],
        pos = [],
        nor = [],
        col = [],
        cc = new THREE.Color();
      for (const [w, hh, dd, x, y, z, c] of parts) {
        const g = new THREE.BoxGeometry(w, hh, dd).toNonIndexed();
        g.translate(x, y, z);
        pos.push(...g.attributes.position.array);
        nor.push(...g.attributes.normal.array);
        cc.set(c);
        for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b);
      }
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      cg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      cg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const each = 17,
        N = Math.floor(L / each) * 2,
        C = new THREE.InstancedMesh(cg, lit({ vertexColors: true, shininess: 0, opacity: 0 }), N),
        Mx = new THREE.Matrix4(),
        Q = new THREE.Quaternion(),
        Y = new THREE.Vector3(0, 1, 0),
        V = new THREE.Vector3(),
        S = new THREE.Vector3(1, 1, 1),
        loop = (N / 2) * each,
        ride = () => {
          const t = U.uT.value * 2.3;
          for (let i = 0; i < N; i++) {
            const e = i % 2 ? 1 : -1,
              s = (((i >> 1) * each + t) % loop) / loop,
              u = (e > 0 ? s : 1 - s) * n,
              k = Math.min(n - 1, u | 0),
              f = u - k;
            V.set(
              mix(T[k][0], T[k + 1][0], f) + px * e * 2.8,
              mix(T[k][1], T[k + 1][1], f),
              mix(T[k][2], T[k + 1][2], f) + pz * e * 2.8,
            );
            Q.setFromAxisAngle(Y, rot + (e > 0 ? 0 : Math.PI));
            Mx.compose(V, Q, S);
            C.setMatrixAt(i, Mx);
          }
          C.instanceMatrix.needsUpdate = true;
        };
      ride();
      C.onBeforeRender = ride;
      C.frustumCulled = false;
      G.add(C);
    }
    if (lp.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const m = new THREE.Points(g, glowM);
      m.renderOrder = 3;
      m.frustumCulled = false;
      if (def.night) G.add(m);
    }
  }
  // the Evergreen tree sheet with snow laid on every bough
  function snowy(sheet) {
    const c = document.createElement('canvas'),
      n = (c.width = c.height = sheet.width);
    const x = c.getContext('2d');
    x.drawImage(sheet, 0, 0);
    const im = x.getImageData(0, 0, n, n),
      p = im.data,
      s = new Uint8Array(n * n),
      up = Math.round(n / 110);
    for (let i = 0; i < n * n; i++) s[i] = p[i * 4 + 3];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        if (s[k] < 40) continue;
        // snow sits where there is sky just above, and on the lighter strokes
        let sky = 0;
        for (let q = 1; q < 5; q++) if (j - q * up < 0 || s[k - q * up * n] < 60) sky++;
        const l = (p[k * 4] + p[k * 4 + 1] * 2 + p[k * 4 + 2]) / 4,
          w = Math.min(0.94, sky * 0.34 + Math.max(0, (l - 62) / 70));
        p[k * 4] += (236 - p[k * 4]) * w;
        p[k * 4 + 1] += (242 - p[k * 4 + 1]) * w;
        p[k * 4 + 2] += (252 - p[k * 4 + 2]) * w;
      }
    x.putImageData(im, 0, 0);
    return c;
  }
  return { HOLES, MOOD, build, snowy };
};
