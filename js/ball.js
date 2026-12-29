// Driftwood: The ball in motion: bounce, roll, trees, rock, water, drops, mulligans and holing out.
'use strict';

// ===== ball step =====
const FRICTION = {
  deck: 2.6,
  green: TUNE.green,
  fringe: 1.6,
  fairway: 2.5,
  tee: 2.5,
  rough: 6.5,
  'deep rough': 11,
  corn: 15,
  patch: 8,
  snow: 19,
  ice: 0.95,
  path: 1.1,
  bunker: 15,
}; // rolling friction
const BOUNCE = {
  deck: [0.56, 0.74],
  green: [0.3, 0.66],
  fringe: [0.32, 0.62],
  tee: [0.34, 0.7],
  fairway: [0.36, 0.72],
  rough: [0.2, 0.48],
  'deep rough': [0.12, 0.3],
  corn: [0.06, 0.16],
  snow: [0.03, 0.12],
  ice: [0.4, 0.86],
  path: [0.6, 0.84],
  patch: [0.18, 0.42],
  bunker: [0.05, 0.16],
}; // bounce, speed kept
function step(dt) {
  const b = ball,
    p = b.p,
    v = b.v;
  shot.t += dt;
  if (!((shot.rn = (shot.rn | 0) + 1) & 3)) (shot.rec = shot.rec || []).push([shot.t, p.x, p.y, p.z]);
  if (b.st == 'air') {
    if (W.def.swirl) gustAt(shot.T0 + shot.t, gust, shot.gk);
    v.addScaledVector(airForce(v, gust, b.rpm, b.tilt, p.y - shot.from.y), dt);
    p.addScaledVector(v, dt);
    b.rpm *= 1 - dt * 0.04;
    shot.apex = Math.max(shot.apex, p.y - shot.from.y);
    if (hoop && !shot.ring) {
      const n = hoop.n,
        b_ = (p.x - hoop.c.x) * n.x + (p.z - hoop.c.z) * n.z,
        a_ = b_ - (v.x * n.x + v.z * n.z) * dt;
      if (a_ < 0 && b_ >= 0) {
        const u = (p.x - hoop.c.x) * -n.z + (p.z - hoop.c.z) * n.x,
          w = p.y - hoop.c.y;
        if ((u / hoop.R) ** 2 + (w / hoop.V) ** 2 < 1 && (!hoop.arch || w > -1)) {
          shot.ring = 1;
          shot.tg = shot.t;
          shot.hc = hoop;
          SND.win(1);
          buzz(18);
          msg('Through it!', 1100);
          burst(p.x, p.y, p.z, 50, 3.4, PARTY_COLORS);
        }
      }
    }
    if (W.def.arch && !save.k.arch)
      for (const a of W.def.arch.slice(0, 1)) {
        const nx = Math.sin(a[5]),
          nz = -Math.cos(a[5]),
          b_ = (p.x - a[0]) * nx + (p.z + a[1]) * nz,
          q_ = b_ - (v.x * nx + v.z * nz) * dt;
        if (q_ * b_ <= 0 && q_ != b_) {
          const u = (p.x - a[0]) * -nz + (p.z + a[1]) * nx,
            k = p.y - W.hAt(a[0], -a[1]);
          if (k > 0 && (u / (a[2] - a[4] * 0.6)) ** 2 + (k / (a[3] - a[4] * 0.6)) ** 2 < 1) feat('arch');
        }
      }
    if (W.def.farm) farmAir(p, v, b, dt);
    else if (W.solids.length && hitWall(p, v, b, dt) && (shot.wc = (shot.wc | 0) + 1) > 200 && v.length() < 4)
      return ballAtRest();
    if (!shot.pole && p.y < hole.pin.y + 2.5 && p.y > hole.pin.y) {
      const L = v.x * v.x + v.z * v.z,
        ex = hole.pin.x - p.x,
        ez = hole.pin.z - p.z,
        u = clamp(-(ex * v.x + ez * v.z) / (L || 1), 0, dt),
        qx = ex + v.x * u,
        qz = ez + v.z * u;
      if (qx * qx + qz * qz < 0.0018 && shot.t > 0.05) {
        shot.pole = 1;
        shot.tg = shot.t;
        p.x = hole.pin.x - qx - Math.sign(v.x) * 0.03;
        p.z = hole.pin.z - qz - Math.sign(v.z) * 0.03;
        v.x *= -0.16;
        v.z *= -0.16;
        v.y *= 0.55;
        b.rpm *= 0.2;
        shot.vp = Math.sqrt(L);
        pinShake = 0.03 + 0.07 * clamp(shot.vp / 18, 0, 1);
        SND.pole(shot.vp);
        buzz(22);
        msg('Off the pin!', 1000);
      }
    }
    if (shot.t > 0.05)
      for (const k of W.rocks) {
        const dx = p.x - k[0],
          dy = p.y - k[1],
          dz = p.z - k[2],
          q = dx * dx + dy * dy + dz * dz,
          R = k[3] * 1.02;
        if (q < R * R) {
          const L = Math.sqrt(q) || 1,
            vn = (v.x * dx + v.y * dy + v.z * dz) / L;
          p.set(k[0] + (dx / L) * R, k[1] + (dy / L) * R, k[2] + (dz / L) * R);
          if (vn < 0) {
            v.x -= (dx / L) * vn * 1.5;
            v.y -= (dy / L) * vn * 1.5;
            v.z -= (dz / L) * vn * 1.5;
            v.multiplyScalar(0.55);
            b.rpm *= 0.3;
            if (k[4]) hitCrop(k[4], p);
            else {
              SND.rock(1);
              hole.rk = 1;
              if (!shot.rock) msg('Off the rock', 900);
              spray(p, 24, 3, 2.6, 6.283, 0, RED_DIRT, 0.1, { t: 0.9 });
              puff(p, 6, 0.9, RED_DIRT, 0.5);
              shot.rock = 1;
            }
          }
          break;
        }
      }
    const cell = W.cells.get(W.ck(p.x, p.z));
    if (cell && shot.t > 0.05)
      for (const t of cell) {
        if (shot.trees.has(t)) continue;
        const h = (p.y - t.y) / t.h;
        if (h < 0 || h > 0.97) continue;
        const q = Math.hypot(p.x - t.x, p.z - t.z),
          r =
            t.ty > 29
              ? t.ty == 34
                ? 0
                : t.ty == 33 || t.ty == 36
                  ? t.r
                  : h < 0.26
                    ? 0.35
                    : t.r * Math.sqrt(Math.max(0.1, 1 - Math.pow((h - 0.55) / 0.5, 2)))
              : t.ty > 19
                ? t.ty == 26
                  ? t.r
                  : h < 0.26
                    ? 0.35
                    : t.r * (1.15 - h * 0.6)
                : t.ty > 9
                  ? [10, 11, 17].includes(t.ty)
                    ? t.r
                    : t.ty == 16
                      ? h > 0.68
                        ? t.r
                        : 0.35
                      : h < 0.3
                        ? 0.4
                        : t.r * 0.8
                  : t.ty == 3
                    ? t.r * (h < 0.3 ? 0.1 : 0.85)
                    : h < 0.08
                      ? 0.3
                      : t.r * (1 - h) * 0.8;
        if (q < r) {
          shot.trees.add(t);
          if (Math.random() < (hole.dif == 'casual' ? 0.55 : 0.8)) {
            v.multiplyScalar(0.12 + Math.random() * 0.4);
            v.x += gauss() * 4;
            v.z += gauss() * 4;
            v.y = Math.min(v.y, 2);
            b.rpm *= 0.2;
            SND.tree();
            shot.tree = true;
            leaves(p, t);
          }
        }
      }
    const g = W.hAt(p.x, p.z);
    const under = W.wet(p.x, p.z, g);
    if (under && p.y < W.WL) return inWater();
    if (!under && p.y <= g + BALL_R) {
      const l = W.lie(p.x, p.z);
      p.y = g + BALL_R;
      if (shot.carry == null) shot.carry = Math.hypot(p.x - shot.from.x, p.z - shot.from.z);
      if (l == 'ob') return outOfBounds();
      if (l == 'water') return inWater();
      const gr = W.grad(p.x, p.z),
        n = new V3(-gr[0], 1, -gr[1]).normalize(),
        vn = v.dot(n);
      if (vn >= 0) return;
      const B = BOUNCE[l] || BOUNCE.rough;
      W.def.dry && l == 'deep rough' && n.y < 0.82 ? SND.rock(clamp(-vn / 20, 0.2, 1)) : SND.land(l, clamp(-vn / 22, 0.1, 1));
      (shot.ev = shot.ev || []).push([shot.t, 'land', l, clamp(-vn / 22, 0.1, 1)]);
      thud(l, -vn, p, v);
      const vt = v.clone().addScaledVector(n, -vn),
        sp = vt.length(),
        steep = clamp(-vn / (sp + 0.1), 0, 1.5);
      vt.multiplyScalar(
        (B[1] + (l == 'fairway' && shot.want > 160 ? 0.05 : 0)) * (1 - steep * 0.22) * (shot.ro > 1 ? 1.12 - shot.ro * 0.14 : 1),
      );
      if (sp > 0.1) {
        const bk =
          b.rpm *
          (l == 'green' ? 0.00052 : l == 'fringe' || l == 'fairway' ? 0.0003 : 0.00006) *
          clamp(-vn / 14, 0, 1) *
          Math.max(0, Math.cos(b.tilt));
        vt.addScaledVector(v.clone().setY(0).normalize(), -bk);
      }
      if (shot.spin && shot.b < 3) {
        const q = shot.spin,
          k = q.k * (shot.b ? 0.45 : 1) * ({ green: 1, fringe: 0.95, fairway: 0.85, tee: 0.85 }[l] || 0.35),
          u = Math.hypot(v.x, v.z) || 1,
          dx = v.x / u,
          dz = v.z / u,
          fw = q.y * (q.y < 0 ? 2.6 : 3.4);
        vt.x += (dx * fw - dz * q.x * 3) * k;
        vt.z += (dz * fw + dx * q.x * 3) * k;
        if (q.y < -0.3) b.rpm *= 1.25;
        else if (q.y > 0.3) b.rpm *= 0.3;
        shot.b++;
        if (shot.b == 1) SND.grab();
      }
      b.rpm *= 0.45;
      const e = B[0] * clamp(1.15 + vn * 0.012, 0.55, 1) * shot.bk.bo;
      v.copy(vt).addScaledVector(n, -vn * e);
      if (Math.hypot(hole.pin.x - p.x, hole.pin.z - p.z) < 0.09 * (hole.cupx || 1) && sp < 9) return holed();
      if (-vn * e < 0.85) {
        b.st = 'roll';
        v.addScaledVector(n, vn * e);
      }
      b.tilt *= 0.3;
    }
    if (shot.t > 25) ballAtRest();
  } else if (b.st == 'roll') {
    const l = W.lie(p.x, p.z);
    if (l == 'water') return inWater();
    if (l == 'ob') return outOfBounds();
    const g = W.grad(p.x, p.z),
      s = Math.hypot(v.x, v.z),
      f =
        (FRICTION[l] || 6) *
        b.fric *
        (l == 'fairway' && shot.want > 160 ? 0.6 : 1) *
        (shot.k == 'putter' ? 1 : shot.bk.ro * (shot.ro || 1)),
      sl = l == 'green' ? DIFF[hole.dif].sl : 1,
      gx = -g[0] * GRAVITY * 0.714 * sl,
      gz = -g[1] * GRAVITY * 0.714 * sl;
    b.slow = s < 0.12 ? (b.slow || 0) + dt : 0;
    if (b.slow > 0.7 || (s < 0.07 && Math.hypot(gx, gz) < f * 1.02) || shot.t > 40) return ballAtRest();
    if (s > 1e-4) {
      const q = Math.min(f * dt, s) / s;
      v.x -= v.x * q;
      v.z -= v.z * q;
    }
    v.x += gx * dt;
    v.z += gz * dt;
    p.x += v.x * dt;
    p.z += v.z * dt;
    if (W.solids.length) hitWall(p, v, b, dt, 1);
    for (const k of W.rocks) {
      const dx = p.x - k[0],
        dz = p.z - k[2],
        dy = p.y - k[1],
        R2_ = (k[3] * 1.02) ** 2 - dy * dy,
        q = dx * dx + dz * dz;
      if (R2_ > 0 && q < R2_) {
        const L = Math.sqrt(q) || 1,
          R_ = Math.sqrt(R2_),
          vn = (v.x * dx + v.z * dz) / L;
        p.x = k[0] + (dx / L) * R_;
        p.z = k[2] + (dz / L) * R_;
        if (vn < 0) {
          v.x -= (dx / L) * vn * 1.4;
          v.z -= (dz / L) * vn * 1.4;
          v.x *= 0.6;
          v.z *= 0.6;
        }
      }
    }
    const h = W.hAt(p.x, p.z) + BALL_R;
    if (W.def.walks && h - p.y > 0.3 && W.deck(p.x, p.z) != null) {
      p.x -= v.x * dt * 2;
      p.z -= v.z * dt * 2;
      v.multiplyScalar(-0.25);
      return;
    }
    if (p.y - h > 0.12 && s > 3) {
      b.st = 'air';
      v.y = 0;
      return;
    }
    p.y = h;
    v.y = 0;
    const dx = hole.pin.x - p.x,
      dz = hole.pin.z - p.z,
      q = Math.hypot(dx, dz),
      cr = DIFF[hole.dif].cup * (hole.cupx || 1) * shot.bk.cup * (shot.k == 'putter' ? 1 + clubStats('putter').f * 0.014 : 1);
    if (q < cr) {
      const vm = 2.95 * Math.sqrt(1 - (q / cr) ** 2 * 0.85);
      if (s < vm) {
        setHelped(Math.abs(dx * v.z - dz * v.x) / (s || 1), s, cr);
        return holed();
      }
      if (!shot.lip && q < cr * 0.8) {
        shot.lip = true;
        v.multiplyScalar(0.62);
        const c = Math.sign(dx * v.z - dz * v.x) || 1;
        v.applyAxisAngle(new V3(0, 1, 0), c * 0.5);
        SND.lip(clamp(s / 4, 0.2, 1));
        pinShake = 0.02;
        buzz(14);
        msg('Lipped out');
      }
    }
  }
  if (W.hAt(p.x, p.z) > W.WL + 0.4 && W.sd(p.x, p.z).r > 3) shot.safe.copy(p);
}
// did the ball only drop because a full set widens the cup? Then the set gets the credit
function setHelped(miss, s, cr) {
  const l = fullSet(),
    k = l && SETS[l].cup;
  if (!k || shot.k != 'putter') return;
  const c = cr / k;
  if (miss < c && s < 2.95 * Math.sqrt(1 - (miss / c) ** 2 * 0.85)) return;
  toast(clubPic('putter', l), `${LINES[l].n} set`, 'The wider cup caught that one');
}
const leafColors = ty =>
  ty > 29
    ? [
        [0.2, 0.31, 0.19],
        [0.55, 0.64, 0.38],
      ]
    : ty > 19
      ? ty == 22 || ty == 23
        ? [
            [0.62, 0.2, 0.08],
            [0.96, 0.56, 0.22],
          ]
        : ty == 27
          ? [
              [0.08, 0.16, 0.13],
              [0.3, 0.42, 0.26],
            ]
          : [
              [0.6, 0.42, 0.12],
              [0.95, 0.78, 0.34],
            ]
      : ty == 3 || ty == 13 || ty == 15
        ? [
            [0.62, 0.36, 0.1],
            [0.95, 0.72, 0.26],
          ]
        : ty == 6
          ? [
              [0.7, 0.6, 0.2],
              [0.95, 0.85, 0.4],
            ]
          : ty == 7
            ? [
                [0.3, 0.25, 0.2],
                [0.52, 0.45, 0.36],
              ]
            : [
                [0.1, 0.24, 0.14],
                [0.38, 0.52, 0.24],
              ];
// ===== the farm: standing corn grabs the ball, walls and roofs turn it away =====
const STRAW = [
    [0.62, 0.46, 0.16],
    [0.95, 0.8, 0.42],
  ],
  PUMPKIN = [
    [0.8, 0.32, 0.06],
    [0.98, 0.62, 0.2],
  ],
  POWDER = [
    [0.8, 0.86, 0.95],
    [1, 1, 1],
  ],
  SPLINTER = [
    [0.4, 0.13, 0.1],
    [0.78, 0.34, 0.24],
  ];
function hitCrop(k, p) {
  const c = k == 'bale' ? STRAW : k == 'snowman' ? POWDER : PUMPKIN;
  spray(p, 26, 2.6, 2.8, 6.283, 0, c, 0.09, { t: 0.9 });
  noise(k == 'bale' ? 700 : 420, 0.8, 0.5, 0.12, 'lowpass');
  if (k == 'pumpkin') tone(150, 0.4, 0.1, 'sine', 0, 90);
  buzz(14);
  if (!shot.crop) msg(k == 'bale' ? 'Off the hay' : k == 'snowman' ? 'Sorry, snowman' : 'Off a pumpkin', 900);
  shot.crop = 1;
}
const WALL_NAME = {
  barn: 'barn',
  silo: 'silo',
  bridge: 'bridge',
  haunt: 'haunted house',
  car: 'car',
  lodge: 'lodge',
  pole: 'lift tower',
  house: 'house',
  club: 'clubhouse',
};
function hitWall(p, v, b, dt, roll) {
  const q = W.hitSolid(W.solids, p.x, p.y, p.z);
  if (!q) return false;
  const [nx, ny, nz] = q.n,
    vn = v.x * nx + v.y * ny + v.z * nz;
  p.x += nx * (q.d + 0.01);
  p.y += ny * (q.d + 0.01);
  p.z += nz * (q.d + 0.01);
  if (vn >= 0) return true;
  const e = roll ? 1.35 : 1.42;
  v.x -= nx * vn * e;
  v.y -= ny * vn * e;
  v.z -= nz * vn * e;
  if (vn < -1.5) {
    const f = clamp(-vn / 30, 0.1, 1);
    v.multiplyScalar(0.74);
    b.rpm *= 0.35;
    if (q.o.k == 'silo' || q.o.k == 'pole') {
      tone(330, 0.5 * f, 0.5, 'triangle', 0, 300);
      tone(905, 0.3 * f, 0.36, 'triangle');
    } else tone(190, 0.5 * f, 0.09, 'triangle', 0, 120);
    noise(900, 1, 0.5 * f, 0.07);
    buzz(16);
    spray(p, 6 + Math.round(20 * f), 2.4, 2.4, 6.283, 0, SPLINTER, 0.08, { t: 0.8 });
    if (!shot.wall) msg(`Off the ${WALL_NAME[q.o.k]}`, 900);
    shot.wall = q.o.k;
  }
  return true;
}
function farmAir(p, v, b, dt) {
  if (W.solids.length) hitWall(p, v, b, dt);
  // through the covered bridge, not over it
  const o = W.def.bridge && W.solids.find(s => s.in);
  if (o && !shot.thru && Math.abs(p.x - o.x) < o.a - o.w && p.y - o.y0 < o.in && Math.abs(p.z - o.z) < 1.2) {
    shot.thru = 1;
    shot.tg = shot.t;
    msg('Through the bridge!', 1100);
    SND.win(1);
    buzz(18);
    feat('bridge');
  }
  if (p.y - W.hAt(p.x, p.z) < 2.6 && W.cornHere(p.x, p.z)) {
    const s = v.length();
    v.multiplyScalar(Math.exp(-dt * 7.5));
    if (!shot.corn && s > 6) {
      SND.tree();
      leaves(p, { ty: 20 });
      msg('Into the corn', 900);
      shot.corn = 1;
    }
  }
}
function leaves(p, t) {
  const C = leafColors(t.ty),
    sz = t.ty > 9 ? 0.13 : 0.22;
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.283,
      u = rand() * 2.6;
    addBit(
      p.x + (rand() - 0.5) * 0.9,
      p.y + (rand() - 0.4) * 0.9,
      p.z + (rand() - 0.5) * 0.9,
      Math.sin(a) * u,
      rand() * 1.6,
      Math.cos(a) * u,
      1.5 + rand() * 1.3,
      sz * (0.6 + rand() * 0.8),
      mixColor(C[0], C[1], rand()),
      2.6,
      1.6,
    );
  }
}
function ballAtRest() {
  ball.slow = 0;
  // never left inside a building
  for (let i = 0; i < 80; i++) {
    const p = ball.p,
      q = W.hitSolid(W.solids, p.x, W.hAt(p.x, p.z) + 0.1, p.z);
    if (!q || ['bridge', 'gate'].includes(q.o.k)) break;
    const dx = p.x - q.o.x,
      dz = p.z - q.o.z,
      L = Math.hypot(dx, dz) || 1;
    p.x += (dx / L) * 0.5;
    p.z += (dz / L) * 0.5;
    p.y = W.hAt(p.x, p.z) + BALL_R;
  }
  ball.st = 'rest';
  ball.lie = W.lie(ball.p.x, ball.p.z);
  if (hole.n == 1 && W.par > 3) hole.fir = ['fairway', 'green', 'fringe'].includes(ball.lie);
  if (ball.lie == 'green' && hole.n <= W.par - 2) hole.gir = true;
  shotDone();
}
// a ball in the water or out of bounds is gone. The last one puts you back on Course balls
function loseBall() {
  const b = ballKind();
  if (b == 'std') return '';
  if (lastShot) lastShot.lost = b;
  save.sl = { ...save.sl, [b]: save.sl[b] - 1 };
  const n = save.sl[b];
  if (!n) round.bk = 'std';
  saveGame();
  return n
    ? ` That was a ${KIND[b].n} ball, ${n} left.`
    : ` That was your last ${KIND[b].n} ball, so you're on Course balls now.`;
}
// one mulligan for every three holes: the last shot never happened
let lastShot = null;
const mulligansLeft = () => (round ? Math.max(1, Math.round(round.list.length / 3)) - (round.mu | 0) : 0),
  canMulligan = () => !eventKind() && !!lastShot && lastShot.h === hole && mulligansLeft() > 0 && ball.st != 'in';
const rememberShot = () => {
  lastShot = {
    h: hole,
    b: ball.p.toArray(),
    lie: ball.lie,
    o: {
      n: hole.n,
      putts: hole.putts,
      fir: hole.fir,
      gir: hole.gir,
      long: hole.long,
      sand: hole.sand,
      rk: hole.rk,
      corn: hole.corn,
      skate: hole.skate,
    },
  };
};
function mulligan() {
  if (!canMulligan()) return;
  const l = lastShot;
  round.mu = (round.mu | 0) + 1;
  Object.assign(hole, l.o);
  if (l.lost) {
    save.sl = { ...save.sl, [l.lost]: (save.sl[l.lost] | 0) + 1 };
    round.bk = l.lost;
  }
  ball.p.fromArray(l.b);
  ball.lie = l.lie;
  lastShot = null;
  setup();
  const n = mulligansLeft();
  msg('Mulligan', 1200);
  if (!n) tip('That was your last one this round.');
}
// a slip of the thumb can't restart or quit: these want a short hold. A keyboard press works straight away
function holdButton(id, f) {
  const b = $(id);
  let t = 0,
    at = 0;
  const off = () => {
      clearTimeout(t);
      at = 0;
      b.classList.remove('hd');
    },
    hit = () => {
      off();
      buzz(14);
      f();
    };
  b.addEventListener('pointerdown', e => {
    if (b.disabled) return;
    off();
    at = e.timeStamp;
    b.classList.add('hd');
    t = setTimeout(hit, 600);
  });
  // a quick tap gets told what to do instead of nothing
  let said = 0;
  b.addEventListener('pointerup', e => {
    if (at && e.timeStamp - at >= 590) return hit();
    if (at) {
      b.classList.add('keep');
      clearTimeout(said);
      said = setTimeout(() => b.classList.remove('keep'), 1400);
    }
    off();
  });
  for (const e of ['pointercancel', 'pointerleave']) b.addEventListener(e, off);
  b.onclick = e => {
    if (!e.detail) f();
  };
}
const afterShot = (f, ms) => {
  const s = shot,
    h = hole;
  setTimeout(() => {
    if (shot === s && hole === h && mode == 'fly') f();
  }, ms);
};
function inWater() {
  SND.splash();
  if (shot.carry == null) shot.carry = Math.hypot(ball.p.x - shot.from.x, ball.p.z - shot.from.z);
  if (hole.n == 1) hole.fir = false;
  hole.n++;
  const go = W.def.drop,
    wn = (W.def.wet || 'River').toLowerCase();
  shot.pen = go
    ? 'Into the gorge. One penalty stroke, dropped on the green side.'
    : `In the ${wn}. One penalty stroke, dropped where it last crossed land.`;
  shot.pen += loseBall();
  splash();
  msg(go ? 'Into the gorge' : W.def.sea ? 'Lost to the sea' : 'Splash', 2000);
  ball.st = 'wet';
  if (eventKind() == 'pin') return afterShot(() => shotDone(), 900);
  const q = dropAt();
  hole.alt = q.p.distanceTo(shot.from) > 2 ? { b: shot.from.toArray(), lie: shot.lie } : null;
  savePenalty(q);
  afterShot(() => {
    ball.p.copy(q.p);
    ball.lie = q.lie;
    ball.st = 'rest';
    shotDone();
  }, 1100);
}
// where the next ball goes after water: a fixed spot on the gorge, otherwise back from where it crossed
function dropAt() {
  let q;
  if (W.def.drop) q = new V3(W.def.drop[0], 0, -W.def.drop[1]);
  else {
    const back = shot.from.clone().sub(shot.safe).setY(0),
      L = back.length();
    back.normalize();
    q = shot.safe.clone();
    const ok = (x, z) => {
      const l = W.lie(x, z);
      return (
        l != 'water' &&
        l != 'ob' &&
        l != 'bunker' &&
        W.sd(x, z).r > (W.def.gorge ? 8.5 : 4) &&
        Math.hypot(...W.grad(x, z)) < 0.25 &&
        !W.hitSolid(W.solids, x, W.hAt(x, z) + 0.1, z) &&
        !(W.cells.get(W.ck(x, z)) || []).some(t => Math.hypot(t.x - x, t.z - z) < 2)
      );
    };
    // the nearest good spot by the crossing first, only then the long walk back
    let hit = false;
    const far = (x, z) => Math.hypot(x - hole.pin.x, z - hole.pin.z),
      f0 = far(shot.safe.x, shot.safe.z) - 1;
    for (let r = 0; r <= 14 && !hit; r += 2)
      for (let a = 0; a < (r ? 12 : 1) && !hit; a++) {
        const x = shot.safe.x + Math.cos(a * 0.5236) * r,
          z = shot.safe.z + Math.sin(a * 0.5236) * r;
        // and never closer to the hole than where it went in
        if (far(x, z) >= f0 && ok(x, z)) (q.set(x, 0, z), (hit = true));
      }
    if (!hit)
      for (let i = 0; ; i++) {
        if (ok(q.x, q.z)) break;
        if (i >= L) {
          q.copy(shot.from);
          break;
        }
        q.add(back);
      }
  }
  q.y = W.hAt(q.x, q.z) + BALL_R;
  return { p: q, lie: W.lie(q.x, q.z) };
}
const savePenalty = q => {
  if (!canSave() || mode != 'fly') return;
  keepRound({ b: q.p.toArray().map(v => +v.toFixed(3)) });
  savedRound().H.n = hole.n;
  saveGame();
};
function outOfBounds() {
  if (hole.n == 1) hole.fir = false;
  hole.n++;
  if (shot.carry == null) shot.carry = 0;
  shot.pen = 'Out of bounds. One penalty stroke, replay from the same spot.' + loseBall();
  msg('Out of bounds', 2000);
  ball.st = 'wet';
  savePenalty({ p: shot.from });
  afterShot(() => {
    ball.p.copy(shot.from);
    ball.lie = shot.lie;
    ball.st = 'rest';
    shotDone();
  }, 1100);
}
const scoreName = d =>
  ({ '-4': 'Condor', '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' })[d] || `+${d}`;
const nextHole = () =>
  round && (round.all || inTrailRound() || inEvent()) ? round.list[round.sc.length + (round.all ? 0 : 1)] : null;
function holed() {
  if (shot.rec) shot.rec.push([shot.t, hole.pin.x, hole.pin.y, hole.pin.z]);
  const f0 = Math.hypot(shot.from.x - hole.pin.x, shot.from.z - hole.pin.z),
    pt = shot.k == 'putter',
    dy = eventKind(),
    q = hole.n - W.par;
  shot.vh = Math.hypot(ball.v.x, ball.v.z);
  startDrop(ball.v.x, ball.v.z);
  ball.st = 'in';
  mode = 'done';
  pinShake = Math.max(pinShake, 0.012);
  const dl = lessMotion.matches ? 150 : 850;
  if (pt && f0 >= 1) save.k.lputt = Math.max(save.k.lputt | 0, Math.round(f0 * 3));
  if (!pt) save.k.hout = Math.max(save.k.hout | 0, Math.round(f0));
  if (pt && f0 * 3 >= 30) feat('long');
  if (pt && f0 * 3 >= 20) tally('putt');
  if (!pt && f0 >= 100) tally('near');
  if (!pt && shot.lie != 'green') feat('chip');
  if (!pt && f0 >= 100) feat('stick');
  if (!pt && shot.lie == 'tee' && W.par > 3) feat('far', Math.round(f0));
  if (W.n == 3 && hole.n == 1) feat('drive4');
  // how much of a show this deserves
  const lv =
      dy == 'putt'
        ? hole.n == 1 && f0 * 3 > 20 && !round.ch
          ? 1
          : 0
        : dy == 'pin'
          ? 3
          : hole.n == 1 || q <= -3
            ? 3
            : q == -2
              ? 2
              : q == -1 || (pt && f0 * 3 >= 30) || !pt
                ? 1
                : 0,
    t =
      dy == 'putt'
        ? hole.n == 1
          ? 'One putt!'
          : `${hole.n} putts`
        : dy == 'pin'
          ? 'Holed it!'
          : hole.n == 1
            ? 'Hole in one!'
            : scoreName(q);
  if (!dy) hole.rec = scoreHole();
  // in an event or a trail round the score is counted on the next screen, so note that this one is in
  if (inEvent() || inTrailRound()) holedNote();
  else if (!hole.cupx) {
    if (hole.n == 1 && shot.lie == 'tee') feat('ace');
    if ((dy == 'twist' || dy == 'tour') && q < 0) {
      if (q < -1) feat('eagle');
      save.k.bird = (save.k.bird | 0) + 1;
      const w = checkGoals();
      if (w.length) pendingWins = [...pendingWins, ...w];
      saveGame();
    }
  }
  W.prep(nextHole());
  const h = hole;
  setTimeout(() => {
    if (hole !== h || mode != 'done') return;
    if (round && round.ch && dy == 'putt') msg(round.ch.t == 'total' ? t : 'Holed it!', 1200);
    else if (lv) cheer(lv, t, pt ? `${Math.round(f0 * 3)} ft putt` : `Holed from ${Math.round(f0)} yds`);
    else msg(t + (q <= 0 && !dy ? '!' : ''), 1500);
  }, dl);
  setTimeout(
    () => {
      if (hole === h && mode == 'done')
        replay(() => (dy == 'pin' ? (round.ch ? challengeStep(judgeShot()[0]) : dailyDone(0)) : showResult()));
    },
    [dy == 'putt' ? 700 : 1400, 2300, 4200, 6200][lv] + dl,
  );
}
