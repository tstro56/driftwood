// Driftwood: Harvest, the farmland nine. It starts at a misty dawn and ends on Halloween night.
// Same units and hole format as world.js. Extras: corn [x, d, half width, half depth, maze], patch [x, d, half width, half depth, pumpkins],
// barns [x, d, half width, half depth, eaves, ridge, turn, colour], silos [x, d, radius, height], bridge [x, d, half width, half length, clearance, ridge],
// mill [x, d], haunt [x, d], bales, graves and jacks (lanterns) [x, d], fences [[x, d], [x, d]]
'use strict';
const HARVEST = ({ sm, mix, noi, fbm, hsh }) => {
  const low = c => Math.min(c.f, c.g),
    PN = [
      [-5, -2],
      [5, 3],
      [0, 4.5],
      [5, -3],
      [-4, 3],
      [1, -4],
    ],
    FALL = [
      [1, 0.2],
      [2, 0.62],
      [5, 0.94],
      [7, 1],
    ],
    BARE = [
      [3, 0.55],
      [7, 0.8],
      [5, 1],
    ];
  const teeUp = (o, x, d, h, x0, a = 16, b = 40) =>
    mix(o.teeY(d) + 0.35 * noi(x * 0.08, d * 0.08), h, sm(a, b, Math.abs(x - x0)));
  // long soft swells, like land that has been ploughed for a hundred years
  const roll = (x, d, c, amp = 1) =>
    2.6 +
    amp * (2.1 * noi(x * 0.011 + 2, d * 0.011) + 0.7 * noi(x * 0.027, d * 0.027)) * sm(-8, 26, low(c)) +
    0.3 * noi(x * 0.05, d * 0.05);
  const hills = (x, d, m, a, b, h) => sm(a, b, m) * h * (0.6 + 0.6 * noi(x * 0.008 + 9, d * 0.008));
  const base = {
    farm: 1,
    windy: 2.5,
    WL: -0.9,
    SH: [],
    RV: [],
    PINS: PN,
    tall: 1,
    mix: FALL,
    clear: () => false,
    thin: () => 1,
    small: () => 1,
    wet: 'Creek',
  };
  const HOLES = [
    // apple rows down both sides, and a fairway not much wider than the gap between them
    {
      ...base,
      name: 'Orchard',
      PO: [[76, 304, 15, 13]],
      wet: 'Pond',
      reeds: 260,
      par: 4,
      FW: [
        [0, 124, 12.5],
        [6, 186, 13],
        [24, 244, 13],
        [38, 286, 10],
      ],
      GREEN: [52, 326, 12, 10],
      BK: [
        [36, 318, 4.5],
        [66, 332, 4.5],
        [-10, 214, 5.5],
        [30, 206, 4.5],
      ],
      TEES: { black: [0, -14], blue: [2, 6], white: [4, 26] },
      B: { x0: -190, x1: 210, z0: -460, z1: 80 },
      gy: 4,
      chute: [
        [
          [2, -70, 20],
          [2, 100, 24],
        ],
      ],
      teeY: d => 3 + 5 * (1 - sm(16, 92, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c) + hills(x, d, m, 40, 140, 17);
        if (d < 96) h = mix(teeUp(this, x, d, h, 2), h, sm(72, 96, d));
        return h;
      },
      trees: 1150,
      rows: [
        [-62, 110, -20, 300],
        [34, 90, 82, 236],
        [62, 236, 120, 300],
      ],
      open: [
        [
          [2, -80, 18],
          [4, 118, 20],
        ],
      ],
      bales: [
        [-20, 150],
        [26, 168],
        [54, 262],
        [14, 268],
      ],
      fences: [
        [
          [-17, 96],
          [-24, 170],
          [-12, 262],
        ],
      ],
      barns: [[-96, 214, 9, 14, 7, 5, 0.5, 0xa5342a]],
      silos: [[-78, 232, 4, 17]],
    },
    // a short iron across the mill pond, with the wheel turning beside the green
    {
      ...base,
      name: 'Mill Pond',
      par: 3,
      FW: [
        [4, 140, 6],
        [6, 150, 6],
      ],
      PO: [
        [2, 92, 46, 30],
        [-34, 128, 24, 20],
      ],
      GREEN: [8, 151, 12.5, 9],
      BK: [
        [24, 146, 4],
        [10, 165, 4.5],
        [-8, 158, 3.6],
      ],
      wet: 'Mill pond',
      TEES: { black: [0, -10], blue: [2, 6], white: [4, 20] },
      B: { x0: -170, x1: 180, z0: -340, z1: 80 },
      gy: 2.4,
      chute: [
        [
          [2, -70, 22],
          [3, 40, 26],
        ],
      ],
      teeY: d => 2 + 5 * (1 - sm(14, 46, d)),
      land(x, d, c, m) {
        let h =
          1.6 +
          1.2 * noi(x * 0.014, d * 0.014) * sm(-6, 20, low(c)) +
          0.3 * noi(x * 0.05, d * 0.05) +
          hills(x, d, m, 26, 120, 24);
        if (d < 50) h = mix(teeUp(this, x, d, h, 3, 16, 42), h, sm(26, 50, d));
        return h;
      },
      trees: 1100,
      reeds: 900,
      open: [
        [
          [2, -80, 18],
          [6, 40, 28],
        ],
        [
          [3, 30, 26],
          [8, 160, 24],
        ],
      ],
      mill: [-20, 158],
      bales: [[34, 132]],
      fences: [
        [
          [28, 160],
          [48, 128],
          [64, 90],
        ],
      ],
    },
    // the tee looks straight down a covered bridge. Go through it low, or take a wedge and go over
    {
      ...base,
      name: 'Covered Bridge',
      par: 4,
      FW: [
        [0, 118, 12],
        [2, 172, 13],
        [-4, 226, 13],
        [-38, 272, 11],
      ],
      RV: [
        [
          [-220, 60, 8],
          [-80, 40, 7],
          [0, 32, 7],
          [80, 34, 7],
          [230, 20, 8],
        ],
        [
          [-220, 300, 6],
          [-120, 290, 6],
          [-60, 296, 5.5],
          [20, 284, 6],
          [220, 300, 7],
        ],
      ],
      GREEN: [-76, 322, 11.5, 10],
      BK: [
        [-60, 314, 4],
        [-92, 318, 4.5],
        [-74, 338, 4],
        [18, 196, 5.5],
      ],
      TEES: { black: [-1, -5], blue: [0, 2], white: [1, 8] },
      B: { x0: -230, x1: 160, z0: -450, z1: 80 },
      gy: 3.6,
      chute: [
        [
          [0, -60, 20],
          [0, 110, 22],
        ],
      ],
      teeY: () => 2.9,
      land(x, d, c, m) {
        let h = roll(x, d, c, 0.9) + hills(x, d, m, 36, 130, 18);
        if (d < 70) h = mix(teeUp(this, x, d, h, 0, 14, 36), h, sm(46, 70, d));
        return h;
      },
      trees: 1500,
      open: [
        [
          [0, -70, 18],
          [0, 118, 20],
        ],
      ],
      bridge: [0, 32, 6.4, 7, 11.5, 4.2],
      walks: [
        Object.assign(
          [
            [0, 20],
            [0, 44],
          ],
          { w: 6.2, y: 2.9 },
        ),
      ],
      corn: [[42, 160, 28, 46]],
      bales: [
        [-34, 176],
        [14, 214],
      ],
      fences: [
        [
          [20, 104],
          [22, 200],
        ],
      ],
    },
    // two silos stand where you want to drive. Between them is the short way
    {
      ...base,
      name: 'Silos',
      RV: [
        [
          [-220, 318, 5],
          [-60, 306, 4.5],
          [30, 297, 4.5],
          [110, 290, 5],
          [220, 276, 6],
        ],
      ],
      par: 4,
      FW: [
        [-10, 128, 12],
        [-30, 182, 13],
        [-22, 240, 12],
        [6, 284, 10.5],
      ],
      GREEN: [32, 322, 12, 9.5],
      BK: [
        [16, 318, 4.5],
        [44, 312, 4],
        [36, 336, 4],
        [-44, 224, 5],
      ],
      TEES: { black: [0, -12], blue: [2, 8], white: [4, 28] },
      B: { x0: -200, x1: 190, z0: -460, z1: 80 },
      gy: 4.4,
      chute: [
        [
          [2, -70, 20],
          [0, 104, 24],
        ],
      ],
      teeY: d => 3 + 6 * (1 - sm(18, 96, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c) + hills(x, d, m, 44, 150, 15);
        if (d < 100) h = mix(teeUp(this, x, d, h, 2), h, sm(76, 100, d));
        return h;
      },
      trees: 950,
      open: [
        [
          [2, -80, 18],
          [6, 200, 26],
        ],
        [
          [6, 190, 22],
          [32, 322, 20],
        ],
      ],
      silos: [
        [6, 176, 5, 25],
        [27, 184, 5, 25],
        [38, 172, 4, 18],
      ],
      barns: [
        [52, 196, 10, 16, 8, 6, 0.25, 0xa5342a],
        [78, 160, 7, 9, 5, 4, -0.4, 0xe6dcc4],
      ],
      corn: [[-68, 200, 27, 56]],
      bales: [
        [14, 146],
        [20, 214],
        [-2, 226],
      ],
      fences: [
        [
          [-50, 130],
          [-50, 268],
        ],
      ],
    },
    // a long par five cut through a corn maze. Miss the fairway and you are in it
    {
      ...base,
      name: 'Corn Maze',
      RV: [
        [
          [-220, 470, 6],
          [-90, 458, 5],
          [0, 457, 4.5],
          [90, 462, 5],
          [220, 448, 6],
        ],
      ],
      par: 5,
      FW: [
        [0, 130, 12],
        [10, 200, 13],
        [-4, 268, 12.5],
        [-34, 334, 12.5],
        [-40, 398, 12],
        [-22, 446, 10],
      ],
      GREEN: [-2, 484, 12.5, 10],
      BK: [
        [-18, 480, 4.5],
        [14, 476, 4],
        [2, 499, 4],
        [24, 226, 5],
        [-54, 356, 5],
      ],
      TEES: { black: [0, -24], blue: [2, 0], white: [4, 26] },
      B: { x0: -200, x1: 190, z0: -620, z1: 100 },
      gy: 4.2,
      chute: [
        [
          [1, -90, 20],
          [0, 108, 22],
        ],
      ],
      teeY: d => 3 + 7 * (1 - sm(18, 94, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c, 0.8) + hills(x, d, m, 70, 170, 16);
        if (d < 98) h = mix(teeUp(this, x, d, h, 1), h, sm(74, 98, d));
        return h;
      },
      trees: 700,
      open: [
        [
          [1, -100, 18],
          [0, 130, 24],
        ],
      ],
      corn: [
        [50, 196, 31, 60, 1],
        [-42, 222, 31, 64, 1],
        [26, 344, 50, 58, 1],
        [-82, 404, 32, 66, 1],
      ],
      bales: [
        [-26, 300],
        [-14, 372],
      ],
      silos: [[70, 296, 4.5, 20]],
      barns: [[88, 280, 9, 13, 7, 5, 0.3, 0xa5342a]],
    },
    // sunset over the pumpkins. The green is a small one and the patch is all round it
    {
      ...base,
      name: 'Pumpkin Patch',
      par: 3,
      FW: [
        [-6, 146, 6],
        [-6, 156, 6],
      ],
      GREEN: [-6, 168, 11.5, 9],
      BK: [
        [-22, 164, 4],
        [9, 172, 4],
        [-8, 183, 3.8],
      ],
      TEES: { black: [0, -10], blue: [2, 6], white: [4, 22] },
      B: { x0: -170, x1: 170, z0: -360, z1: 80 },
      gy: 5.4,
      chute: [
        [
          [2, -70, 20],
          [2, 70, 26],
        ],
      ],
      teeY: d => 3 + 7 * (1 - sm(16, 74, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c, 0.7) + 2.6 * sm(110, 160, d) + hills(x, d, m, 60, 140, 18);
        if (d < 78) h = mix(teeUp(this, x, d, h, 2), h, sm(54, 78, d));
        return h;
      },
      trees: 700,
      mix: [
        [3, 0.2],
        [2, 0.55],
        [5, 0.85],
        [7, 1],
      ],
      open: [
        [
          [2, -80, 18],
          [0, 90, 30],
        ],
        [
          [-4, 80, 44],
          [-6, 190, 44],
        ],
      ],
      patch: [
        [0, 118, 42, 22, 60],
        [-40, 166, 12, 26, 18],
        [30, 172, 14, 26, 20],
      ],
      crows: [
        [-16, 116],
        [22, 128],
      ],
      jacks: [
        [-21, 150],
        [10, 151],
      ],
      barns: [[66, 150, 8, 12, 6.5, 5, -0.5, 0x7d2a22]],
      fences: [
        [
          [-52, 92],
          [-52, 194],
        ],
        [
          [48, 92],
          [48, 194],
        ],
      ],
    },
    // the farmyard sits in the elbow of the hole. Carry the big barn and you are nearly home
    {
      ...base,
      name: 'Barnyard',
      par: 4,
      FW: [
        [-4, 126, 12],
        [-14, 184, 13],
        [-4, 236, 12.5],
        [34, 268, 11],
        [64, 284, 9.5],
      ],
      GREEN: [98, 302, 11.5, 10],
      BK: [
        [84, 292, 4],
        [86, 312, 4],
        [114, 300, 4.5],
        [-30, 214, 5],
        [14, 262, 4.5],
      ],
      TEES: { black: [0, -12], blue: [2, 8], white: [4, 28] },
      B: { x0: -170, x1: 240, z0: -430, z1: 80 },
      gy: 4.2,
      chute: [
        [
          [2, -70, 20],
          [0, 104, 24],
        ],
      ],
      teeY: d => 3 + 7 * (1 - sm(18, 98, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c, 0.8) + hills(x, d, m, 50, 150, 15);
        if (d < 100) h = mix(teeUp(this, x, d, h, 2), h, sm(76, 100, d));
        return h;
      },
      trees: 900,
      mix: [
        [3, 0.34],
        [2, 0.6],
        [5, 0.85],
        [7, 1],
      ],
      open: [
        [
          [2, -80, 18],
          [44, 200, 34],
        ],
        [
          [44, 190, 34],
          [98, 300, 26],
        ],
      ],
      barns: [
        [46, 206, 12, 19, 9, 7, -0.42, 0x8e2b22],
        [76, 220, 7, 10, 5.5, 4.5, 0.5, 0xb9ad94],
        [22, 176, 6, 8, 5, 4, 0.2, 0x6e4a32],
      ],
      silos: [
        [66, 190, 4.6, 22],
        [30, 226, 4, 17],
      ],
      jacks: [
        [32, 190],
        [18, 186],
        [58, 226],
        [86, 280],
      ],
      bales: [
        [12, 206],
        [54, 246],
        [70, 250],
      ],
      fences: [
        [
          [14, 160],
          [12, 214],
          [34, 244],
        ],
      ],
      corn: [[-52, 200, 28, 56]],
    },
    // fog, bare trees and old stones. Something is watching the second shot
    {
      ...base,
      name: 'The Hollow',
      par: 4,
      FW: [
        [0, 124, 12],
        [-16, 178, 12.5],
        [-44, 230, 12],
        [-56, 278, 10.5],
      ],
      RV: [
        [
          [-230, 196, 6],
          [-130, 208, 6],
          [-60, 200, 5.5],
          [0, 212, 5.5],
          [90, 204, 6],
          [230, 220, 7],
        ],
      ],
      GREEN: [-44, 326, 11.5, 9.5],
      BK: [
        [-60, 320, 4],
        [-28, 322, 4],
        [-44, 340, 4],
        [16, 168, 5],
      ],
      wet: 'Black creek',
      TEES: { black: [0, -10], blue: [2, 8], white: [4, 26] },
      B: { x0: -230, x1: 170, z0: -450, z1: 80 },
      gy: 3,
      chute: [
        [
          [2, -70, 18],
          [0, 104, 20],
        ],
      ],
      teeY: d => 3 + 5 * (1 - sm(16, 90, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c, 0.9) + hills(x, d, m, 26, 120, 24);
        if (d < 94) h = mix(teeUp(this, x, d, h, 2), h, sm(70, 94, d));
        return h;
      },
      trees: 1500,
      mix: BARE,
      open: [
        [
          [2, -80, 17],
          [0, 120, 19],
        ],
        [
          [-56, 270, 15],
          [-44, 330, 24],
        ],
        [
          [-14, 290, 20],
          [-10, 330, 22],
        ],
      ],
      walks: [
        Object.assign(
          [
            [-34, 190],
            [-40, 216],
          ],
          { w: 1.6 },
        ),
      ],
      graves: [
        [-16, 298],
        [-9, 300],
        [-2, 297],
        [-18, 307],
        [-10, 309],
        [-3, 307],
        [4, 304],
        [-14, 317],
        [-6, 318],
        [2, 315],
        [24, 176],
        [30, 180],
        [27, 188],
      ],
      jacks: [
        [-15, 140],
        [15, 142],
        [-31, 188],
        [-36, 218],
        [-60, 334],
        [-28, 334],
      ],
      crows: [[22, 152]],
      fences: [
        [
          [-22, 292],
          [-22, 322],
          [8, 322],
          [8, 292],
        ],
      ],
    },
    // Halloween. Lanterns down the lane, a moon the size of a barn, and a house nobody has lived in for years
    {
      ...base,
      name: 'Halloween',
      RV: [
        [
          [-230, 448, 6],
          [-110, 460, 5],
          [-30, 457, 4.5],
          [60, 452, 5],
          [230, 462, 6],
        ],
      ],
      walks: [
        Object.assign(
          [
            [-20, 446],
            [-22, 468],
          ],
          { w: 1.6 },
        ),
      ],
      par: 5,
      FW: [
        [0, 132, 12],
        [14, 198, 12.5],
        [38, 262, 12.5],
        [40, 332, 12],
        [14, 394, 12],
        [-12, 442, 10.5],
      ],
      PO: [
        [-14, 300, 26, 34],
        [66, 384, 20, 28],
      ],
      GREEN: [-30, 482, 12.5, 10],
      BK: [
        [-46, 476, 4.5],
        [-14, 478, 4],
        [-34, 497, 4],
        [28, 228, 5],
        [56, 300, 5],
        [-2, 412, 4.5],
      ],
      wet: 'Black pond',
      TEES: { black: [0, -26], blue: [2, 0], white: [4, 26] },
      B: { x0: -200, x1: 200, z0: -640, z1: 100 },
      gy: 4.6,
      haunt: [-32, 528],
      chute: [
        [
          [1, -90, 18],
          [0, 110, 21],
        ],
      ],
      teeY: d => 3 + 6 * (1 - sm(18, 94, d)),
      land(x, d, c, m) {
        let h = roll(x, d, c, 0.9) + hills(x, d, m, 36, 140, 20);
        if (d < 98) h = mix(teeUp(this, x, d, h, 1), h, sm(74, 98, d));
        const q = Math.max(Math.abs(x + 32) - 16, Math.abs(d - 530) - 12);
        return mix(8.6, h, sm(0, 26, q));
      },
      trees: 1300,
      mix: BARE,
      reeds: 700,
      open: [
        [
          [1, -100, 17],
          [0, 130, 20],
        ],
        [
          [-30, 470, 20],
          [-32, 560, 34],
        ],
      ],
      corn: [[-32, 214, 34, 44, 1]],
      patch: [
        [66, 214, 16, 24, 22],
        [-60, 440, 14, 26, 16],
      ],
      jacks: [
        [-14, 118],
        [15, 122],
        [-3, 172],
        [30, 176],
        [22, 246],
        [55, 250],
        [24, 330],
        [56, 332],
        [0, 384],
        [30, 402],
        [-26, 436],
        [2, 446],
        [-46, 490],
        [-12, 492],
        [-24, 512],
        [-40, 512],
      ],
      graves: [
        [-62, 500],
        [-68, 506],
        [-60, 510],
        [-70, 516],
        [-63, 519],
        [6, 506],
        [12, 512],
        [5, 517],
      ],
      crows: [
        [-28, 250],
        [18, 440],
      ],
      fences: [
        [
          [-56, 494],
          [-46, 504],
        ],
        [
          [-18, 504],
          [2, 496],
        ],
      ],
    },
  ];
  // twelve paints: two of ground, dry grass, rough, two of fairway, green, sand, two of stone, deep and light water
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
  const MOOD = [
    M(
      'Misty dawn',
      13,
      -78,
      '#8583b4',
      '#ffe2ba',
      '#7fa9cf',
      '#ffd6ae',
      '#ecd2c0',
      0.0021,
      0.42,
      0.5,
      '#ffd9a0',
      [9, 0.5],
      [0.3, 0.1, 0.62, 0],
      '#6d5a34 #8d7440 #b8863c #7f8a42 #6f9146 #90ae58 #a9c46c #f0d9ae #b39c84 #6a5a6c #3a6b80 #8fb9bd',
    ),
    M(
      'Crisp morning',
      26,
      -118,
      '#6c7cb0',
      '#fff0cf',
      '#4f93cc',
      '#d9e6e8',
      '#cbd8dc',
      0.0009,
      0.4,
      0.62,
      '#ffb04a',
      [0, 0],
      [0.4, 0.1, 0.6, 0],
      '#75592f #9a7638 #c98a34 #7e8c3e #689044 #8aad54 #a5c468 #f3deb4 #b0a08c #665d70 #23687e #6fb4bc',
    ),
    M(
      'Harvest noon',
      40,
      118,
      '#6a78ac',
      '#fff3d2',
      '#3f8bca',
      '#dbe8e4',
      '#d2dcd2',
      0.0008,
      0.46,
      0.64,
      '#f09a30',
      [0, 0],
      [-0.4, 0.1, 0.6, 0],
      '#7c5c2c #a57c34 #d0902e #858c38 #6c8f3c #8eac4c #a9c362 #f5dfb2 #b4a088 #6a5c68 #246a7e #72b2b6',
    ),
    M(
      'Golden hour',
      17,
      -104,
      '#7d70a4',
      '#ffd793',
      '#5a8fc0',
      '#ffcf8e',
      '#efc596',
      0.001,
      0.44,
      0.74,
      '#ffc55e',
      [0, 0],
      [0.5, 0.1, 0.6, 0],
      '#80562a #ae7a30 #da942c #8f8a34 #768c36 #98a848 #b2bf5e #f8dba6 #bd9c7c #6f5464 #2c6476 #84aaa6',
    ),
    M(
      'Late light',
      13,
      66,
      '#84699c',
      '#ffc787',
      '#5b7fb4',
      '#ffb878',
      '#eeae88',
      0.0012,
      0.5,
      0.8,
      '#ffb14c',
      [0, 0],
      [-0.5, 0.1, 0.6, 0],
      '#7a4e28 #a9702e #d4862a #8a7e32 #738434 #949f46 #aeb65c #f6d29c #b88f74 #6a4c60 #325c70 #8a9c9c',
    ),
    M(
      'Pumpkin sunset',
      8,
      -16,
      '#9a78b4',
      '#ffa765',
      '#4d5f9c',
      '#ff8d4e',
      '#e08762',
      0.0015,
      0.56,
      0.7,
      '#ff9a3c',
      [0, 0],
      [0.55, 0.1, 0.6, 0],
      '#6e4a2e #94622f #c67a30 #8a8a38 #7fa044 #a4c058 #bcd474 #f6cfa0 #9f7466 #54405a #3c4a66 #a07a78',
    ),
    M(
      'Nightfall',
      9,
      98,
      '#8078b8',
      '#ffb488',
      '#2b356c',
      '#c8687a',
      '#7d5a78',
      0.0017,
      0.5,
      0.55,
      '#ffa24c',
      [0, 0],
      [-0.5, 0.1, 0.6, 1],
      '#5a4440 #7a5a44 #a4683c #6e7a48 #66905a #86aa6a #a2c282 #e0bca4 #80687a #3f3656 #283058 #7a6a92',
      { disc: [0.9999, 1] },
    ),
    M(
      'The fog comes in',
      24,
      -52,
      '#6a78a8',
      '#b8c8d4',
      '#1a2446',
      '#566a80',
      '#566676',
      0.0042,
      0.62,
      0.42,
      '#c9d6c4',
      [7, 0.6],
      [0.4, 0.1, 0.5, 1],
      '#33353a #474842 #5e5444 #55664e #4f7c68 #6a9a80 #88b496 #c4c0b8 #6c6a78 #343648 #1c2a40 #5c7484',
    ),
    M(
      'Halloween',
      10,
      -4,
      '#6a68b0',
      '#ffcf96',
      '#150f34',
      '#5b3a72',
      '#3f3058',
      0.0013,
      0.46,
      0.55,
      '#ff9a3c',
      [0, 0],
      [0.8, 0.1, 0.5, 1],
      '#4a3a44 #664a46 #8a5836 #5c6648 #588252 #769c66 #92b87c #dab49c #6c5a72 #2f2748 #1b1c40 #6d5a90',
      { disc: [0.9855, 0.9868] },
    ),
  ];
  // rows of apple trees are planted, not scattered
  const rowsOf = def => {
    const L = [];
    for (const [x0, d0, x1, d1] of def.rows || [])
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 11)
        for (let d = d0; d <= d1; d += 10) L.push([x + hsh(x, d) * 1.6, d + hsh(d, x) * 1.6]);
    return L;
  };
  // is this spot standing corn? A maze has lanes cut through it
  function cornAt(def, x, d) {
    for (const [cx, cd, rx, ry, maze] of def.corn || []) {
      const u = x - cx + rx,
        v = d - cd + ry;
      if (u < 0 || v < 0 || u > rx * 2 || v > ry * 2) continue;
      if (!maze) return true;
      const i = Math.floor(u / 8),
        j = Math.floor(v / 8);
      if ((u % 8 < 2.6 && hsh(i, j + cx) > 0.3) || (v % 8 < 2.6 && hsh(i + 7, j + cd) > 0.42)) continue;
      return true;
    }
    return false;
  }
  const patchAt = (def, x, d) => (def.patch || []).some(q => Math.abs(x - q[0]) < q[2] && Math.abs(d - q[1]) < q[3]);

  // ---- things you can hit: buildings with pitched roofs, round silos, and a bridge you can go through
  // each solid: k kind, x, z, c and s of its turn, a and b half sizes, y0 ground, e eaves, r ridge above them, in clearance inside, w wall thickness
  function hitSolid(L, x, y, z) {
    for (const o of L) {
      const dx = x - o.x,
        dz = z - o.z;
      if (o.k == 'silo' || o.k == 'pole') {
        const q = Math.hypot(dx, dz),
          h = y - o.y0;
        if (q > o.a || h > o.e + o.a * 0.7) continue;
        if (h > o.e) {
          const m = Math.hypot(q, (h - o.e) * 1.4) || 1;
          if (m > o.a) continue;
          return { o, n: [dx / m, ((h - o.e) * 1.4) / m, dz / m], d: o.a - m };
        }
        return { o, n: [dx / (q || 1), 0, dz / (q || 1)], d: o.a - q };
      }
      const u = dx * o.c - dz * o.s,
        v = dx * o.s + dz * o.c,
        h = y - o.y0,
        A = o.a - Math.abs(u),
        V = o.b - Math.abs(v),
        top = o.e + o.r * (1 - Math.abs(u) / o.a);
      if (A < 0 || V < 0 || h > top || h < -2) continue;
      const out = (nu, ny, nv, d) => ({ o, n: [nu * o.c + nv * o.s, ny, -nu * o.s + nv * o.c], d });
      if (o.in) {
        // hollow: inside the tunnel you only meet its walls and its ceiling
        if (Math.abs(u) < o.a - o.w && h < o.in) continue;
        if (A < o.w && h < o.in + 0.4)
          return V < A && V < 0.5
            ? out(0, 0, Math.sign(v), V)
            : A < o.w / 2
              ? out(Math.sign(u), 0, 0, A)
              : out(-Math.sign(u), 0, 0, o.w - A);
        if (V < 0.7) return out(0, 0, Math.sign(v), V);
        if (h < o.in + 1.2) return out(0, -1, 0, h - o.in);
      }
      const g = Math.atan2(o.r, o.a),
        T = (top - h) * Math.cos(g);
      if (T < A && T < V) return out(Math.sign(u) * Math.sin(g), Math.cos(g), 0, T);
      return V < A ? out(0, 0, Math.sign(v), V) : out(Math.sign(u), 0, 0, A);
    }
    return null;
  }

  // ---- build the farm
  function build({ def, G, H, WL, box, lit, glowM, rnd, solids, rockP }) {
    const lp = [],
      RED = 0xa5342a,
      WHITE = 0xe9e2d0,
      GREY = 0x6f6a66,
      WOOD = 0x7a5a3e,
      DARK = 0x3c2a24,
      GLOW = 0xffb347;
    const add = (geo, col, x, y, z, rx = 0, ry = 0, rz = 0, glow) => {
      const m = new THREE.Mesh(
        geo,
        glow ? new THREE.MeshBasicMaterial({ color: col, opacity: 0 }) : lit({ color: col, shininess: 0, opacity: 0 }),
      );
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      G.add(m);
      return m;
    };
    const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
    const prism = (w, h, d) => {
      const s = new THREE.Shape();
      s.moveTo(-w, 0);
      s.lineTo(0, h);
      s.lineTo(w, 0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: d * 2, bevelEnabled: false });
      g.translate(0, 0, -d);
      return g;
    };
    // place parts in a building's own axes
    const at = (x, z, rot) => (u, v) => [x + u * Math.cos(rot) + v * Math.sin(rot), z - u * Math.sin(rot) + v * Math.cos(rot)];
    for (const [x, d, a, b, e, r, rot, col] of def.barns || []) {
      const z = -d,
        y0 = Math.min(H(x, z), H(x + a, z), H(x - a, z), H(x, z + b), H(x, z - b)) - 0.6,
        P = at(x, z, rot),
        put = (w, h, dd, u, y, v, c, o) => {
          const [X, Z] = P(u, v);
          return box(w, h, dd, X, y0 + y, Z, c, rot, o);
        };
      put(a * 2, e, b * 2, 0, e / 2, 0, col);
      add(prism(a, r, b), col, x, y0 + e, z, 0, rot, 0);
      // two roof slopes laid on top, a little proud
      const L = Math.hypot(a, r) + 0.7,
        g = Math.atan2(r, a);
      for (const s of [-1, 1]) {
        const [X, Z] = P((s * (a + 0.35)) / 2, 0),
          m = box(L, 0.35, b * 2 + 1.4, X, y0 + e + r / 2 + 0.12, Z, GREY, rot);
        m.rotation.set(0, rot, 0);
        m.rotateZ(-s * g);
      }
      for (const s of [-1, 1]) {
        // big doors with white crosses, a hayloft door above
        const v = s * (b + 0.08),
          w = a * 0.86,
          h = e * 0.8;
        put(w, h, 0.12, 0, h / 2, v, DARK);
        for (const q of [-1, 0, 1]) put(0.28, h, 0.2, (q * w) / 2, h / 2, v, WHITE);
        put(w, 0.28, 0.2, 0, h, v, WHITE);
        const dg = Math.hypot(w / 2, h);
        for (const q of [-1, 1])
          for (const t of [-1, 1]) {
            const [X, Z] = P((q * w) / 4, v),
              m = box(0.22, dg, 0.18, X, y0 + h / 2, Z, WHITE, rot);
            m.rotateZ(t * Math.atan2(w / 2, h));
          }
        put(a * 0.32, r * 0.42, 0.14, 0, e + r * 0.24, v, DARK);
        if (def.night) put(a * 0.24, r * 0.3, 0.2, 0, e + r * 0.24, v, GLOW, { glow: 1 });
      }
      for (const s of [-1, 1])
        for (let i = -1; i < 2; i++)
          put(
            0.16,
            e * 0.24,
            b * 0.2,
            s * (a + 0.05),
            e * 0.58,
            i * b * 0.56,
            def.night ? GLOW : WHITE,
            def.night ? { glow: 1 } : {},
          );
      solids.push({ k: 'barn', x, z, c: Math.cos(rot), s: Math.sin(rot), a: a + 0.3, b: b + 0.3, y0, e, r });
    }
    for (const [x, d, r, h] of def.silos || []) {
      const y0 = H(x, -d) - 0.5;
      add(cyl(r, r, h, 22), 0xc9c4b6, x, y0 + h / 2, -d);
      for (let i = 1; i < 7; i++) add(cyl(r + 0.07, r + 0.07, 0.24, 22), 0x9b968c, x, y0 + (h * i) / 7, -d);
      for (let i = 0; i < 4; i++) {
        const q = i / 4,
          p = (i + 1) / 4;
        add(
          cyl(r * Math.sqrt(1 - p * p) + 0.01, r * Math.sqrt(1 - q * q), (r * 0.7) / 4, 22),
          RED,
          x,
          y0 + h + ((i + 0.5) * r * 0.7) / 4,
          -d,
        );
      }
      solids.push({ k: 'silo', x, z: -d, a: r, y0, e: h });
    }
    if (def.bridge) {
      const [x, d, a, b, clr, r] = def.bridge,
        z = -d,
        y0 = 2.9,
        w = 0.7;
      for (const s of [-1, 1]) {
        box(w, clr, b * 2, x + s * (a - w / 2), y0 + clr / 2, z, RED);
        for (let i = -3; i < 4; i++) box(w + 0.16, clr, 0.24, x + s * (a - w / 2), y0 + clr / 2, z + (i * b) / 3.2, 0x7f2720);
        for (let i = -2; i < 3; i++)
          box(w + 0.2, clr * 0.22, b * 0.22, x + s * (a - w / 2), y0 + clr * 0.64, z + i * b * 0.36, 0xffe2ae, 0, { glow: 1 });
        // white arched mouths at both ends
        box(a * 2 + 0.5, 1.5, 0.3, x, y0 + clr + 0.55, z + s * (b + 0.1), WHITE);
        for (const q of [-1, 1]) box(0.95, clr + 0.6, 0.3, x + q * (a - 0.45), y0 + clr / 2, z + s * (b + 0.1), WHITE);
        for (const q of [-1, 1]) {
          const m = box(3.4, 0.7, 0.3, x + q * (a - 1.7), y0 + clr - 0.9, z + s * (b + 0.12), WHITE);
          m.rotateZ(-q * 0.72);
        }
        add(prism(a, r, 0.12), RED, x, y0 + clr + 1.2, z + s * b);
        const L = Math.hypot(a, r) + 0.8,
          m = box(L, 0.36, b * 2 + 2, x + (s * a) / 2, y0 + clr + 1.3 + r / 2, z, 0x54504e);
        m.rotateZ(-s * Math.atan2(r, a));
      }
      box(a * 2, 0.3, b * 2, x, y0 + clr + 1, z, DARK);
      for (let i = -2; i < 3; i++) box(a * 2 - w * 2, 0.5, 0.4, x, y0 + clr - 0.1, z + i * b * 0.4, WOOD);
      solids.push({ k: 'bridge', x, z, c: 1, s: 0, a, b, y0, e: clr + 1.2, r, in: clr, w });
    }
    if (def.mill) {
      const [x, d] = def.mill,
        z = -d,
        y0 = H(x, z) - 0.4,
        a = 6,
        b = 7;
      box(a * 2, 3, b * 2, x, y0 + 1.5, z, 0x8a857c);
      box(a * 2 - 0.4, 6, b * 2 - 0.4, x, y0 + 6, z, 0xb08a5c);
      for (let i = 0; i < 5; i++) box(a * 2 - 0.3, 0.12, b * 2 - 0.3, x, y0 + 3.8 + i * 1.1, z, 0x86663f);
      add(prism(a + 0.5, 4.4, b + 0.5), GREY, x, y0 + 9, z);
      for (const e of [-3, 0, 3]) box(0.14, 1.7, 1.2, x + a - 0.1, y0 + 6.4, z + e, 0xffe2ae, 0, { glow: 1 });
      for (const e of [-2.6, 2.6]) box(1.3, 1.7, 0.14, x + e, y0 + 6.4, z + b - 0.1, 0xffe2ae, 0, { glow: 1 });
      // the wheel, on the pond side
      const wx = x + a + 1.1;
      for (let i = 0; i < 16; i++) {
        const q = (i / 16) * 6.283,
          m = box(1.5, 0.24, 1.3, wx, y0 + 3 + Math.sin(q) * 3.6, z + 2 + Math.cos(q) * 3.6, WOOD);
        m.rotation.x = -q;
        const s = box(0.2, 3.6, 0.2, wx, y0 + 3 + Math.sin(q) * 1.8, z + 2 + Math.cos(q) * 1.8, DARK);
        s.rotation.x = Math.PI / 2 - q;
      }
      add(cyl(0.4, 0.4, 2.4), DARK, wx, y0 + 3, z + 2, 0, 0, Math.PI / 2);
      solids.push({ k: 'barn', x, z, c: 1, s: 0, a: a + 0.3, b: b + 0.3, y0, e: 9, r: 4.4 });
    }
    if (def.haunt) {
      const [x, d] = def.haunt,
        z = -d,
        y0 = 8.4,
        W_ = 0x4a4058,
        TR = 0x2a2236,
        RF = 0x241d30;
      box(17, 9, 12, x, y0 + 4.5, z, W_);
      for (let i = 0; i < 8; i++) box(17.1, 0.1, 12.1, x, y0 + 0.9 + i * 1.05, z, TR);
      add(prism(9.4, 6.5, 7), RF, x, y0 + 9, z);
      // a crooked tower, and a second gable leaning the other way
      const T = box(6, 17, 6, x + 7.5, y0 + 8.5, z + 3.4, W_);
      T.rotation.z = -0.035;
      add(cyl(0, 5.2, 8.6, 4), RF, x + 7.9, y0 + 21, z + 3.4, 0, Math.PI / 4, -0.06);
      box(6.4, 6, 5, x - 5.2, y0 + 8.4, z + 4.6, W_);
      add(prism(4, 5, 2.8), RF, x - 5.2, y0 + 11.4, z + 4.6, 0, 0, 0.03);
      const win = (u, y, v, w = 1.3, h = 2) => {
        box(w + 0.5, h + 0.5, 0.16, x + u, y0 + y, z + v, TR);
        box(w, h, 0.24, x + u, y0 + y, z + v, GLOW, 0, { glow: 1 });
        box(0.12, h, 0.3, x + u, y0 + y, z + v, TR);
        lp.push(x + u, y0 + y, z + v + 0.6);
      };
      win(7.4, 14, 6.5, 1.5, 2.4);
      win(7.4, 7, 6.5);
      win(-5.2, 9, 7.2);
      win(-6.4, 4, 6.2);
      win(-2.4, 4, 6.2);
      box(2.2, 3.8, 0.2, x + 1.6, y0 + 1.9, z + 6.1, TR);
      box(9, 0.3, 3, x - 0.6, y0 + 0.4, z + 7.4, TR);
      for (const e of [-4.6, -1.6, 1.4, 3.6]) box(0.22, 3.6, 0.22, x - 0.6 + e, y0 + 2.1, z + 8.6, TR);
      box(9.6, 0.3, 3.6, x - 0.6, y0 + 4, z + 7.4, RF);
      add(cyl(0.5, 0.6, 5, 6), TR, x - 7, y0 + 14.5, z - 2, 0, 0, 0.08);
      solids.push(
        { k: 'haunt', x, z, c: 1, s: 0, a: 9.4, b: 7, y0, e: 9, r: 6.5 },
        { k: 'silo', x: x + 7.5, z: z + 3.4, a: 3.6, y0, e: 22 },
      );
    }
    for (const [x, d] of def.bales || []) {
      const y = H(x, -d) + 0.85,
        t = hsh(x, d) * 3;
      add(cyl(0.95, 0.95, 1.5, 16), 0xd9a94a, x, y, -d, Math.PI / 2, 0, t);
      add(cyl(0.55, 0.55, 1.54, 14), 0xb98530, x, y, -d, Math.PI / 2, 0, t);
      rockP.push([x, y, -d, 1.05, 'bale']);
    }
    for (const F of def.fences || [])
      for (let i = 0; i < F.length - 1; i++) {
        const [a, b] = [F[i], F[i + 1]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.round(L / 3.4),
          r = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let k = 0; k <= n; k++) {
          const x = mix(a[0], b[0], k / n),
            d = mix(a[1], b[1], k / n),
            y = H(x, -d);
          box(0.2, 1.7, 0.2, x, y + 0.6, -d, def.night ? 0x5a5260 : 0xe4dcc8, r);
          if (k < n) {
            const X = mix(a[0], b[0], (k + 0.5) / n),
              D = mix(a[1], b[1], (k + 0.5) / n),
              y2 = H(mix(a[0], b[0], (k + 1) / n), -mix(a[1], b[1], (k + 1) / n));
            for (const h of [0.65, 1.2]) {
              const m = box(L / n, 0.16, 0.1, X, (y + y2) / 2 + h, -D, def.night ? 0x5a5260 : 0xe4dcc8, r);
              m.rotateZ(Math.atan2(y2 - y, L / n));
            }
          }
        }
      }
    for (const [x, d] of def.graves || []) {
      const y = H(x, -d),
        r = (hsh(x, d) - 0.5) * 0.5,
        h = 1.1 + hsh(d, x) * 0.7,
        c = 0x7f8290;
      const m = box(0.95, h, 0.26, x, y + h / 2, -d, c, r);
      m.rotation.z = r * 0.4;
      add(cyl(0.475, 0.475, 0.26, 16), c, x, y + h, -d, Math.PI / 2, 0, r);
      if (hsh(x + 3, d) > 0.7) box(1.2, 0.26, 0.24, x, y + h + 0.1, -d, c, r);
    }
    // pumpkins: ribbed, squat, no two the same size
    const PG = new THREE.SphereGeometry(1, 20, 12),
      p = PG.attributes.position,
      C = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i),
        a = Math.atan2(Z, X),
        q = Math.hypot(X, Z),
        k = 1 - 0.13 * Math.pow(Math.abs(Math.sin(a * 4)), 3) * q,
        top = Y > 0.93;
      p.setXYZ(i, X * k, (Y - 0.16 * Math.pow(Math.max(0, 1 - q * 1.7), 2)) * 0.76 + (top ? 0.2 : 0), Z * k);
      C.set(top ? [0.36, 0.42, 0.2] : [0.93 - 0.18 * (1 - k) * 7, 0.45 - 0.2 * (1 - k) * 7, 0.12], i * 3);
    }
    PG.setAttribute('color', new THREE.BufferAttribute(C, 3));
    PG.computeVertexNormals();
    const L = [];
    for (const [cx, cd, rx, ry, n] of def.patch || [])
      for (let i = 0; i < n; i++) {
        const x = cx + (rnd() * 2 - 1) * rx,
          d = cd + (rnd() * 2 - 1) * ry;
        if (def.keep && def.keep(x, d)) continue;
        L.push([x, d, 0.6 + rnd() * rnd() * 1.1]);
      }
    for (const [x, d] of def.jacks || []) L.push([x, d, 0.85, 1]);
    if (L.length) {
      const m = new THREE.InstancedMesh(PG, lit({ vertexColors: true, shininess: 8, opacity: 0 }), L.length),
        Mx = new THREE.Matrix4(),
        Q = new THREE.Quaternion(),
        Y = new THREE.Vector3(0, 1, 0);
      L.forEach(([x, d, s, jack], i) => {
        const y = H(x, -d) + s * 0.62;
        Q.setFromAxisAngle(Y, jack ? 0 : rnd() * 6);
        Mx.compose(new THREE.Vector3(x, y, -d), Q, new THREE.Vector3(s, s, s));
        m.setMatrixAt(i, Mx);
        rockP.push([x, y, -d, s * 0.95, 'pumpkin']);
        if (jack) {
          // a face for the golfer: two eyes, a nose and a toothy grin
          for (const e of [-1, 1])
            add(cyl(0, 0.2, 0.26, 3), 0xffd45a, x + e * 0.32, y + 0.2, -d + 0.78, Math.PI / 2, Math.PI, 0, 1).rotation.set(
              -0.15,
              0,
              0,
            );
          add(cyl(0, 0.1, 0.14, 3), 0xffd45a, x, y + 0.02, -d + 0.83, 0, 0, 0, 1);
          for (let k = -2; k < 3; k++)
            box(
              0.19,
              k % 2 ? 0.15 : 0.25,
              0.1,
              x + k * 0.18,
              y - 0.24 + Math.abs(k) * 0.045,
              -d + 0.8 - Math.abs(k) * 0.05,
              0xffd45a,
              0,
              { glow: 1 },
            );
          lp.push(x, y, -d + 0.7);
        }
      });
      m.frustumCulled = false;
      G.add(m);
    }
    if (lp.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const m = new THREE.Points(g, glowM);
      m.renderOrder = 3;
      m.frustumCulled = false;
      G.add(m);
    }
  }

  // ---- plants on their own sheet: 0 corn, 1 apple tree, 2 maple, 3 a bare old oak, 4 reeds, 5 golden oak, 6 scarecrow, 7 dark cedar
  function plants(rnd) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 2048;
    const c = cv.getContext('2d'),
      pick = a => a[(rnd() * a.length) | 0];
    c.scale(2, 2);
    c.lineCap = c.lineJoin = 'round';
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
      cell = (i, f) => {
        c.save();
        c.translate((i % 4) * 256, (i >> 2) * 512);
        c.beginPath();
        c.rect(3, 3, 250, 507);
        c.clip();
        f();
        c.restore();
      },
      line = (P, w, col) => {
        c.globalAlpha = 1;
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        P.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
        c.stroke();
      },
      trunk = (w, y) => {
        for (const [o, col, k] of [
          [2, '#33241f', 1],
          [-2, '#7a5a44', 0.55],
        ])
          line(
            [
              [128 + o, 510],
              [126 + o, 420],
              [129 + o, y],
            ],
            w * k,
            col,
          );
        for (const e of [-1, 1])
          line(
            [
              [128, y + 90],
              [128 + e * 30, y + 40],
              [128 + e * 62, y],
            ],
            w * 0.42,
            '#4b372c',
          );
      },
      crown = (B, col, n) => {
        for (let L = 0; L < 4; L++)
          for (const [x, y, r] of B)
            for (let i = 0; i < n[L]; i++) {
              const q = rnd() * 6.28,
                e = Math.sqrt(rnd()) * r * (1 - L * 0.1);
              dab(
                128 + x + Math.cos(q) * e - L * 7,
                y + Math.sin(q) * e * 0.88 - L * 9,
                6 + rnd() * 6,
                3.4 + rnd() * 3,
                rnd() * 6.3,
                col[L],
              );
            }
      };
    cell(0, () => {
      for (const [n, cols, h] of [
        [7, ['#6b5526', '#83692e'], 0.86],
        [6, ['#a9862f', '#c39c3c', '#8f9a3e'], 1],
      ])
        for (let i = 0; i < n; i++) {
          const x = 26 + rnd() * 204,
            H = 440 * h * (0.84 + rnd() * 0.16),
            col = pick(cols);
          line(
            [
              [x, 512],
              [x + (rnd() - 0.5) * 10, 512 - H],
            ],
            6,
            '#7a6429',
          );
          for (let k = 0; k < 9; k++) {
            const y = 512 - H * (0.12 + k * 0.095),
              s = k % 2 ? 1 : -1;
            c.globalAlpha = 0.96;
            c.strokeStyle = k % 3 ? col : pick(['#dcb855', '#9c8a36']);
            c.lineWidth = 7 - k * 0.3;
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + s * 24, y - 42, x + s * (44 + rnd() * 14), y + 6 + rnd() * 16);
            c.stroke();
          }
          if (rnd() < 0.8) dab(x + 6, 512 - H * 0.5, 15, 6, -1.3, '#efc75a');
          for (let k = 0; k < 5; k++) dab(x + (k - 2) * 5, 512 - H - 12, 13, 2, -1.57 + (k - 2) * 0.24, '#e8cf8a');
        }
    });
    cell(1, () => {
      trunk(20, 330);
      crown(
        [
          [0, 220, 78],
          [-56, 268, 56],
          [58, 262, 58],
          [-26, 178, 50],
          [34, 172, 50],
        ],
        ['#2f4a28', '#55702f', '#86903a', '#c4b248'],
        [94, 70, 44, 20],
      );
      for (let i = 0; i < 34; i++) {
        const q = rnd() * 6.28,
          e = Math.sqrt(rnd()) * 92,
          x = 126 + Math.cos(q) * e,
          y = 226 + Math.sin(q) * e * 0.86;
        c.globalAlpha = 1;
        c.fillStyle = '#8c1f1a';
        c.beginPath();
        c.arc(x + 1, y + 1, 7, 0, 7);
        c.fill();
        c.fillStyle = '#dc3c28';
        c.beginPath();
        c.arc(x - 1, y - 1, 5.4, 0, 7);
        c.fill();
      }
    });
    cell(2, () => {
      trunk(18, 280);
      crown(
        [
          [0, 150, 76],
          [-52, 214, 60],
          [56, 208, 60],
          [0, 252, 64],
          [-30, 96, 46],
          [34, 100, 44],
          [70, 270, 36],
          [-70, 272, 36],
        ],
        ['#6e2418', '#ad3f1c', '#dd6f28', '#f8b04e'],
        [88, 62, 40, 18],
      );
    });
    cell(3, () => {
      // drawn from the ground up, forking as it goes
      const grow = (x, y, a, l, w, k) => {
        const X = x + Math.cos(a) * l,
          Y = y + Math.sin(a) * l,
          mx = (x + X) / 2 + (rnd() - 0.5) * l * 0.3,
          my = (y + Y) / 2;
        for (const [o, q, s] of [
          [1.5, '#1d181f', 1],
          [-1.5, '#5a4c54', 0.5],
        ]) {
          c.globalAlpha = 1;
          c.strokeStyle = q;
          c.lineWidth = Math.max(1.6, w * s);
          c.beginPath();
          c.moveTo(x + o, y);
          c.quadraticCurveTo(mx + o, my, X + o, Y);
          c.stroke();
        }
        if (k)
          for (const e of [-0.55, 0.5].concat(rnd() < 0.6 ? [0.05] : []))
            grow(X, Y, a + e + (rnd() - 0.5) * 0.5, l * (0.66 + rnd() * 0.18), w * 0.62, k - 1);
      };
      grow(128, 512, -1.57, 128, 32, 5);
      for (let i = 0; i < 26; i++)
        dab(128 + (rnd() - 0.5) * 210, 90 + rnd() * 220, 5, 2.6, rnd() * 6, pick(['#a4501f', '#6e3a1c']), 0.8);
    });
    cell(4, () => {
      for (const [cs, n, h] of [
        [['#5a4a2c', '#74613a'], 46, 300],
        [['#a8894a', '#c8a85c', '#dcc684'], 52, 440],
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
          if (i % 5 == 0) dab(x + l, 512 - H, 16, 5, -1.5, '#5c3a22');
        }
    });
    cell(5, () => {
      trunk(24, 300);
      crown(
        [
          [0, 160, 80],
          [-60, 218, 58],
          [62, 214, 58],
          [0, 254, 68],
          [-38, 112, 46],
          [42, 110, 46],
        ],
        ['#5a421c', '#94701f', '#cf9c2c', '#f7d568'],
        [96, 70, 44, 20],
      );
    });
    cell(6, () => {
      line(
        [
          [128, 512],
          [128, 170],
        ],
        12,
        '#5a4030',
      );
      line(
        [
          [36, 250],
          [220, 238],
        ],
        10,
        '#5a4030',
      );
      for (let i = 0; i < 70; i++)
        dab(128 + (rnd() - 0.5) * 74, 240 + rnd() * 110, 12, 5, 1.4 + rnd() * 0.4, pick(['#3f5f7c', '#54789a', '#2f4860']));
      for (const s of [-1, 1])
        for (let i = 0; i < 26; i++)
          dab(
            128 + s * (30 + rnd() * 60),
            244 + (rnd() - 0.5) * 22,
            11,
            5,
            (rnd() - 0.5) * 0.5,
            pick(['#a83a26', '#c4553a', '#7f2a1e']),
          );
      for (let i = 0; i < 60; i++)
        dab(128 + (rnd() - 0.5) * 60, 345 + rnd() * 90, 12, 4, 1.5 + (rnd() - 0.5) * 0.3, pick(['#6e5a34', '#8a7440']));
      for (const [x, y] of [
        [34, 252],
        [222, 238],
        [110, 440],
        [146, 440],
      ])
        for (let i = 0; i < 12; i++) dab(x, y, 15, 2, rnd() * 6.3, pick(['#e0b850', '#f4d880']));
      c.globalAlpha = 1;
      c.fillStyle = '#d9a86a';
      c.beginPath();
      c.ellipse(128, 176, 34, 38, 0, 0, 7);
      c.fill();
      c.fillStyle = '#2a1c18';
      for (const e of [-13, 13]) {
        c.beginPath();
        c.arc(128 + e, 170, 5, 0, 7);
        c.fill();
      }
      line(
        [
          [112, 192],
          [120, 198],
          [136, 198],
          [144, 192],
        ],
        4,
        '#2a1c18',
      );
      c.fillStyle = '#6a4a2a';
      c.beginPath();
      c.ellipse(128, 144, 60, 11, -0.06, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(94, 144);
      c.lineTo(134, 66);
      c.lineTo(162, 142);
      c.fill();
    });
    cell(7, () => {
      line(
        [
          [128, 512],
          [128, 400],
        ],
        14,
        '#2a1f1e',
      );
      for (let L = 0; L < 4; L++)
        for (let i = 0; i < [220, 160, 90, 36][L]; i++) {
          const t = Math.pow(rnd(), 0.8),
            w = 12 + t * 62 * Math.sin(Math.min(1, t * 1.15) * 2.4 + 0.3);
          dab(
            128 + (rnd() * 2 - 1) * w * (1 - L * 0.08) - L * 5,
            30 + t * 430 - L * 6,
            8 + rnd() * 5,
            3,
            -1.5 + (rnd() - 0.5) * 0.8,
            ['#141f22', '#22363a', '#38523f', '#6f7f4c'][L],
          );
        }
    });
    return cv;
  }
  // the hardest nine: tighter fairways, smaller greens and longer from the back
  for (const h of HOLES) {
    for (const q of h.FW) q[2] *= 0.8;
    h.GREEN[2] *= 0.88;
    h.GREEN[3] *= 0.88;
    if (h.bridge) continue;
    h.TEES.black[1] -= h.par == 3 ? 8 : 14;
    h.TEES.blue[1] -= h.par == 3 ? 3 : 6;
  }
  for (const h of HOLES) if (['Barnyard', 'The Hollow', 'Halloween', 'Pumpkin Patch'].includes(h.name)) h.night = 1;
  return { HOLES, MOOD, plants, rowsOf, cornAt, patchAt, hitSolid, build };
};
