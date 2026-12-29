// Driftwood: the Flip Side. The same 27 holes played the wrong way round, or from somewhere nobody meant you to tee off.
// Each one is made from its original, so the land, water and buildings are the ones you know. Also: the extra trouble Hard puts out by the fairway
'use strict';
const FLIP = ({ HOLES, MOOD, mix }) => {
  // n name, off where the three tees go past the old green (white, blue, black), up how high they stand above it,
  // or T tees and G green of your own for the strange ones
  const LIST = [
    { n: 'Upriver' },
    { n: 'Over the Edge', off: [-3, 3, 9], up: 1 },
    { n: 'Out of the Woods' },
    { n: 'Double or Nothing' },
    { n: 'Far Shore', apron: 5, off: [0, 8, 16] },
    // the climb back up is only a third of the real one, or nothing would get there
    { n: 'Uphill Battle', up: 1, hill: d => 20 + (24 - d) * 0.14 },
    { n: 'Marsh Madness', off: [0, 8, 16] },
    // from the top of a rock standing in the sea
    {
      n: 'Castaway',
      stack: [104, 176, 15, 9],
      T: [
        [104, 177],
        [104, 177],
        [104, 177],
      ],
      par: 3,
    },
    { n: 'Lights Out', off: [-14, -7, 0] },
    { n: 'Dry Run' },
    { n: 'Needle Rock', off: [0, 5, 10], up: 1 },
    { n: 'Rimshot', off: [0, 10, 18] },
    { n: 'Under the Arch', off: [0, 10, 20] },
    { n: 'Mirage', off: [0, 6, 12] },
    { n: 'Off the Table', off: [-8, -3, 2], up: 0.6 },
    { n: 'Slot Machine', off: [0, 9, 18] },
    { n: 'Horse Power', off: [0, 8, 16] },
    { n: 'Falling Stars', off: [-14, -7, 0] },
    { n: 'Windfall' },
    { n: 'Millstream', off: [-2, 4, 10] },
    // the green sits right behind the covered bridge
    { n: 'Toll Bridge' },
    { n: 'Grain of Truth' },
    { n: 'Lost Again' },
    { n: 'Smashed Pumpkin', off: [0, 7, 14] },
    // from the lane behind the farm, straight over the big barn
    {
      n: 'Barnstormer',
      T: [
        [24, 150],
        [21, 142],
        [18, 134],
      ],
      par: 3,
    },
    { n: 'Grave Mistake', off: [-6, 0, 8] },
    { n: 'Trick, No Treat', off: [-14, -7, 0] },
  ];
  const out = [],
    moods = [];
  LIST.forEach((q, i) => {
    const h = q.hill ? Object.assign(Object.create(HOLES[i]), { teeY: q.hill }) : HOLES[i],
      o = { ...HOLES[i], name: q.n, par: q.par || h.par, flip: i, WA: h.WA };
    if (q.T) {
      // a strange tee: the hole stays, you do not
      o.TEES = { black: q.T[2], blue: q.T[1], white: q.T[0] };
      if (q.stack) {
        o.stacks = [...(h.stacks || []), q.stack];
        o.teeY = () => q.stack[3] - 0.25;
      } else {
        const y = h.land.call(h, q.T[1][0], q.T[1][1], { f: 20, g: 40, b: 40, r: 90, t: 0 }, 0);
        o.teeY = () => y + 1.2;
      }
      if (o.par == 3) {
        const g = h.GREEN,
          f = h.FW[h.FW.length - 1];
        o.FW = [
          [...f.slice(0, 2), Math.min(8, f[2])],
          [mix(f[0], g[0], 0.4), mix(f[1], g[1], 0.4), 8],
        ];
      } else o.FW = h.FW.filter(p => p[1] > q.T[0][1] - 10);
      const t = o.TEES.black;
      o.chute = [
        ...h.chute,
        q.stack
          ? [
              [t[0], t[1], 1],
              [t[0], t[1] + 1, 1],
            ]
          : [
              [t[0], t[1], 12],
              [o.FW[0][0], o.FW[0][1], 14],
            ],
      ];
      o.open = [
        ...h.open,
        [
          [t[0], t[1], 14],
          [o.FW[0][0], o.FW[0][1], 18],
        ],
      ];
      o.fly = 0;
      o.look = 0;
    } else {
      const last = h.FW[h.FW.length - 1],
        [gx, gd] = h.GREEN,
        L = Math.hypot(gx - last[0], gd - last[1]) || 1,
        // a par 3 looks back at the old tee, anything longer back down the fairway
        old = h.TEES.blue,
        ref = h.par == 3 ? old : last,
        R = Math.hypot(gx - ref[0], gd - ref[1]) || 1,
        ux = (gx - ref[0]) / R,
        ud = (gd - ref[1]) / R,
        off = q.off || [6, 20, 34],
        T = off.map(k => [Math.round(gx + ux * k), Math.round(gd + ud * k)]);
      void L;
      o.TEES = { black: T[2], blue: T[1], white: T[0] };
      o.teeY = () => h.gy + (q.up ?? 2.4);
      const g = [old[0], old[1] + (h.par == 3 ? 0 : -4), h.GREEN[2] * 0.92, h.GREEN[3] * 0.94];
      o.GREEN = g;
      o.gy = h.teeY(g[1]) + 0.2;
      // the fairway runs on to a short apron in front of the new green
      const F = h.FW.map(p => [...p]).reverse(),
        end = F[F.length - 1];
      o.FW =
        h.par == 3
          ? [
              [g[0], g[1] + g[3] + (q.apron || 12), 6],
              [g[0], g[1] + g[3] + 3, 6],
            ]
          : [...F, [mix(end[0], g[0], 0.45), mix(end[1], g[1], 0.45), 10], [g[0], g[1] + g[3] + 8, 9]];
      o.BK = [
        ...h.BK.filter(b => T.every(t => Math.hypot(b[0] - t[0], b[1] - t[1]) > b[2] + 11)),
        [g[0] - g[2] - 3.4, g[1] + 5, 4.4],
        [g[0] + g[2] + 3.4, g[1] + 2, 4.4],
        [g[0] + 5, g[1] - g[3] - 4.4, 4],
      ];
      if (h.drop) o.drop = [g[0], g[1] + 13];
      o.chute = [
        ...h.chute,
        [
          [T[2][0] + ux * 6, T[2][1] + ud * 6, 13],
          [last[0], last[1], 16],
        ],
      ];
      o.open = [
        ...h.open,
        [
          [T[2][0] + ux * 8, T[2][1] + ud * 8, 12],
          [last[0], last[1], 17],
        ],
        [
          [end[0], end[1], 18],
          [g[0], g[1] - 8, 20],
        ],
      ];
      o.fly = 0;
      o.look = 0;
    }
    // the original's own land, asked in its own voice, so its hills stay where they are
    o.land = (x, d, c, m) => h.land.call(h, x, d, c, m);
    out.push(o);
    moods.push(MOOD[i]);
  });
  // ===== Hard: sand waiting at both sides of where a good drive comes down, and less room between =====
  const done = new Map();
  function hard(h, poly) {
    if (h.par < 4 || h.real) return h;
    if (done.has(h)) return done.get(h);
    const t = h.TEES.black,
      P = [[t[0], t[1]], ...h.FW],
      BK = [...h.BK];
    const at = D => {
      let s = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i],
          b = P[i + 1],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s + L >= D) {
          const k = (D - s) / L;
          return [mix(a[0], b[0], k), mix(a[1], b[1], k), i ? mix(a[2], b[2], k) : b[2], (b[1] - a[1]) / L, -(b[0] - a[0]) / L];
        }
        s += L;
      }
      return null;
    };
    for (const [D, s] of [
      [246, 1],
      [264, -1],
      [284, 1],
      [300, -1],
    ]) {
      const q = at(D);
      if (!q) continue;
      const r = 5.4,
        x = q[0] + q[3] * s * (q[2] + r * 0.35),
        d = q[1] + q[4] * s * (q[2] + r * 0.35),
        g = h.GREEN;
      if (Math.hypot(x - g[0], d - g[1]) < g[2] + 16) continue;
      if (h.RV.some(p => poly(p, x, d) < r + 7) || (h.WA || []).some(p => poly(p, x, d) < r + 3)) continue;
      if ((h.PO || []).some(e => Math.hypot((x - e[0]) / (e[2] + 12), (d - e[1]) / (e[3] + 12)) < 1)) continue;
      if (BK.some(b => Math.hypot(b[0] - x, b[1] - d) < b[2] + r + 3)) continue;
      BK.push([x, d, r]);
    }
    const o = Object.create(Object.getPrototypeOf(h), Object.getOwnPropertyDescriptors(h));
    o.BK = BK;
    o.FW = h.FW.map(p => [p[0], p[1], p[2] * 0.88]);
    o.land = (x, d, c, m) => h.land.call(h, x, d, c, m);
    done.set(h, o);
    return o;
  }
  return { HOLES: out, MOOD: moods, hard };
};
