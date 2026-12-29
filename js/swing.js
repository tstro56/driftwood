// Driftwood: The full swing, the putting slingshot, and what a hit does to the ball.
'use strict';

// ===== the swing =====
// Going back, your thumb is the hands. Coming down it is a throw: how hard you flick sets the force, then the club's own
// weight does the rest. The hands speed up, the head stays back, the wrists release late and it carries on to a finish.
let hitStop = 0,
  kick = 0;
function start(y = 0) {
  const k = clubNow().k,
    full = (k == 'putter' ? TUNE.pull : TUNE.full) * VH;
  overhead = false;
  swing = {
    put: k == 'putter',
    a0: aim,
    f: 0,
    fx: 0,
    pf: 0,
    tv: 0,
    dm: 0,
    s: 0,
    v: 0,
    h: 0,
    hv: 0,
    l: 0,
    pk: 0,
    top: 0,
    lt: 0,
    li: 0,
    w2: TUNE.flex[k],
    u: 0,
    lean: 0,
    fin: -1,
    down: false,
    s0: 1,
    on: true,
    go: false,
    ease: false,
    hit: false,
    t: 0,
    hist: [],
    d0: null,
    d1: null,
    lo: 9,
    hs: k == 'putter' ? clamp(VH - y - 26, full * 0.45, full) : clamp(VH - y - 26, full * 0.62, full),
  };
  mode = 'swing';
  $('coach').className = '';
  $('hud').classList.remove('tA');
  W.U.uZone.value.w = 0;
  $('zoneL').hidden = true;
  tip('');
  $('hud').classList.add('swg');
}
function cancel(why) {
  if (swing.put) aim = swing.a0;
  if (!swing.hit) swing.down = false;
  swing.on = false;
  swing.ease = true;
  if (why) {
    msg(why, 1300);
    SND.no();
  }
}
const swingOver = () => {
  swing = null;
  mode = 'aim';
  $('hud').classList.remove('swg');
  WHOOSH.set(0, 0);
  hud();
  coach();
};
function stepSwing(dt) {
  if (swing.put) return stepPutt(dt);
  const w2 = swing.w2,
    s0 = swing.s,
    l0 = swing.l;
  swing.t += dt;
  if (swing.ease) {
    swing.f -= swing.f * Math.min(1, dt * 9);
    swing.fx -= swing.fx * Math.min(1, dt * 9);
  }
  swing.tv += ((swing.pf - swing.f) / dt - swing.tv) * Math.min(1, dt / 0.02);
  swing.pf = swing.f;
  if (!swing.ease && !swing.hit) {
    if (!swing.down && swing.f > swing.top) {
      swing.top = swing.f;
      swing.lt = swing.fx;
      swing.d0 = swing.d1 = null;
      swing.lo = 9;
    } else if (swing.f < swing.top * 0.88) {
      if (!swing.d0) swing.d0 = { s: swing.f, l: swing.fx };
      else if (swing.f > -1.1) swing.d1 = { s: swing.f, l: swing.fx };
      if (swing.f > -0.05) swing.li = swing.fx;
      swing.lo = Math.min(swing.lo, swing.f);
    }
    if (!swing.down && swing.top > 0.1 && swing.f < swing.top - 0.06 && swing.tv > 1.2) {
      swing.down = true;
      swing.s0 = Math.max(0.12, swing.s);
      swing.v = -0.6;
    }
    if (!swing.down && swing.on && swing.top > 0.12 && swing.f > 0.06) {
      const win = TUNE.stall;
      swing.hist.push([swing.t, swing.f]);
      while (swing.hist.length > 2 && swing.t - swing.hist[1][0] >= win) swing.hist.shift();
      let a = 9,
        b = -9;
      for (const q of swing.hist) {
        a = Math.min(a, q[1]);
        b = Math.max(b, q[1]);
      }
      if (swing.t - swing.hist[0][0] >= win && b - a < 0.02) cancel('Keep it moving');
      else if (swing.f > swing.lo + 0.12) cancel('One smooth motion');
    }
  }
  if (swing.down && !swing.hit) swing.dm = Math.max(swing.dm, swing.tv);
  if (!swing.down) {
    const n = 10,
      h = dt / n;
    const w1 = swing.ease ? 14 : TUNE.heft[clubNow().k];
    for (let i = 1; i <= n; i++) {
      swing.v += (w1 * w1 * (swing.f - swing.s) - 2 * 0.92 * w1 * swing.v) * h;
      swing.s += swing.v * h;
      swing.l = mix(l0, swing.fx, i / n);
      swing.hv += (w2 * w2 * (swing.s - swing.h) - 2 * (swing.ease ? 1 : 0.4) * w2 * (swing.hv - swing.v * 0.6)) * h;
      swing.h += swing.hv * h;
      if (swing.h > swing.pk) swing.pk = swing.h;
    }
  } else if (!swing.hit) {
    // coming down: hands first, head last. u runs 0 to 1 over the downswing; a harder flick runs it faster, a heavier club slower
    const r = swing.dm / (TUNE.flick * (0.38 + 0.62 * Math.min(1, swing.pk)));
    if (!swing.u) {
      swing.u = 1e-6;
      swing.h0 = swing.h;
      swing.c0 = Math.max(0, swing.hv);
      swing.dt_ = 0;
      swing.s0 = swing.s;
      swing.owe = Math.max(0, swing.top - swing.h) * 0.92;
    }
    swing.dt_ += dt;
    const u0 = swing.u;
    swing.u +=
      dt / (TUNE.fall[clubNow().k] * mix(1.28, 0.86, clamp((r - 0.45) / 0.95, 0, 1)) * mix(0.8, 1, Math.min(1, swing.pk)));
    const u = Math.min(1, swing.u),
      hp = swing.h;
    const load = swing.c0 * swing.dt_ * Math.exp(-swing.dt_ / 0.035) * 0.8,
      top = swing.h0 + load * (1 - u) + swing.owe * sm(0, 0.3, u);
    if (top > swing.pk) swing.pk = Math.min(top, Math.max(swing.pk, swing.top + 0.05));
    swing.s = mix(swing.s0, -0.05, sm(0, 0.8, Math.pow(u, 1.12)));
    swing.h = top * (1 - Math.pow(clamp((u - 0.24) / 0.76, 0, 1), 2.25));
    swing.l += (swing.li * 0.5 - swing.l) * dt * 9;
    swing.hv = (swing.h - hp) / dt;
    swing.lean = Math.pow(u, 3);
    if (swing.u >= 1) {
      const a = swing.d0,
        b = swing.d1,
        ds = a && b ? a.s - b.s : 0;
      swing.hit = true;
      swing.h = 0;
      swing.hv = ((-2.96 * swing.pk) / TUNE.fall[clubNow().k]) * 0.92;
      swing.fin = -(0.3 + 0.7 * Math.min(1, swing.pk));
      swing.v = -7 * swing.pk;
      hitShot(swing.pk, r, ds > 0.08 ? b.l - a.l : 0, Math.max(0.08, ds));
    }
  } else {
    const n = 6,
      h = dt / n;
    swing.lean *= Math.exp(-dt * 9);
    // the finish: hands wrap and stop, the heavy head sails past them, sinks, then drifts back up
    for (let i = 0; i < n; i++) {
      swing.v += ((swing.fin - swing.s) * 900 - swing.v * 52) * h;
      swing.s += swing.v * h;
      const q = swing.h - swing.fin;
      swing.hv += (-q * (q > 0 ? 6 : 30) - 1.75 * Math.abs(swing.hv) * swing.hv - swing.hv * 1.1) * h;
      swing.h += swing.hv * h;
    }
    swing.l *= 1 - dt * 5;
  }
  // silent on the way back, a soft rush of air on the way down
  WHOOSH.set(Math.max(0, -swing.hv), swing.ease ? 0 : 1);
  if (swing.ease && Math.abs(swing.h) < 0.012 && Math.abs(swing.hv) < 0.25) swingOver();
}
// ===== putting: a slingshot. Pull back for distance, slide sideways to fine tune, let go =====
const puttRoll = q => (TUNE.putt / 3) * Math.min(1.1, q) ** 2;
function stepPutt(dt) {
  swing.t += dt;
  if (swing.on) {
    const p0 = swing.s;
    swing.s = Math.max(0, swing.f);
    swing.pk = swing.s;
    const x = swing.fx * swing.hs,
      q = Math.sign(x) * Math.max(0, Math.abs(x) - 16);
    aim = swing.a0 - (q * 0.028) / DEG;
    const n = Math.floor((puttRoll(swing.s) * 3) / 2);
    if (n != swing.nt && p0) {
      swing.nt = n;
      SND.notch(swing.s);
    }
  } else if (swing.ease) {
    swing.s -= swing.s * Math.min(1, dt * 12);
    if (swing.s < 0.01) return swingOver();
  } else if (!swing.hit) {
    swing.v -= swing.pk * 110 * dt;
    swing.s += swing.v * dt;
    if (swing.s <= 0) {
      swing.hit = true;
      hitPutt(swing.pk);
      swing.v *= 0.55;
    }
  } else {
    swing.v += ((-swing.pk * 0.55 - swing.s) * 60 - swing.v * 13) * dt;
    swing.s += swing.v * dt;
  }
  swing.h = swing.s;
  swing.hv = swing.v;
  swing.l = 0;
}
function hitPutt(pk) {
  rememberShot();
  const D = DIFF[levelNow()],
    L = lieFactors(),
    e = gauss() * (levelNow() == 'tour' ? 0.35 : levelNow() == 'club' ? 0.12 : 0) * (1 - clubStats('putter').f * 0.06),
    a = aim + e / DEG,
    y = puttRoll(pk) * L[0],
    sp = Math.sqrt(2 * TUNE.green * Math.max(0.05, y));
  hole.n++;
  hole.putts++;
  save.told++;
  shot = {
    bk: ballSpec(),
    c: 'Putter',
    k: 'putter',
    path: 0,
    face: e,
    from: ball.p.clone(),
    lie: ball.lie,
    pw: pk,
    r: 1,
    pk,
    bo: 0,
    te: 0,
    t: 0,
    carry: null,
    apex: 0,
    safe: ball.p.clone(),
    trees: new Set(),
    la: 0,
    want: y,
    pen: '',
    tree: false,
    lip: false,
    sp,
    rpm: 0,
  };
  ball.fric = (hole.sky == 4 ? 1.08 : 1) * (hole.fast || 1);
  ball.v.set(Math.sin(a) * sp, 0, -Math.cos(a) * sp);
  ball.st = 'roll';
  SND.hit('putter', clamp(pk, 0.3, 1));
  impact('putter', 0.2, ball.lie);
  mode = 'fly';
  stepClock = 0;
  $('bar').hidden = $('airB').hidden = true;
  tracePath = [ball.p.clone()];
}
const gust = new V3();
function gustAt(t, v, g = 1) {
  let a = hole.wa,
    s = hole.ws;
  if (W.def.swirl) {
    a += 0.8 * Math.sin(t * 0.5 + hole.wa) + 0.3 * Math.sin(t * 1.21);
    s *= 1 + 0.32 * Math.sin(t * 0.73 + 1);
  }
  v.set(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(s * 0.489 * g);
  v.a = a;
  v.s = s;
  return v;
}
const gustCalc = new V3();
// where this shot first comes down in a given wind, so the ticket can say what the wind did
function landingAt(g) {
  const p = ball.p.clone(),
    v = ball.v.clone();
  let r = ball.rpm;
  for (let i = 0; i < 700; i++) {
    v.addScaledVector(airForce(v, g ? gustAt(shot.T0 + i * 0.02, gustCalc, g) : NO_WIND, r, ball.tilt, p.y - shot.from.y), 0.02);
    p.addScaledVector(v, 0.02);
    r *= 0.9992;
    if (v.y < 0 && p.y < W.hAt(p.x, p.z)) break;
  }
  return p;
}
// can this swing go past full?
const wildSwing = () => levelNow() == 'tour' && clubIdx < 2;
function hitShot(pk, r, lv, v) {
  rememberShot();
  if (ball.lie == 'bunker') hole.sand = 1;
  if (ball.lie == 'corn') hole.corn = 1;
  if (ball.lie == 'ice') hole.skate = 1;
  const c = clubNow(),
    pt = c.k == 'putter',
    D = DIFF[levelNow()],
    s = clubStats(c.k),
    X = flexOf(c.k),
    B = ballSpec(),
    fg = (1 - s.f * 0.055) * D.s * TUNE.hard[clubIdx] * X.fg * (shotType ? B.sc : 1) * (B.fg || 1),
    L = lieFactors(),
    p = planShot();
  const raw = Math.atan2(lv, v) * DEG,
    off = Math.sign(raw) * Math.max(0, Math.abs(raw) - TUNE.dead);
  const back = Math.atan2(swing.lt, Math.max(0.12, pk)) * DEG,
    bo = Math.sign(back) * Math.max(0, Math.abs(back) - 6);
  let path = clamp(off * 0.42 * fg - bo * 0.16 * fg, -12, 12);
  const te = r > X.q ? r - X.q : r < X.s ? r - X.s : 0,
    r_ = r / X.r,
    over = Math.max(0, pk - (wildSwing() ? 1.29 : 1.14));
  let fc =
    path * (clubIdx < 2 ? 0.46 : 0.64) -
    (te > 0 ? te * 5.5 : te * 6) * fg -
    bo * 0.1 * fg * (pt ? 0.3 : 1) +
    gauss() * (TUNE.wild + over * 10) * fg * L[2];
  // the extra yards cost you: the face is anyone's guess
  if (wildSwing() && pk > 1.04) fc += gauss() * (pk - 1.04) * 18 + Math.sign(fc || 1) * (pk - 1.04) * 5;
  if (pt) {
    path *= 0.4;
    fc = path * 0.6 + gauss() * 0.12 * fg;
  }
  const wob = Math.min(0.24, (Math.abs(bo) * 0.0045 + Math.abs(swing.li) * 0.1 + Math.abs(te) * 0.16 + over * 0.25) * fg),
    tf = r_ >= 1 ? Math.min(1.03, 1 + (r_ - 1) * 0.07) : mix(1, 0.72, clamp((1 - r_) / 0.8, 0, 1)),
    smash = (1 - wob) * (1 + gauss() * 0.004 * fg),
    // on Hard, a driver or 3-wood swung past full goes farther, and goes anywhere
    pw = (Math.min(pk, 1.03) + Math.max(0, Math.min(pk, 1.27) - 1.03) * (wildSwing() ? 0.42 : 0)) * tf * smash;
  const y = pt ? p.y * Math.min(pk, 1.12) ** 2 * L[0] : p.y * pw * L[0],
    a = aim + (fc * 0.82 + path * 0.18) / DEG,
    df = fc - path;
  hole.n++;
  shot = {
    bk: B,
    ro: X == FLEX[3] ? (ballKind() == 'wind' ? 1.75 : 1.3) : 1,
    c: c.n,
    k: c.k,
    path,
    face: fc,
    from: ball.p.clone(),
    lie: ball.lie,
    pw,
    r,
    pk,
    bo,
    te,
    b: 0,
    t: 0,
    carry: null,
    apex: 0,
    safe: ball.p.clone(),
    trees: new Set(),
    la: p.la,
    want: p.y,
    pen: '',
    tree: false,
    lip: false,
    sp: 0,
    rpm: 0,
  };
  ball.fric = (hole.sky == 4 ? 1.12 : 1) * (hole.fast || 1);
  if (pt) {
    const sp = Math.sqrt(2 * TUNE.green * Math.max(0.05, y));
    ball.v.set(Math.sin(a) * sp, 0, -Math.cos(a) * sp);
    ball.st = 'roll';
    hole.putts++;
    shot.sp = sp;
    shot.la = 0;
  } else {
    const rpm = p.rpm * L[1] * mix(0.8, 1, Math.min(1, pw)),
      la = p.la + (L[0] < 0.95 ? 1.5 : 0) - fc * 0.25,
      sp = speedFor(Math.max(1.5, Math.round(y * 2) / 2), Math.round(la * 2) / 2, Math.round(rpm / 100) * 100),
      e = la / DEG;
    ball.v.set(Math.sin(a) * Math.cos(e) * sp, Math.sin(e) * sp, -Math.cos(a) * Math.cos(e) * sp);
    ball.rpm = rpm;
    ball.tilt = clamp(df * (1 + Math.abs(df) * 0.13) * Math.min(3, 34 / Math.max(8, p.la)) * B.cv, -38, 38) / DEG;
    ball.st = 'air';
    shot.T0 = clock;
    shot.gk = TUNE.gust[clubIdx] * (hole.dif == 'tour' ? 1.25 : 1) * B.w;
    gustAt(clock, gust, shot.gk);
    {
      const l1 = landingAt(shot.gk),
        l0 = landingAt(0);
      shot.drift = (l1.x - l0.x) * Math.cos(aim) + (l1.z - l0.z) * Math.sin(aim);
    }
    shot.sp = sp;
    shot.la = la;
    shot.rpm = rpm;
    ball.p.y += 0.01;
  }
  SND.hit(c.k, clamp(pw, 0.25, 1), smash);
  impact(c.k, clamp(pw, 0.15, 1), ball.lie);
  if (ball.lie == 'bunker') SND.land('bunker', 1);
  mode = 'fly';
  stepClock = 0;
  $('bar').hidden = $('airB').hidden = true;
  tracePath = [ball.p.clone()];
  save.told++;
  if (!pt && pk > 0.5)
    msg(
      te > 0.06
        ? 'Too quick'
        : te < -0.05
          ? 'Decelerated'
          : df < -1.6
            ? 'Draw'
            : df > 1.6
              ? 'Fade'
              : Math.abs(fc) < 0.6 && Math.abs(path) < 0.5 && Math.abs(bo) < 0.5 && smash > 0.965
                ? 'Pured it'
                : Math.abs(fc) < 1.3
                  ? 'Solid'
                  : fc > 0
                    ? 'Pushed'
                    : 'Pulled',
      1200,
    );
}
