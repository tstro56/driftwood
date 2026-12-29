// Driftwood: Yosemite Lakes, the home course in Coarsegold, California. The land, lakes, greens, trees and roads are the real ones (yosemite-data.js);
// each hole here is a window onto that one map, turned so you look down the line of play
'use strict';
const YOSEMITE = ({ sm, mix, noi, hsh }) => {
  const K = 0.3592; // yards to a pixel of the photo the tees were read from
  // ===== the land =====
  const read = ([start, text], w, step) => {
    const at = {},
      half = (YLP.AB.length - 1) >> 1,
      Z = new Float32Array(text.length);
    [...YLP.AB].forEach((c, i) => (at[c] = i));
    let row = start;
    for (let i = 0; i < text.length; i++) {
      const v = (i % w ? Z[i - 1] : row) + (at[text[i]] - half) * step;
      Z[i] = v;
      if (!(i % w)) row = v;
    }
    return Z;
  };
  let near, far;
  // a smooth surface through a grid of heights
  const cubic = (Z, w, h, u, v) => {
    u = Math.min(w - 2.001, Math.max(1, u));
    v = Math.min(h - 2.001, Math.max(1, v));
    const i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      c = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))),
      r = k => {
        const q = (j + k) * w + i;
        return c(Z[q - 1], Z[q], Z[q + 1], Z[q + 2], f);
      };
    return c(r(-1), r(0), r(1), r(2), g);
  };
  function ground(X, Y) {
    if (!near) {
      near = read(YLP.fine, 214, 0.07);
      far = read(YLP.far, 122, 0.35);
    }
    const e = Math.min(X, Y, 852 - X, 656 - Y),
      t = sm(0, 26, e),
      a = t > 0 ? cubic(near, 214, 165, X / 4, Y / 4) : 0;
    return t >= 1 ? a : mix(cubic(far, 122, 106, (X + 300) / 12, (Y + 300) / 12), a, t);
  }
  // ===== shapes: how far a point is from the edge of one, less than zero inside =====
  const shape = P => {
    const n = P.length,
      A = new Float32Array(n * 2);
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    P.forEach((p, i) => {
      A[i * 2] = p[0];
      A[i * 2 + 1] = p[1];
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    });
    return { A, n, x0, x1, y0, y1 };
  };
  const toShape = (S, x, y, m) => {
    const bx = Math.max(S.x0 - x, 0, x - S.x1),
      by = Math.max(S.y0 - y, 0, y - S.y1),
      far_ = bx + by > 0 ? Math.sqrt(bx * bx + by * by) : 0;
    if (far_ > 17 || far_ > m) return Math.min(m, Math.max(far_, 17));
    let q = 1e9,
      in_ = false;
    const A = S.A;
    for (let i = 0, j = S.n - 1; i < S.n; j = i++) {
      const ax = A[j * 2],
        ay = A[j * 2 + 1],
        cx = A[i * 2],
        cy = A[i * 2 + 1],
        ux = cx - ax,
        uy = cy - ay;
      let t = ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = x - ax - ux * t,
        dy = y - ay - uy * t;
      q = Math.min(q, dx * dx + dy * dy);
      if (cy > y != ay > y && x < ((ax - cx) * (y - cy)) / (ay - cy) + cx) in_ = !in_;
    }
    return Math.min(m, in_ ? -Math.sqrt(q) : Math.sqrt(q));
  };
  const line = (P, x, y, m) => {
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i],
        ux = P[i + 1][0] - ax,
        uy = P[i + 1][1] - ay;
      let t = ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      m = Math.min(m, Math.hypot(x - ax - ux * t, y - ay - uy * t));
    }
    return m;
  };
  // the greens keep their real tilt, eased where it is steeper than the game can putt on
  const GR = YLP.greens.map(P => {
    const c = [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
    return { c, S: shape(P) };
  });
  const greenOf = g => {
    if (g.k) return g;
    let s = 0,
      h = 0,
      n = 0;
    for (let x = g.S.x0; x < g.S.x1; x += 1.5)
      for (let y = g.S.y0; y < g.S.y1; y += 1.5)
        if (toShape(g.S, x, y, 99) < -1) {
          const e = ground(x, y);
          s += Math.hypot(ground(x + 1, y) - ground(x - 1, y), ground(x, y + 1) - ground(x, y - 1)) / 2;
          h += e;
          n++;
        }
    g.h = h / n;
    g.k = Math.min(1, 0.022 / (s / n));
    return g;
  };

  // ===== the holes: tees (black, blue, white) and the line of play, in photo pixels =====
  const LIST = [
    {
      name: 'First Water',
      par: 4,
      t: [
        [720, 755],
        [760, 765],
        [800, 775],
      ],
      f: [[1210, 838, 15]],
      time: ['Early light', 16, 84],
    },
    {
      name: 'Between the Lakes',
      par: 3,
      t: [
        [1190, 1120],
        [1146, 1073],
        [1110, 1010],
      ],
      time: ['Morning calm', 24, 94],
    },
    {
      name: 'Cypress Row',
      par: 3,
      t: [
        [690, 1088],
        [690, 1111],
        [690, 1134],
      ],
      time: ['Bright morning', 36, 108],
    },
    {
      name: 'The Peninsula',
      par: 3,
      t: [
        [622, 1521],
        [714, 1530],
        [770, 1512],
      ],
      time: ['Late morning', 48, 128],
    },
    {
      name: 'Little Dam',
      par: 3,
      t: [
        [1060, 1459],
        [1075, 1460],
        [1090, 1461],
      ],
      time: ['Noon in the foothills', 58, 165],
    },
    {
      name: 'Along the Creek',
      par: 4,
      t: [
        [1238, 1278],
        [1261, 1296],
        [1284, 1314],
      ],
      f: [
        [1440, 1420, 11],
        [1640, 1535, 14],
      ],
      time: ['Afternoon', 50, 226],
    },
    {
      name: 'Up the Rocks',
      par: 3,
      t: [
        [1808, 1561],
        [1828, 1555],
        [1848, 1549],
      ],
      time: ['Warm afternoon', 38, 246],
    },
    {
      name: 'Over the Road',
      par: 4,
      t: [
        [1985, 1165],
        [1973, 1148],
        [1923, 1082],
      ],
      f: [
        [1800, 870, 14],
        [1700, 640, 9],
      ],
      time: ['Golden foothills', 32, 262],
    },
    {
      name: 'Home',
      par: 4,
      t: [
        [1486, 466],
        [1465, 463],
        [1444, 460],
      ],
      f: [
        [1100, 395, 13],
        [860, 385, 16],
        [650, 445, 11],
      ],
      time: ['Last light', 14, 270],
    },
  ];
  // tees close together share one level tee box. Each group is a list of map points with the height they are cut to
  const TEE_BOX = [];
  LIST.forEach(q => {
    const T = q.t.map(p => [p[0] * K, p[1] * K]);
    let g = [T[0]];
    TEE_BOX.push(g);
    for (let i = 1; i < 3; i++) {
      if (Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]) < 11.5) g.push(T[i]);
      else TEE_BOX.push((g = [T[i]]));
    }
  });
  const toTees = (g, X, Y) => (g.length > 1 ? line(g, X, Y, 1e9) : Math.hypot(X - g[0][0], Y - g[0][1]));
  // cart paths go round the tee boxes, never through them
  const PATH = YLP.path.map(P => {
    const o = [];
    P.forEach((p, i) => {
      const b = P[i + 1] || p,
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - p[0], b[1] - p[1]) / 2.5));
      for (let k = 0; k < (P[i + 1] ? n : 1); k++) o.push([mix(p[0], b[0], k / n), mix(p[1], b[1], k / n)]);
    });
    for (let k = 0; k < 40; k++)
      for (const p of o)
        for (const g of TEE_BOX) {
          const s = toTees(g, ...p);
          if (s > 8.4) continue;
          const e = 0.2,
            gx = toTees(g, p[0] + e, p[1]) - toTees(g, p[0] - e, p[1]),
            gy = toTees(g, p[0], p[1] + e) - toTees(g, p[0], p[1] - e),
            l = Math.hypot(gx, gy) || 1;
          p[0] += (gx / l) * Math.min(1, 8.5 - s);
          p[1] += (gy / l) * Math.min(1, 8.5 - s);
        }
    for (let k = 0; k < 4; k++)
      for (let i = 1; i < o.length - 1; i++) for (const a of [0, 1]) o[i][a] = (o[i - 1][a] + 2 * o[i][a] + o[i + 1][a]) / 4;
    return o;
  });
  // roads and paths in short pieces, each with its box, so far ones are skipped
  const PARK = YLP.park.map(shape),
    WAYS = [...YLP.road.map(q => [q.slice(1), q[0] / 2]), ...PATH.map(P => [P, 1.4])].flatMap(([P, w]) => {
      const o = [];
      for (let i = 0; i < P.length - 1; i += 8) {
        const Q = P.slice(i, i + 9),
          { x0, x1, y0, y1 } = shape(Q);
        o.push([Q, w, x0, x1, y0, y1]);
      }
      return o;
    });
  const HOLES = [],
    MOOD = [];
  // ground, ground, leaf litter, rough, fairway, fairway, green, sand, granite, granite in shade, deep water, light water
  const PAL = [
    [
      '#c4a570 #d8bf8c #a08458 #a0945a #4f8038 #74a248 #8dbd5c #ecd9ac #b7aca0 #67607a #1c5048 #4c8a7a',
      '#7c7a9c',
      '#ffe3bc',
      '#4f8cc4',
      '#ffd6a2',
      '#eed0a6',
    ],
    [
      '#c9ad79 #dcc696 #a58a5e #a29860 #528639 #7aab4a #93c45f #efdfb6 #bdb3a8 #6a6680 #1b554c #56978a',
      '#7d85a6',
      '#fff3da',
      '#3f8fd2',
      '#d9ecf2',
      '#dfe2d4',
    ],
    [
      '#c6a267 #dcba80 #a37f4e #a48f52 #55812f #7fa83e #97bd52 #f0d8a0 #c0a894 #6e5e78 #1f4e48 #5b8878',
      '#7f7296',
      '#ffd79a',
      '#4d86bd',
      '#ffc684',
      '#efbf8c',
    ],
  ];
  LIST.forEach((q, i) => {
    const g = GR[i],
      T = q.t.map(p => [p[0] * K, p[1] * K]),
      F = (q.f || []).map(p => [p[0] * K, p[1] * K, p[2]]),
      O = T[0],
      to = F[0] || g.c,
      L = Math.hypot(to[0] - O[0], to[1] - O[1]),
      u = [(to[0] - O[0]) / L, (to[1] - O[1]) / L],
      r = [-u[1], u[0]],
      // from the map to the hole, where x is to the right and d is downrange, and back
      into = ([X, Y]) => [(X - O[0]) * r[0] + (Y - O[1]) * r[1], (X - O[0]) * u[0] + (Y - O[1]) * u[1]],
      back = (x, d) => [O[0] + x * r[0] + d * u[0], O[1] + x * r[1] + d * u[1]],
      G = into(g.c),
      gP = YLP.greens[i].map(into),
      gS = shape(gP),
      ext = k => Math.max(...gP.map(p => Math.abs(p[k] - G[k]))),
      tees = T.map(into),
      FW = F.map(p => [...into(p), p[2]]);
    if (q.par == 3) FW.push([mix(0, G[0], 0.86), mix(0, G[1], 0.86), 6], [mix(0, G[0], 0.92), mix(0, G[1], 0.92), 6]);
    const all = [...tees, ...FW, G],
      ev = v => 2 * Math.round(v / 2),
      B = {
        x0: ev(Math.min(...all.map(p => p[0])) - 150),
        x1: ev(Math.max(...all.map(p => p[0])) + 150),
        z0: ev(-Math.max(...all.map(p => p[1])) - 170),
        z1: 74,
      };
    // everything that shows from this hole
    const inB = S => S.x1 > B.x0 - 20 && S.x0 < B.x1 + 20 && S.y1 > -B.z1 - 20 && S.y0 < -B.z0 + 20;
    let sets = null;
    const get = () => {
      if (!sets) {
        const f = k => YLP[k].map(P => shape(P.map(into))).filter(inB);
        sets = { greens: f('greens'), sand: f('sand'), fair: f('fair'), water: f('water') };
      }
      return sets;
    };
    const near_ = (L_, x, d) => {
      let m = 40;
      for (const S of L_) m = toShape(S, x, d, m);
      return m;
    };
    // six pins well inside the edge, spread out
    const pins = [],
      spots = [];
    for (let a = -14; a <= 14; a++)
      for (let b = -16; b <= 16; b++) {
        const s = toShape(gS, G[0] + a, G[1] + b, 99);
        if (s < -4.2) spots.push([a, b]);
      }
    spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    pins.push(spots[0]);
    while (pins.length < 6)
      pins.push(
        spots.reduce(
          (m, p) => {
            const w = Math.min(...pins.map(k => Math.hypot(k[0] - p[0], k[1] - p[1])));
            return w > m[0] ? [w, p] : m;
          },
          [-1, spots[0]],
        )[1],
      );
    const real = {
      into,
      back,
      turn: Math.atan2(u[0], -u[1]), // which way the hole points, clockwise from north
      sd(x, d) {
        const s = get();
        return { f: near_(s.fair, x, d), g: near_(s.greens, x, d), b: near_(s.sand, x, d), r: near_(s.water, x, d) };
      },
      // the measured ground, with the greens eased and the lakes given a floor
      land(x, d, c, WL) {
        const [X, Y] = back(x, d);
        let h = ground(X, Y);
        if (c.g < 10)
          for (const k of GR) {
            const s = toShape(k.S, X, Y, 99);
            if (s < 10) {
              const e = greenOf(k);
              h = mix(h, e.h + (h - e.h) * e.k, sm(10, 0.4, s));
            }
          }
        // the tee boxes: dead level, with a soft bank down to the ground around them
        {
          let near = 1e9,
            sum = 0,
            w = 0;
          for (const g of TEE_BOX) {
            const s = Math.max(0, toTees(g, X, Y) - 6.8);
            if (s > 9) continue;
            if (g.h == null) g.h = g.reduce((a, p) => a + ground(...p), 0) / g.length + 0.2;
            const k = 1 / (s * s + 1e-4);
            near = Math.min(near, s);
            sum += g.h * k;
            w += k;
          }
          if (w) h = mix(sum / w, h, sm(0, 9, near));
        }
        if (c.r < 5) h = c.r < 0 ? mix(WL - 0.05, WL - 2.6, sm(0, -6, c.r)) : Math.max(h, WL + 0.06 + c.r * 0.09);
        return h;
      },
      road(x, d) {
        const [X, Y] = back(x, d);
        let m = 99;
        for (const [P, w, x0, x1, y0, y1] of WAYS)
          if (Math.max(x0 - X, X - x1, y0 - Y, Y - y1) - w < m) m = Math.min(m, line(P, X, Y, 1e9) - w);
        for (const S of PARK) m = Math.min(m, toShape(S, X, Y, 99));
        return m;
      },
    };
    HOLES.push({
      name: q.name,
      par: q.par,
      real,
      bird: 5,
      wet: 'Lake',
      WL: -0.9,
      gy: 0,
      FW,
      GREEN: [G[0], G[1], ext(0), ext(1)],
      RV: [],
      SH: [],
      BK: YLP.sand
        .map(P => P.map(into))
        .map(P => {
          const c = [0, 1].map(k => P.reduce((a, p) => a + p[k], 0) / P.length);
          return [c[0], c[1], Math.max(...P.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) * 0.7];
        })
        .filter(b => Math.hypot(b[0] - G[0], b[1] - G[1]) < 40),
      PINS: pins,
      TEES: { black: tees[0], blue: tees[1], white: tees[2] },
      B,
      chute: [],
      open: [],
      trees: 0,
      tall: 1,
      clear: () => false,
      thin: () => 1,
      small: () => 1,
      teeY(d) {
        const t = tees.reduce((a, b) => (Math.abs(b[1] - d) < Math.abs(a[1] - d) ? b : a));
        return ground(...back(...t)) + 0.05;
      },
      land: () => 0,
    });
    const [n, el, sunAt] = q.time,
      p = PAL[i < 1 ? 0 : i < 7 ? 1 : 2],
      turn = (real.turn * 180) / Math.PI,
      // the high Sierra stands to the north-east, when you are facing that way
      east = ((((48 - turn + 540) % 360) - 180) * Math.PI) / 180;
    MOOD.push({
      n,
      el,
      az: ((sunAt - turn + 540) % 360) - 180,
      sh: p[1],
      li: p[2],
      top: p[3],
      hor: p[4],
      fog: p[5],
      d: 0.00085,
      c: [0.3, 0.2, 0.16, 0.2, 0.3, 0.34, 0.26, 0.34, 0.46][i],
      k: [0.66, 0.62, 0.58, 0.55, 0.52, 0.55, 0.6, 0.64, 0.66][i],
      dr: '#d8b46a',
      mist: [0, 0],
      pk: [Math.abs(east) < 1.2 ? east : 3, 0.12, 0.8, 0],
      p: p[0].split(' '),
      ...(i == 8 ? { disc: [0.9935, 0.997] } : {}),
    });
  });

  // ===== trees: 0 live oak, 1 blue oak, 2 foothill pine, 3 cypress, 4 cattails, 5 lakeside oak, 6 brush =====
  function trees(def, rnd) {
    const { into, back, sd, road } = def.real,
      B = def.B,
      o = [],
      inside = ([x, d], m = 4) => x > B.x0 + m && x < B.x1 - m && -d > B.z0 + m && -d < B.z1 - m,
      put = (p, r, k) => {
        if (!inside(p)) return;
        const h =
          [1.55 * r + 3.6, 1.8 * r + 3.6, 2.7 * r + 4.5, 0, 0, 1.9 * r + 4, 1.25 * r + 0.8][k] * (0.88 + 0.24 * hsh(p[0], p[1]));
        o.push({ x: p[0], d: p[1], h, ty: 30 + k, w: r * 2.12, r: r * (k == 2 ? 0.7 : 0.88) });
      };
    for (const [X, Y, r, k] of YLP.trees) {
      const p = into([X, Y]),
        // branches are cut back from the tee boxes
        room = Math.min(...TEE_BOX.map(g => toTees(g, X, Y))) - 6;
      if (room > 2.2) put(p, Math.min(r, room), k);
    }
    for (const q of YLP.cyp) {
      const p = into(q);
      if (inside(p)) o.push({ x: p[0], d: p[1], h: 9.5 + 2.5 * hsh(p[0], 3), ty: 33, w: 3.4, r: 1.2 });
    }
    // past the edge of the photo the same scattered oaks carry on
    for (let x = B.x0; x < B.x1; x += 21)
      for (let z = B.z0; z < B.z1; z += 21) {
        const p = [x + rnd() * 19, -(z + rnd() * 19)],
          [X, Y] = back(...p);
        if ((X > 4 && Y > 4 && X < 849 && Y < 652) || road(...p) < 5) continue;
        if (rnd() < 0.72) put(p, 3 + rnd() * 4.5, rnd() < 0.36 ? 0 : rnd() < 0.9 ? 1 : 2);
      }
    // cattails round the weedy north pond, and a few clumps along the other banks
    YLP.water.forEach((P, i) =>
      P.forEach((q, j) => {
        for (let n = 0; n < (i == 2 ? 7 : i == 1 ? 1 : i == 3 ? 2 : 0); n++) {
          const b = P[(j + 1) % P.length],
            t = rnd(),
            p = into([
              mix(q[0], b[0], t) + (rnd() - 0.5) * (i == 2 ? 11 : 3),
              mix(q[1], b[1], t) + (rnd() - 0.5) * (i == 2 ? 11 : 3),
            ]),
            c = sd(...p);
          if (inside(p) && c.r < 1.5 && c.r > -8 && c.f > 2)
            o.push({ x: p[0], d: p[1], h: 1.5 + rnd() * 1.1, ty: 34, w: 2.6, r: 0.1, reed: 1 });
        }
      }),
    );
    return o;
  }

  // ===== roads and cart paths, painted onto one sheet for the ground: red is asphalt, green is path, blue the yellow line =====
  function ways(def, W_, H_) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const x = c.getContext('2d'),
      B = def.B,
      to = def.real.into,
      P = L => {
        x.beginPath();
        L.forEach((q, i) => {
          const [a, d] = to(q);
          x[i ? 'lineTo' : 'moveTo'](a, -d);
        });
      };
    x.fillStyle = '#000';
    x.fillRect(0, 0, 1024, 1024);
    x.setTransform(1024 / W_, 0, 0, 1024 / H_, (-B.x0 * 1024) / W_, (-B.z0 * 1024) / H_);
    x.lineJoin = x.lineCap = 'round';
    x.globalCompositeOperation = 'lighter';
    x.strokeStyle = '#0f0';
    for (const L of PATH) (P(L), (x.lineWidth = 2.6), x.stroke());
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = x.strokeStyle = '#f00';
    for (const L of YLP.park) (P(L), x.fill());
    for (const q of YLP.road) (P(q.slice(1)), (x.lineWidth = q[0]), x.stroke());
    x.globalCompositeOperation = 'lighter';
    x.strokeStyle = '#00f';
    for (const q of YLP.road) if (q[0] >= 7.5) (P(q.slice(1)), (x.lineWidth = 0.34), x.stroke());
    return c;
  }

  // ===== houses, the clubhouse, the dock, pools, carts and granite =====
  function build({ def, G, H, box, lit, rockG, rockM, solids, rockP }) {
    const { into, sd, road, turn } = def.real,
      B = def.B,
      WOOD = 0x6a4a32,
      inside = ([x, d], m = 12) => x > B.x0 + m && x < B.x1 - m && -d > B.z0 + m && -d < B.z1 - m,
      WALL = [0xd9c7a4, 0xc9cdc6, 0x9b7f63, 0xe2ddd0, 0xe6cfa6, 0xe9e6dc],
      ROOF = [0xa98d6b, 0x72787a, 0x6d5044, 0x434a54, 0xb8643f, 0xd9d8d2];
    YLP.houses.forEach(([X, Y, a, b, ang, col], n) => {
      const p = into([X, Y]);
      if (!inside(p, a + 4)) return;
      const club = n < 3,
        // the long side runs along the photo's angle, turned with the hole
        rot = (-ang * Math.PI) / 180 + turn,
        co = Math.cos(rot),
        si = Math.sin(rot),
        x = p[0],
        z = -p[1],
        at = (u, v) => [x + u * co + v * si, z - u * si + v * co],
        ys = [
          [0, 0],
          [a, b],
          [a, -b],
          [-a, b],
          [-a, -b],
        ].map(q => H(...at(...q))),
        y0 = Math.min(...ys) - 0.2,
        lift = Math.max(...ys) - y0,
        e = (club ? 4.4 : 3) + Math.min(2.4, lift),
        r = Math.min(club ? 3 : 2.5, b * 0.42),
        put = (w, h, d, u, y, v, c, o) => box(w, h, d, ...(q => [q[0], y0 + y, q[1]])(at(u, v)), c, rot, o),
        wall = club ? 0xb9a58c : WALL[(n * 7 + col) % 6],
        roof = ROOF[col];
      put(a * 2, e, b * 2, 0, e / 2, 0, wall);
      // the gable ends and two roof slopes with deep eaves
      const s = new THREE.Shape();
      s.moveTo(-b, 0);
      s.lineTo(0, r);
      s.lineTo(b, 0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: a * 2 - 0.3, bevelEnabled: false });
      g.translate(0, 0, -a + 0.15);
      const m = new THREE.Mesh(g, lit({ color: wall, shininess: 0, opacity: 0 }));
      m.position.set(x, y0 + e, z);
      m.rotation.y = rot + Math.PI / 2;
      G.add(m);
      const w = Math.hypot(b, r) + 0.9,
        q = Math.atan2(r, b);
      for (const k of [-1, 1]) {
        const t = put(a * 2 + 1.6, 0.26, w, 0, e + r / 2 - 0.12, k * (b + 0.7) * 0.5, roof);
        t.rotation.order = 'YXZ';
        t.rotation.x = k * q;
      }
      // windows and a door on both long sides
      const W_ = Math.max(2, Math.floor(a / 2.6));
      for (const k of [-1, 1])
        for (let i = 0; i < W_; i++) {
          const u = -a + ((i + 0.5) / W_) * a * 2,
            door = i == n % W_ && k > 0;
          put(door ? 1.3 : 1.7, door ? 2.1 : 1.15, 0.14, u, e - (door ? 1.75 : 1.35), k * (b + 0.03), door ? 0x5a3b2a : 0xf3efe4);
          if (!door) put(1.4, 0.86, 0.2, u, e - 1.35, k * (b + 0.03), 0x34505c);
        }
      if (n % 3 == 0) put(1.1, 2, 1.1, a * 0.45, e + r, b * 0.2, 0x9a7a66);
      solids.push({
        k: club ? 'club' : 'house',
        x,
        z,
        c: Math.cos(rot + Math.PI / 2),
        s: Math.sin(rot + Math.PI / 2),
        a: b + 0.4,
        b: a + 0.4,
        y0,
        e,
        r,
      });
      if (n == 1) {
        // the patio: umbrellas, tables and a flag
        for (let i = 0; i < 5; i++) {
          const [px, pz] = at(-a * 1.12 - (i % 2) * 3.4, -b + 1 + i * 3.1),
            y = H(px, pz);
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6),
            lit({ color: 0xe9e2d0, shininess: 0, opacity: 0 }),
          );
          pole.position.set(px, y + 1.3, pz);
          const um = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 1.7, 0.7, 8),
            lit({ color: i % 2 ? 0xf6efdc : 0x2b7672, shininess: 0, opacity: 0 }),
          );
          um.position.set(px, y + 2.7, pz);
          const tb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12),
            lit({ color: 0x8a6a4a, shininess: 0, opacity: 0 }),
          );
          tb.position.set(px, y + 0.9, pz);
          G.add(pole, um, tb);
        }
      }
    });
    for (const q of YLP.pools) {
      const p = into(q);
      if (!inside(p)) continue;
      const y = H(p[0], -p[1]);
      box(11, 0.3, 7.5, p[0], y + 0.12, -p[1], 0xe6ddca, turn);
      box(8.6, 0.34, 5, p[0], y + 0.14, -p[1], 0x35b7c4, turn);
    }
    // cars in the lot by the clubhouse, in rows like the photo
    const CAR = [0xe8e6e0, 0x2b2f36, 0x9aa1a6, 0x8e3a30, 0x3f566f, 0xcfc9b8, 0x5a6b5a];
    [
      [528, 672, 60, 8],
      [556, 706, 60, 6],
      [652, 688, 80, 7],
      [676, 684, 80, 6],
      [662, 728, -14, 7],
    ].forEach(([X, Y, a, n], j) => {
      const t = (a * Math.PI) / 180;
      for (let i = 0; i < n; i++) {
        if (hsh(i, j + 3) < 0.22) continue;
        const p = into([(X + Math.cos(t) * i * 8.4) * K, (Y + Math.sin(t) * i * 8.4) * K]);
        if (!inside(p)) continue;
        const y = H(p[0], -p[1]),
          r = -t + turn,
          c = CAR[(i * 3 + j * 5) % 7];
        box(2, 0.85, 4.9, p[0], y + 0.75, -p[1], c, r);
        solids.push({ k: 'car', x: p[0], z: -p[1], c: Math.cos(r), s: Math.sin(r), a: 1.1, b: 2.55, y0: y, e: 1.7, r: 0.1 });
        box(1.75, 0.62, 2.5, p[0], y + 1.42, -p[1], 0x27343a, r);
        box(1.7, 0.1, 2.2, p[0], y + 1.76, -p[1], c, r);
        for (const v of [-1.5, 1.5])
          box(2.06, 0.62, 0.66, p[0] + v * Math.sin(r), y + 0.36, -p[1] + v * Math.cos(r), 0x1c1f21, r);
      }
    });
    // the little dock on the big lake
    {
      const p = into([1113 * K, 1152 * K]);
      if (inside(p)) {
        const r = turn + 0.25;
        box(9, 0.22, 2.2, p[0], -0.35, -p[1], 0x9a7a55, r);
        for (const e of [-4, 0, 4]) box(0.24, 2.4, 0.24, p[0] + e * Math.cos(r), -1, -p[1] - e * Math.sin(r), WOOD, r);
      }
    }
    // a cart waiting by the path near the tee
    {
      const T = def.TEES.black;
      let best = null;
      for (let a = 0; a < 40; a++)
        for (const R of [9, 11, 13, 16, 20, 24]) {
          const x = T[0] + Math.cos(a * 0.157) * R,
            d = T[1] + Math.sin(a * 0.157) * R,
            c = sd(x, d);
          // clear of every tee, every line of play and every trunk
          if (c.r < 4 || c.g < 3 || d > T[1] + 14) continue;
          if (
            Object.values(def.TEES).some(
              t => Math.hypot(x - t[0], d - t[1]) < 8.5 || (d > t[1] - 2 && Math.abs(x - t[0]) < 7 + (d - t[1]) * 0.55),
            )
          )
            continue;
          const [X, Y] = def.real.back(x, d);
          if (YLP.trees.some(q => Math.hypot(q[0] - X, q[1] - Y) < 2.5 + q[2] * 0.3)) continue;
          const m = Math.abs(road(x, d) - 0.4) + R * 0.05;
          if (!best || m < best[0]) best = [m, x, d];
        }
      if (best) {
        const [, x, d] = best,
          y = H(x, -d),
          r = 0.4;
        const pt = (u, v) => [x + u * Math.cos(r) + v * Math.sin(r), -d - u * Math.sin(r) + v * Math.cos(r)];
        const bx = (w, h, l, u, yy, v, c) => box(w, h, l, pt(u, v)[0], y + yy, pt(u, v)[1], c, r);
        bx(1.35, 0.42, 2.6, 0, 0.55, 0, 0xf2ead4);
        bx(1.25, 0.34, 0.6, 0, 0.92, 0.15, 0x2b7672);
        bx(1.25, 0.6, 0.16, 0, 1.22, 0.45, 0x2b7672);
        bx(1.3, 0.09, 1.9, 0, 2.08, 0, 0xf2ead4);
        for (const [u, v] of [
          [-0.58, -0.85],
          [0.58, -0.85],
          [-0.58, 0.85],
          [0.58, 0.85],
        ]) {
          bx(0.06, 1.4, 0.06, u, 1.4, v, 0x3a3f42);
          bx(0.22, 0.46, 0.46, u * 1.05, 0.25, v, 0x1c1f21);
        }
        bx(0.5, 0.9, 0.4, 0.28, 1.2, 1.1, 0xb3261e);
      }
    }
    // granite: outcrops where the ground is dry and rough
    {
      const S = [];
      for (let x = B.x0 + 8; x < B.x1 - 8; x += 9)
        for (let z = B.z0 + 8; z < B.z1 - 8; z += 9) {
          const k = hsh(x * 1.7, z * 0.9),
            X = x + k * 8,
            d = -(z + hsh(z, x) * 8),
            v = noi(X * 0.021 + 5, d * 0.021 + turn);
          if (k > 0.16 + v * 0.34) continue;
          const c = sd(X, d);
          if (Math.min(c.f, c.g, c.r) < 9 || c.b < 6 || road(X, d) < 2) continue;
          if (Object.values(def.TEES).some(t => Math.hypot(X - t[0], d - t[1]) < 13)) continue;
          if (solids.some(o => Math.hypot(X - o.x, -d - o.z) < o.b + 5)) continue;
          for (let i = 0; i < 1 + (((k * 40) | 0) % 3); i++) {
            const a = i * 2.3 + k * 9,
              r = 0.5 + 1.5 * hsh(X + i, d) ** 2;
            S.push([X + Math.cos(a) * i * 1.5, d + Math.sin(a) * i * 1.5, r]);
          }
        }
      const m = new THREE.InstancedMesh(rockG, rockM, Math.max(1, S.length)),
        M = new THREE.Matrix4(),
        Q = new THREE.Quaternion(),
        E = new THREE.Euler();
      m.count = S.length;
      S.forEach(([x, d, r], i) => {
        const y = H(x, -d) + r * 0.12;
        Q.setFromEuler(E.set(hsh(x, 1) * 0.5, hsh(x, 2) * 6, hsh(x, 3) * 0.5));
        m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, -d), Q, new THREE.Vector3(r * 1.25, r, r)));
        if (r > 0.8) rockP.push([x, y, -d, r * 0.95]);
      });
      m.frustumCulled = false;
      G.add(m);
    }
  }

  // ===== the tree sheet, painted for this course =====
  function sheet() {
    const c = document.createElement('canvas');
    c.width = c.height = 2048;
    const x = c.getContext('2d');
    let s = 41;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.scale(2, 2);
    const leaf = (X, Y, w, h, a, f) => {
        x.save();
        x.translate(X, Y);
        x.rotate(a);
        x.fillStyle = f;
        x.beginPath();
        x.moveTo(-w, 0);
        x.bezierCurveTo(-w * 0.6, -h * 1.3, w * 0.5, -h * 1.1, w * 1.2, h * 0.2);
        x.bezierCurveTo(w * 0.3, h * 0.9, -w * 0.6, h * 1.1, -w, 0);
        x.fill();
        x.restore();
      },
      limb = (P, w, col) => {
        for (const [dx, k, f] of [
          [0, 1, col[0]],
          [-w * 0.2, 0.42, col[1]],
        ]) {
          x.strokeStyle = f;
          x.lineCap = 'round';
          x.lineWidth = w * k;
          x.beginPath();
          x.moveTo(P[0] + dx, P[1]);
          x.quadraticCurveTo(P[2] + dx, P[3], P[4] + dx, P[5]);
          x.stroke();
        }
      },
      // a crown is a pile of rounded clumps, dark underneath and lit on top
      crown = (L, T, z, thin = 1) => {
        for (let k = 0; k < T.length; k++)
          for (const [cx, cy, rx, ry] of L) {
            const n = ((rx * ry) / 26) * [1.5, 1.25, 0.9, 0.5][k] * thin;
            for (let i = 0; i < n; i++) {
              const a = rnd() * 6.283,
                q = Math.sqrt(rnd()),
                X = cx + Math.cos(a) * q * rx,
                Y = cy + Math.sin(a) * q * ry,
                up = (cy - Y) / ry + ((cx - X) / rx) * 0.35;
              if (k && up < [0, -0.35, 0.05, 0.42][k] + (rnd() - 0.5) * 0.5) continue;
              leaf(X, Y, z * (0.7 + rnd() * 0.7), z * (0.42 + rnd() * 0.2), rnd() * 6.283, T[k]);
            }
          }
      };
    const BARK = ['#4c4038', '#7d6d5e'];
    // 0 live oak: low, broad and dark
    limb([128, 512, 124, 440, 122, 372], 24, BARK);
    for (const [a, b] of [
      [50, 330],
      [204, 326],
      [96, 280],
      [168, 276],
    ])
      limb([124, 420, (124 + a) / 2, 372, a, b], 10, BARK);
    crown(
      [
        [66, 330, 60, 84],
        [190, 328, 60, 86],
        [128, 250, 84, 92],
        [84, 262, 60, 70],
        [176, 258, 62, 72],
        [128, 350, 94, 66],
      ],
      ['#1d2f22', '#33502f', '#547340', '#8a9f5c'],
      8.5,
    );
    // 1 blue oak: rounder, greyer, with a taller trunk and light coming through
    limb([384, 512, 380, 440, 384, 350], 18, ['#6b6157', '#a3978a']);
    for (const [a, b] of [
      [312, 280],
      [452, 276],
      [350, 220],
      [420, 214],
    ])
      limb([383, 412, (383 + a) / 2, 340, a, b], 8, ['#6b6157', '#a3978a']);
    crown(
      [
        [326, 280, 54, 66],
        [442, 276, 54, 68],
        [384, 196, 74, 84],
        [348, 214, 52, 60],
        [424, 208, 52, 62],
        [384, 300, 72, 52],
      ],
      ['#33453a', '#50695a', '#7b9177', '#aebd94'],
      7.5,
      0.88,
    );
    // 2 foothill pine: forked, open, blue-grey tufts
    limb([640, 512, 636, 380, 640, 210], 15, ['#4e4138', '#806c5c']);
    limb([638, 360, 610, 270, 590, 120], 10, ['#4e4138', '#806c5c']);
    limb([640, 330, 668, 260, 690, 150], 10, ['#4e4138', '#806c5c']);
    crown(
      [
        [590, 120, 46, 60],
        [690, 146, 46, 58],
        [640, 190, 50, 62],
        [566, 232, 40, 42],
        [716, 250, 40, 42],
        [606, 300, 40, 34],
        [672, 330, 42, 32],
        [636, 80, 34, 52],
      ],
      ['#34493f', '#547060', '#7f9a80', '#b4c49c'],
      9,
      0.55,
    );
    // 3 Italian cypress: one tall dark flame
    limb([896, 512, 896, 500, 896, 480], 12, BARK);
    for (let y = 30; y < 490; y += 15) {
      const w = 34 + 66 * Math.pow(Math.sin(Math.min(1, (y - 10) / 400) * 1.75), 0.8) * (y > 420 ? 0.86 : 1);
      crown([[896, y, w, 24]], ['#13261f', '#22402f', '#3b5c3c', '#64804c'], 8, 0.9);
    }
    // 4 cattails
    for (let i = 0; i < 70; i++) {
      const X = 14 + rnd() * 228,
        h = 170 + rnd() * 300,
        b = (rnd() - 0.5) * 60;
      x.strokeStyle = ['#7a7a3a', '#a89a4c', '#c9b566', '#5d6b34'][(rnd() * 4) | 0];
      x.lineWidth = 3 + rnd() * 3;
      x.beginPath();
      x.moveTo(X, 1024);
      x.quadraticCurveTo(X, 1024 - h * 0.6, X + b, 1024 - h);
      x.stroke();
      if (i % 5 == 0) {
        x.fillStyle = '#5a3520';
        x.fillRect(X + b * 0.86 - 5, 1024 - h * 0.98, 10, 40);
      }
    }
    // 5 the green oaks that stand with their feet in the water
    limb([384, 1024, 380, 960, 382, 880], 20, BARK);
    crown(
      [
        [318, 850, 56, 84],
        [450, 846, 56, 86],
        [384, 730, 74, 100],
        [340, 770, 56, 74],
        [430, 764, 56, 76],
        [384, 880, 84, 66],
      ],
      ['#1c3a22', '#34602f', '#5b8a3f', '#9ab85c'],
      8,
    );
    // 6 brush: manzanita and young oaks, down to the ground
    crown(
      [
        [580, 940, 56, 76],
        [700, 936, 58, 80],
        [640, 880, 74, 88],
        [640, 960, 100, 56],
      ],
      ['#2c3f2c', '#48603c', '#73844c', '#a8a868'],
      9,
    );
    return c;
  }
  return { HOLES, MOOD, trees, ways, build, sheet };
};
