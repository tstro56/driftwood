// Driftwood: Shot report, flyovers, rounds, pause, saving a round and scoring a hole.
'use strict';

function shotDone() {
  if (inLesson() && eventKind() == 'pin') {
    mode = 'done';
    const h = hole;
    setTimeout(() => {
      if (hole === h && mode == 'done' && inLesson()) lessonShot();
    }, 900);
    return;
  }
  mode = 'rest';
  if (!shot.rq && (shot.pole || shot.ring)) {
    shot.rq = 1;
    return replay(shotDone);
  }
  const s = shot,
    pt = s.k == 'putter',
    tot = Math.hypot(ball.p.x - s.from.x, ball.p.z - s.from.z),
    d = pinDist();
  if (!s.pen) {
    const f0 = Math.hypot(s.from.x - hole.pin.x, s.from.z - hole.pin.z);
    if (!pt && f0 >= 100 && d * 3 <= 5 && ball.lie == 'green') feat('stick');
    if (!pt && f0 >= 100 && d * 3 <= 15 && !s.pen) tally('near');
    if (s.lie == 'tee' && W.par > 3) {
      feat('far', Math.round(tot));
      if (W.n == 3 && hole.n == 1 && ball.lie == 'green') feat('drive4');
    }
  }
  if (eventKind() == 'pin' && round.ch) {
    mode = 'done';
    const h = hole,
      [ok, t] = judgeShot();
    msg(t, 1500);
    setTimeout(() => {
      if (hole === h && mode == 'done') challengeStep(ok);
    }, 1500);
    return;
  }
  if (eventKind() == 'pin') {
    mode = 'done';
    const v = s.pen ? null : d * 3;
    msg(v == null ? 'No score' : feetText(v), 1500);
    if (v != null && v < 8) cheer(v < 3 ? 2 : 1, feetText(v));
    const h = hole;
    setTimeout(
      () => {
        if (hole === h && mode == 'done') dailyDone(v);
      },
      v != null && v < 3 ? 3200 : 1700,
    );
    return;
  }
  if (!pt && !s.pen && d * 3 <= 8 && s.want > 60 && ball.lie == 'green') SND.win(0);
  if (s.lie == 'tee' && !s.pen) hole.long = Math.round(tot);
  if (pt && !s.pen && hole.n < strokeCap()) {
    msg(`${d * 3 < 1 ? Math.max(1, Math.round(d * 36)) + ' in' : (d * 3).toFixed(d * 3 < 10 ? 1 : 0) + ' ft'} left`, 1100);
    const h = hole;
    setTimeout(() => {
      if (hole === h && mode == 'rest') setup();
    }, 950);
    return;
  }
  const cap_ = strokeCap();
  if (hole.n >= cap_) {
    hole.n = cap_;
    msg(cap_ == 1 ? 'Missed' : cap_ == 4 ? 'Next one' : 'Picked up at 10');
    mode = 'done';
    if (!eventKind()) hole.rec = scoreHole();
    const h = hole;
    setTimeout(() => {
      if (hole === h && mode == 'done') showResult();
    }, 1300);
    return;
  }
  $('sHead').textContent = s.pen
    ? s.pen.startsWith('In')
      ? W.def.wet || (W.def.drop ? 'Gorge' : 'River')
      : 'Out of bounds'
    : pt
      ? `${(d * 3).toFixed(d < 1 ? 1 : 0)} ft left`
      : `${Math.round(tot)} yards`;
  if (!s.pen && !pt) {
    const e = document.createElement('small');
    e.textContent = lieName(ball.lie);
    $('sHead').append(e);
  }
  const g = pt
    ? [
        ['Backswing', Math.round(s.pk * 100) + '%'],
        ['Rolled', Math.round(tot * 3) + ' ft'],
        ['Path', degText(s.path, 'R', 'L')],
        ['Face', degText(s.face, 'R', 'L')],
      ]
    : [
        ['Carry', Math.round(s.carry ?? tot)],
        ['Total', s.pen ? '-' : Math.round(tot)],
        ['Ball mph', Math.round(s.sp * 2.0455)],
        ['Launch', s.la.toFixed(1) + '°'],
        ['Path', degText(s.path, 'R', 'L')],
        ['Face', degText(s.face, 'R', 'L')],
        ['Spin', Math.round(s.rpm / 10) * 10],
        ['Apex ft', Math.round(s.apex * 3)],
      ];
  $('sG').innerHTML = g.map(a => `<div><b>${a[1]}</b><span>${a[0]}</span></div>`).join('');
  const df = s.face - s.path;
  $('sP').textContent =
    s.pen ||
    (s.wall
      ? `Hit the ${WALL_NAME[s.wall]}. `
      : s.rock
        ? 'Clipped the rock. '
        : s.tree
          ? W.def.dry
            ? 'Clipped a cactus or a tree. '
            : 'Clipped a tree. '
          : '') +
      (pt
        ? 'Path and face show which side of your line it started.'
        : s.te > 0.04
          ? 'You rushed it, so the face snapped shut. '
          : s.te < -0.04
            ? 'You slowed into the ball, so the face hung open. '
            : Math.abs(s.bo) > 2.5
              ? `Your backswing drifted ${s.bo > 0 ? 'right' : 'left'}, which cost you a square hit. `
              : df < -1.2
                ? 'Swiped out to the right, so it drew back left.'
                : df > 1.2
                  ? 'Swiped across to the left, so it faded right.'
                  : 'Good and square. ') +
      (pt || s.pen
        ? ''
        : ` Tempo ${Math.round(s.r * 100)}, clean is ${Math.round(flexOf(s.k).s * 100)} to ${Math.round(flexOf(s.k).q * 100)}.${Math.abs(s.drift) >= 1.5 ? ` Wind moved it ${Math.round(Math.abs(s.drift))} yds ${s.drift > 0 ? 'right' : 'left'}.` : ''}`);
  $('toPin').textContent = Math.round(s.k == 'putter' ? d * 3 : d);
  $('unit').textContent = s.k == 'putter' ? 'feet' : 'yards';
  {
    const a = s.pen && hole.alt,
      m = canMulligan();
    $('next').textContent = a ? 'Take the drop' : 'Next shot';
    if (a)
      $('sP').textContent =
        s.pen.replace(/ One penalty.*?\./, '') + ` One penalty stroke either way. The drop leaves ${Math.round(d)} yards.`;
    $('sRe').hidden = !a;
    if (a) $('sRe').innerHTML = `Replay it<small>from ${a.lie == 'tee' ? 'the tee' : 'the same spot'}</small>`;
    $('sMu').hidden = !m;
    $('sMu').innerHTML = `Mulligan<small>hold, ${mulligansLeft()} left</small>`;
    $('sR').hidden = !a && !m;
  }
  $('stats').hidden = false;
}
$('sRe').onclick = () => {
  const a = hole.alt;
  if (mode != 'rest' || !a) return;
  hole.alt = null;
  ball.p.fromArray(a.b);
  ball.lie = a.lie;
  setup();
};
$('next').onclick = () => {
  if (mode == 'rest') {
    SND.tick();
    setup();
  }
};
// ===== rounds: all three holes with a card, or any single hole =====
const vsPar = d => (d == 0 ? 'even par' : d > 0 ? `+${d}` : `−${-d}`);
// a broadcast wipe: cover the screen, change what is under it, uncover
let wiping = false;
function wipeTo(f, soft) {
  if (wiping) return;
  const W2 = [...$('wipe').children],
    F = $('fade');
  if (window.__stop || !F.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return f();
  wiping = true;
  const open = h => {
    try {
      f();
    } finally {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          h();
          wiping = false;
        }),
      );
    }
  };
  if (soft) {
    F.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, fill: 'both' });
    setTimeout(
      () =>
        open(() => {
          F.getAnimations().forEach(a => a.cancel());
          F.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-out' });
        }),
      95,
    );
    return;
  }
  const at = x => ({ transform: `translateX(${x}%) rotate(-2deg)` });
  W2.forEach((e, i) =>
    e.animate([at(-125), at(0)], { duration: 150, delay: i * 35, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' }),
  );
  setTimeout(
    () =>
      open(() => {
        W2[0].getAnimations().forEach(a => a.cancel());
        W2[1].getAnimations().forEach(a => a.cancel());
        W2[1].animate([at(0), at(125)], { duration: 210, easing: 'cubic-bezier(.2,.5,.3,1)' });
      }),
    190,
  );
}
// the flyover: a slow crane shot from behind the tee, over the fairway, to a view of the green. It is worked out ahead of time:
// where the camera is, and which way it faces, at 90 steps. It stays above the ground, the trees and the buildings, and everything
// is smoothed, so it never dips, jerks or points at the sky
let flyover = null;
const FLY_N = 90;
function smoothOver(a, r) {
  // a bell-shaped average over r steps each way; past the ends the line carries on as it was going
  const n = a.length,
    at = i => (i < 0 ? 2 * a[0] - a[Math.min(n - 1, -i)] : i >= n ? 2 * a[n - 1] - a[Math.max(0, 2 * n - 2 - i)] : a[i]);
  return a.map((_, i) => {
    let s = 0,
      w = 0;
    for (let k = -r; k <= r; k++) {
      const q = Math.exp((-4.5 * k * k) / (r * r));
      s += at(i + k) * q;
      w += q;
    }
    return s / w;
  });
}
function flyPath() {
  const t = W.TEES[hole.tee],
    pin = hole.pin,
    // the line of play: tee, the turns of the fairway, the flag
    L = [
      [t[0], t[1]],
      ...W.FW.filter(q => Math.hypot(q[0] - t[0], q[1] - t[1]) > 60 && Math.hypot(q[0] - pin.x, q[1] + pin.z) > 60),
      [pin.x, -pin.z],
    ];
  const a0 = Math.atan2(L[1][0] - L[0][0], L[1][1] - L[0][1]);
  L.unshift([t[0] - Math.sin(a0) * 34, t[1] - Math.cos(a0) * 34]);
  const p = new V3(),
    line = new THREE.CatmullRomCurve3(
      L.map(q => new V3(q[0], 0, q[1])),
      false,
      'centripetal',
    ),
    len = line.getLength(),
    // it stops short, with the whole green in the picture
    end = (() => {
      let v = Math.max(0.3, 1 - 66 / len);
      // with a covered bridge in front of the green, the last look is through it
      for (const o of W.solids)
        if (o.k == 'bridge')
          for (let u = 0.55; u < 1; u += 0.02) {
            line.getPointAt(u, p);
            if (Math.hypot(o.x - p.x, -o.z - p.z) < 105) {
              v = Math.min(v, u);
              break;
            }
          }
      return v;
    })(),
    X = [],
    D = [],
    Y = [],
    yaw = [],
    pitch = [],
    low = Math.min(W.hAt(t[0], -t[1]), pin.y);
  for (let i = 0; i < FLY_N; i++) {
    line.getPointAt((i / (FLY_N - 1)) * end, p);
    X.push(p.x);
    D.push(p.z);
  }
  // round a covered bridge rather than over its roof
  const side = X.map((x, i) => {
    let v = 0;
    const k = Math.min(FLY_N - 2, i),
      l = Math.hypot(X[k + 1] - X[k], D[k + 1] - D[k]) || 1,
      ux = (X[k + 1] - X[k]) / l,
      ud = (D[k + 1] - D[k]) / l;
    for (const o of W.solids) {
      const qx = o.x - x,
        qd = -o.z - D[i],
        f = qx * ux + qd * ud,
        s = qx * ud - qd * ux,
        r = Math.max(o.a, o.b || 0) + 14;
      if (o.k != 'bridge' || f < -r || f > r + 34 || Math.abs(s) > r) continue;
      const w = (s > 0 ? -1 : 1) * (r - Math.abs(s));
      if (Math.abs(w) > Math.abs(v)) v = w;
    }
    return [ud * v, -ux * v];
  });
  const off = [0, 1].map(k =>
    smoothOver(
      side.map(q => q[k]),
      16,
    ),
  );
  for (let i = 0; i < FLY_N; i++) {
    X[i] += off[0][i];
    D[i] += off[1][i];
  }
  const sx = smoothOver(X, 9),
    sd = smoothOver(D, 9),
    aim_ = [];
  for (let i = 0; i < FLY_N; i++) {
    const u = i / (FLY_N - 1);
    line.getPointAt(Math.min(1, u * end + Math.min(0.5, 120 / len)), p);
    aim_.push([mix(p.x, pin.x, sm(0.5, 0.95, u)), mix(p.z, -pin.z, sm(0.5, 0.95, u))]);
  }
  const B = W.B,
    ground = (x, d) => Math.max(low, W.top(clamp(x, B.x0 + 1, B.x1 - 1), -clamp(d, -B.z1 + 1, -B.z0 - 1)));
  for (let i = 0; i < FLY_N; i++) {
    const u = i / (FLY_N - 1),
      x = sx[i],
      d = sd[i],
      ax = aim_[i][0] - x,
      ad = aim_[i][1] - d,
      far = Math.hypot(ax, ad) || 1,
      ux = ax / far,
      ud = ad / far,
      ty = ground(aim_[i][0], aim_[i][1]);
    let g = -1e9;
    for (const f of [-8, 0, 8, 18, 30])
      for (const s of [-9, 0, 9]) g = Math.max(g, ground(x + ux * f + ud * s, d + ud * f - ux * s) - Math.max(0, f - 8) * 0.12);
    let y = g + mix(mix(10, 19, sm(0, 0.35, u)), 16, sm(0.6, 1, u));
    // over anything in the way, and high enough to see past what stands between here and there
    const over = (ox, oz, r, top, gap = 2.5) => {
      const qx = ox - x,
        qd = -oz - d,
        f = qx * ux + qd * ud,
        s = Math.abs(qx * ud - qd * ux);
      if (f < -r - 3 || s > r + 3 || f > Math.min(90, far * 0.8)) return;
      const k = Math.max(0, f) / far,
        need = Math.max(f < r + 5 ? top + gap : -1e9, (top - ty * k) / (1 - k));
      y = Math.max(y, Math.min(need, g + 36));
    };
    for (const q of W.trees) if (!q.reed) over(q.x, q.z, q.w ? q.w * 0.5 : Math.max(2, q.r || 2), q.y + q.h);
    for (const o of W.solids)
      over(o.x, o.z, Math.max(o.a, o.b || 0) + 1, o.y0 + (o.e || 0) + (o.r || 0), Math.max(o.a, o.b || 0) > 6 ? 13 : 2.5);
    Y.push(y);
  }
  // never climb or drop faster than a gentle ramp, then round it off
  const step = Math.hypot(sx[1] - sx[0], sd[1] - sd[0]) || 1;
  for (let i = 1; i < FLY_N; i++) Y[i] = Math.max(Y[i], Y[i - 1] - step * 0.34);
  for (let i = FLY_N - 2; i >= 0; i--) Y[i] = Math.max(Y[i], Y[i + 1] - step * 0.34);
  const sy = smoothOver(Y, 10);
  for (let i = 0; i < FLY_N; i++) {
    const ax = aim_[i][0] - sx[i],
      ad = aim_[i][1] - sd[i];
    let a = Math.atan2(ax, ad);
    if (i) a = yaw[i - 1] + Math.atan2(Math.sin(a - yaw[i - 1]), Math.cos(a - yaw[i - 1]));
    yaw.push(a);
    pitch.push(clamp(Math.atan2(ground(aim_[i][0], aim_[i][1]) - sy[i], Math.hypot(ax, ad)), -0.46, -0.12));
  }
  return { len: len * end, x: sx, y: sy, d: sd, yaw: smoothOver(yaw, 14), pitch: smoothOver(pitch, 14) };
}
// the camera and the point it faces, u of the way through
function flyAt(F, u, pos, look) {
  const q = clamp(u, 0, 1) * (FLY_N - 1),
    i = Math.min(FLY_N - 2, q | 0),
    f = q - i,
    v = k => mix(F[k][i], F[k][i + 1], f),
    a = v('yaw'),
    b = v('pitch');
  pos.set(v('x'), v('y'), -v('d'));
  look.set(pos.x + Math.sin(a) * 60, pos.y + Math.tan(b) * 60, pos.z - Math.cos(a) * 60);
}
// a long word in a hole's name shrinks to fit
const fitTitle = () => {
  const e = $('iT'),
    r = document.createRange();
  for (let i = 0, z = parseFloat(getComputedStyle(e).fontSize); i < 12; i++) {
    r.selectNodeContents(e);
    if (Math.max(...[...r.getClientRects()].map(q => q.right), 0) <= innerWidth - 14) break;
    e.style.fontSize = (z *= 0.93) + 'px';
  }
};
function intro() {
  const D = W.def;
  mode = 'intro';
  swing = null;
  shot = null;
  W.U.uZone.value.w = 0;
  tracePath = [];
  traceGeo.setDrawRange(0, 0);
  flyover = { c: flyPath(), t: 0, at: performance.now(), d: D.par == 5 ? 6.4 : D.par == 4 ? 5.6 : 5 };
  show('intro');
  requestAnimationFrame(fitTitle);
  $('iN').textContent = holeNum(W.n);
  $('iT').textContent = D.name;
  $('iT').style.fontSize = '';
  $('iP').textContent = `Par ${D.par}, ${holeLen(hole.tee)} yards`;
  const b = save.bests[W.n];
  $('iM').textContent = inEvent()
    ? eventIntro()
    : round && round.ch
      ? `${round.ch.n}${round.list.length > 1 ? `, hole ${round.sc.length + 1} of ${round.list.length}` : ''}`
      : round && round.day
        ? `${TWISTS[round.tw][0]}: ${TWISTS[round.tw][1]}`
        : weather.n + (b ? `, your best is ${b}` : '');
  snapCamera = true;
}
const teeUp = () => {
  if (mode == 'intro')
    wipeTo(() => {
      if (mode == 'intro') setup();
    }, true);
};
// the title: a slow drift along the first hole of whatever is picked, round and round
let homeFly = null,
  artHeight = 300;
// the picture area is measured every time it changes size: a Home Screen app is still settling when it opens
const measureArt = () => {
  const h = $('art').getBoundingClientRect().height;
  if (h < 40) return;
  // turned or resized: the kept picture is taken again on the next lap
  if (Math.abs(h - artHeight) > 2 && homeFly && homeFly.c) homeFly.shot = 1;
  artHeight = h;
};
if (window.ResizeObserver) new ResizeObserver(measureArt).observe($('art'));
addEventListener('resize', measureArt);
const lessMotion = matchMedia('(prefers-reduced-motion:reduce)');
function homeDrift() {
  // a round left waiting shows the hole it waits on
  const r = save.run,
    h = r ? (r.next != null ? r.RD.list[r.next] : r.hole) : LOOPS[save.pick] ? LOOPS[save.pick].h[0] : +save.pick;
  measureArt();
  if (homeFly && homeFly.n == h && W.n == h && !homeFly.wait) return;
  clearTimeout(homeDrift.t);
  const near = W.n == h;
  homeFly = { n: h, wait: true, t: 0 };
  $('still').style.backgroundImage = `url(img/h${picOf(h)}.webp)`;
  $('still').style.opacity = 1;
  if (lessMotion.matches) return;
  homeDrift.t = setTimeout(
    () => {
      if (mode != 'home') {
        homeFly = null;
        return;
      }
      W.load(h);
      newHole();
      const c = flyPath();
      homeFly = { n: h, c, t: 0, d: clamp(c.len / 15, 13, 26) };
      snapCamera = true;
      homeFly.shot = 1;
    },
    near ? 30 : 320,
  );
}
function teeHole(n) {
  W.load(n);
  newHole(round && round.sd ? matchHole(round.sd, round.sc.length) : null);
  intro();
}
function startRound() {
  $('balS').hidden = true;
  if (!pickOpen(save.pick)) return homeScreen();
  const L = LOOPS[save.pick],
    bk = (save.sl[save.bk] | 0) > 0 ? save.bk : 'std';
  round = L ? { all: true, key: save.pick, list: L.h, sc: [], bk } : { all: false, list: [+save.pick], sc: [], bk };
  round.dif = save.dif;
  round.tee = save.tee;
  // one seed for the round's pins and wind, so a friend can play the very same thing
  if (round.all && save.holes) round.sd = newSeed();
  teeHole(round.list[0]);
}
// where you are, small enough to keep: the hole, the ball, the card so far
const captureRound = () => {
  const f = (mode == 'fly' || (mode == 'pause' && pausedFrom == 'fly')) && shot;
  return {
    hole: W.n,
    RD: round && JSON.parse(JSON.stringify(round)),
    b: (f ? shot.from : ball.p).toArray().map(v => +v.toFixed(3)),
    H: {
      pi: hole.pi,
      sky: hole.sky,
      wa: hole.wa,
      ws: hole.ws,
      n: f ? hole.n - (shot.pen ? 2 : 1) : hole.n,
      putts: f && shot.k == 'putter' ? hole.putts - 1 : hole.putts,
      fir: hole.fir,
      gir: hole.gir,
      long: hole.long,
      sand: hole.sand,
      rk: hole.rk,
      corn: hole.corn,
      skate: hole.skate,
      tee: hole.tee,
      dif: hole.dif,
    },
  };
};
function restoreRound(d) {
  const k = d.H;
  round = fixRound(d.RD) || null;
  if (round) {
    round.tee = round.tee || k.tee;
    round.dif = round.dif || k.dif;
  }
  W.load(d.hole | 0);
  newHole(k);
  Object.assign(hole, {
    n: k.n,
    putts: k.putts,
    fir: k.fir,
    gir: k.gir,
    long: k.long,
    sand: k.sand,
    rk: k.rk,
    corn: k.corn,
    skate: k.skate,
  });
  ball.p.fromArray(d.b);
  ball.lie = W.lie(ball.p.x, ball.p.z);
  setup();
}
// the app was closed between the ball dropping and the result: carry on from there
const holedNote = () => {
    keepRound({ in: 1 });
    saveGame();
  },
  backInCup = () => {
    const h = hole;
    ball.st = 'in';
    mode = 'done';
    $('bar').hidden = $('airB').hidden = true;
    holedNote();
    setTimeout(() => {
      if (hole === h && mode == 'done') showResult();
    }, 700);
  };
function resumeRound() {
  const r = save.run;
  if (!r) return;
  if (r.next != null) {
    round = fixRound(r.RD);
    round.tee = round.tee || r.tee;
    round.dif = round.dif || save.dif;
    teeHole(round.list[r.next]);
  } else restoreRound(r);
}
// pause: everything stops, and the camera goes up to the blimp
let pausedFrom = '';
function pause() {
  if (!['aim', 'rest', 'fly'].includes(mode) || (mode == 'fly' && ball.st != 'air' && ball.st != 'roll')) return;
  pausedFrom = mode;
  mode = 'pause';
  aimHold = null;
  $('aL').classList.remove('on');
  $('aR').classList.remove('on');
  press = null;
  airTouch = null;
  fastForward = false;
  overhead = false;
  SND.tick();
  $('hud').hidden = true;
  $('pause').hidden = false;
  WHOOSH.set(0, 0);
  {
    const f = lieFactors()[0],
      dy = eventKind(),
      p = toPar();
    $('pT').textContent = `${holeNum(W.n)}. ${W.def.name}`;
    const L_ = lieName(ball.lie);
    $('pI').textContent =
      `Par ${W.par}, ${holeLen(hole.tee)} yards, ${TEE[hole.tee].n.toLowerCase()} tees${ballKind() == 'std' ? '' : `, ${ballSpec().n} ball`}`;
    const L = L_ || 'In the air',
      c = [
        [
          dy == 'putt'
            ? `${round.sc.length + 1} of ${round.at.length}`
            : dy == 'pin' && round.ch
              ? `${round.sc.length + 1} of ${round.ch.balls}`
              : pausedFrom == 'rest'
                ? hole.n
                : hole.n + (pausedFrom == 'fly' ? 0 : 1),
          dy == 'putt' ? 'Putt' : dy == 'pin' && round.ch ? 'Ball' : 'Shot',
        ],
        [
          pausedFrom == 'fly' ? 'In the air' : L,
          pausedFrom != 'fly' && f < 1 ? `About ${Math.round((1 - f) * 100)}% shorter` : 'Lie',
        ],
        inEvent()
          ? [eventPlace(), 'Place']
          : dy
            ? round.ch
              ? [
                  trailSoFar(),
                  round.ch.k == 'round' ? 'So far' : round.ch.t == 'long' ? 'Best' : round.ch.t == 'total' ? 'Strokes' : 'Made',
                ]
              : [dy == 'putt' ? 'Daily' : dy == 'pin' ? 'Closest' : TWISTS[round.tw][0], 'Challenge']
            : p == null
              ? [Math.round(hole.ws), 'mph wind']
              : [p == 0 ? 'Even' : p > 0 ? '+' + p : p, 'Round so far'],
      ];
    $('pN').innerHTML = c.map(q => `<div><b>${q[0]}</b><span>${q[1]}</span></div>`).join('');
  }
  $('pN').hidden = inLesson();
  $('pC').innerHTML =
    round && round.all ? scorecard(round.sc.length, hole.n) : inEvent() ? eventBrief() : eventKind() ? challengeBrief() : '';
  $('pC').innerHTML += matchLine();
  if (fullSet()) $('pC').innerHTML += `<p class="setp"><b>${LINES[fullSet()].n} set bonus:</b> ${SETS[fullSet()].d}</p>`;
  $('pS').textContent = save.snd ? 'Turn sound off' : 'Turn sound on';
  {
    const m = canMulligan(),
      n = mulligansLeft();
    $('pX').innerHTML = inEvent()
      ? 'No mulligans<small>on the tour</small>'
      : eventKind()
        ? 'Start over<small>hold</small>'
        : `Mulligan<small>${n < 1 ? 'none left' : m ? `hold, ${n} left` : `${n} left`}</small>`;
    $('pX').disabled = inEvent() || (!eventKind() && !m);
    $('pQ').innerHTML =
      `${inEvent() ? 'Save and quit' : inTrailRound() ? 'Save, trail map' : inLesson() ? 'Quit practice' : round && round.ch ? 'Trail map' : eventKind() ? 'Quit' : 'Save and quit'}<small>hold</small>`;
  }
  if (canSave()) {
    keepRound();
    saveGame();
  }
  fitMap();
  snapCamera = true;
  W.U.uTall.value = 0.55;
  W.U.uMap.value = 1;
  fogBefore = W.U.uFogD.value;
  W.U.uFogD.value = fogBefore * 0.1;
  gridFade = 0;
  W.U.uZone.value.w = 0;
}
let fogBefore = 0;
const mapPos = new V3(),
  mapLook = new V3();
let mapOff = 0;
function unmap() {
  $('pause').hidden = true;
  W.U.uTall.value = 1;
  W.U.uMap.value = 0;
  if (fogBefore) W.U.uFogD.value = fogBefore;
  fogBefore = 0;
  camera.clearViewOffset();
  mapOff = 0;
  snapCamera = true;
}
function fitMap() {
  const t = W.TEES[hole.tee],
    g = W.GREEN,
    pts = [t, g, ...W.FW, [ball.p.x, -ball.p.z]].map(q => new V3(q[0], W.hAt(q[0], -q[1]), -q[1]));
  const c = new THREE.Box3().setFromPoints(pts).getCenter(new V3()),
    a = Math.atan2(g[0] - t[0], g[1] - t[1]),
    el = 1.02,
    y0 = ($('pTop').getBoundingClientRect().bottom + 46) / VH,
    y1 = Math.max(y0 + 0.16, 1 - ($('pSh').offsetHeight + 30) / VH);
  mapOff = ((y0 + y1) / 2 - 0.5) * VH;
  fov = 46;
  camera.fov = 46 * (VW > VH ? 0.8 : 1);
  camera.clearViewOffset();
  camera.updateProjectionMatrix();
  for (let d = 110; d < 2600; d += d * 0.06) {
    mapPos.set(c.x - Math.sin(a) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(a) * Math.cos(el) * d);
    mapLook.copy(c);
    camera.position.copy(mapPos);
    camera.lookAt(c);
    camera.updateMatrixWorld();
    let ok = true;
    for (const p of pts) {
      proj.copy(p).project(camera);
      if (Math.abs(proj.x) > 0.8 || Math.abs(proj.y) > (y1 - y0) * 0.96) ok = false;
    }
    if (ok) break;
  }
}
function unpause() {
  if (mode != 'pause') return;
  unmap();
  mode = pausedFrom;
  $('hud').hidden = false;
  SND.tick();
  if (mode == 'rest' && $('stats').hidden) setup();
  else if (mode == 'aim') hud();
}
$('pR').onclick = unpause;
addEventListener('resize', () => {
  if (mode == 'pause') fitMap();
});
holdButton('sMu', () => {
  if (mode == 'rest') mulligan();
});
holdButton('pX', () => {
  if (inEvent() || (!eventKind() && !canMulligan())) return;
  wipeTo(() => {
    if (mode != 'pause') return;
    unmap();
    if (inLesson()) return startLesson();
    if (round && round.ch) return startChallenge(round.ci);
    if (round && round.day) {
      startDaily(round.D);
      if (mode == 'intro') setup();
      return;
    }
    mode = pausedFrom;
    mulligan();
  }, true);
});
// quitting with a ball in the air plays the shot out first, so nothing is dodged and nothing is lost
function finishFlight() {
  mode = pausedFrom;
  if (pausedFrom != 'fly' || !canSave()) return;
  const q = save.snd;
  save.snd = false;
  // no replay on the way out
  if (shot) shot.rq = 1;
  for (let i = 0; i < 240 * 60 && mode == 'fly' && (ball.st == 'air' || ball.st == 'roll'); i++) step(1 / 240);
  save.snd = q;
  if (mode == 'rest') keepRound();
  else if (mode == 'done' && inEvent()) return (eventStep(), 1);
  else if (mode == 'done' && inTrailRound()) {
    holeCounts(hole.n, hole.n - W.par, ball.st != 'in');
    round.sc.push(hole.n);
    if (round.sc.length < round.list.length) saveNextHole();
    else return (challengeEnd(round.sc.reduce((a, b) => a + b, 0) - parOf(round.list)), 1);
  }
  saveGame();
}
const saveNextHole = () => {
  const r = JSON.parse(JSON.stringify(round));
  delete r.ch;
  save.tru = { ci: round.ci, next: round.sc.length, RD: r };
  saveGame();
};
holdButton('pQ', () =>
  wipeTo(() => {
    if (mode != 'pause') return;
    const c = round && round.ch && !round.learn ? round.ci : null,
      ev = inEvent();
    if (finishFlight()) return unmap();
    unmap();
    ev ? tourScreen() : c != null ? trailScreen(c) : homeScreen();
  }),
);
$('pS').onclick = () => {
  save.snd = !save.snd;
  saveGame();
  SND.tick();
  $('pS').textContent = save.snd ? 'Turn sound off' : 'Turn sound on';
};
addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (press) release({ pointerId: press.id, type: 'pointercancel' });
    pause();
    try {
      audio && audio.suspend();
    } catch (e) {}
  } else {
    try {
      audio && save.snd && audio.resume();
    } catch (e) {}
    newerSave();
    pullCloud();
  }
});
const scoreMark = (n, p) => `<b class="${n < p - 1 ? 'eag' : n < p ? 'bir' : n == p ? '' : n == p + 1 ? 'bog' : 'dbl'}">${n}</b>`;
function scorecard(now, live) {
  const L = round.list,
    sum = round.sc.reduce((a, b) => a + b, 0),
    par = parOf(L.slice(0, round.sc.length)),
    big = L.length > 4;
  return `<div class="sc${big ? ' big' : ''}">${L.map((h, i) => {
    const q = W.HOLES[h];
    return `<div class="${i == now ? 'now' : ''}"><span>${big ? holeNum(h) : q.name}</span><small>Par ${q.par}</small>${round.sc[i] ? scoreMark(round.sc[i], q.par) : i == now && live ? `<b>${live}</b>` : '<b class="no">-</b>'}</div>`;
  }).join('')}<div><span>Total</span><small>${vsPar(sum - par)}</small><b>${sum || '-'}</b></div></div>`;
}
// the score goes on the card, and into the save, the moment the ball drops. done() only shows it
function scoreHole() {
  const pk = ball.st != 'in',
    n = hole.n,
    par = W.par,
    d = n - par,
    K = save.k,
    base = n == 1 ? 1500 : d <= -3 ? 700 : d == -2 ? 350 : d == -1 ? 170 : d == 0 ? 100 : d == 1 ? 70 : 45,
    bon = [[n == 1 ? 'Hole in one' : pk ? 'Picked up' : scoreName(d), base]];
  if (hole.fir) bon.push(['Fairway hit', 10]);
  if (hole.gir) bon.push(['Green in regulation', 15]);
  if (hole.putts == 1 && !pk) bon.push(['One putt', 15]);
  const was = save.bests[W.n],
    top = !pk && (was == null || n < was);
  round = round || { all: false, list: [W.n], sc: [] };
  round.sc.push(n);
  const N = round.list.length,
    last = round.all && round.sc.length == N,
    sum = round.sc.reduce((a, b) => a + b, 0),
    rp = parOf(round.list),
    pb = save.loops[round.key],
    rec = last && (pb == null || sum < pb);
  if (last) bon.push([LOOPS[round.key].n + ' finished', N == 9 ? 80 : 20]);
  if (hole.fir) K.fw = (K.fw | 0) + 1;
  K.one = !pk && hole.putts < 2 ? (K.one | 0) + 1 : 0;
  K.oneB = Math.max(K.oneB | 0, K.one);
  if (d < 0 && !pk) K.bird = (K.bird | 0) + 1;
  if (d <= -2) K.eagle = 1;
  if (n == 1) K.ace = 1;
  if (hole.sand && d <= 0 && !pk) K.sand = 1;
  if (W.n == 1 && hole.tee == 'black' && d < 0) K.gorge = 1;
  if (last) {
    if (sum <= rp) K[round.key] = 1;
    if (N == 9) {
      K.nine = 1;
      if (sum < rp) K.under = 1;
    }
    if (sum <= rp && hole.tee == 'black' && hole.dif == 'tour') K.tour = 1;
  }
  const bk_ = k => `${k}.${hole.tee}.${hole.dif}`,
    b1 = save.bt[bk_(W.n)],
    b2 = last ? save.bt[bk_(round.key)] : 0,
    tb = !pk && (b1 == null || n < b1);
  if (tb) save.bt = { ...save.bt, [bk_(W.n)]: n };
  if (last && (b2 == null || sum < b2)) save.bt = { ...save.bt, [bk_(round.key)]: sum };
  if (d <= 0 && hole.rk && !pk) K.rock = 1;
  if (d <= 0 && hole.corn && !pk) K.cornp = 1;
  if (d <= 0 && hole.skate && !pk) K.skate = 1;
  if (W.n == 30 && hole.long >= 480) K.schuss = 1;
  if (W.n == 66 && d <= 0 && hole.tee == 'black' && !pk) K.ylake = 1;
  if (last && N == 9 && courseOf(round.key) == 5) {
    K.yn = 1;
    if (sum < rp) K.yu = 1;
  }
  if (last && N == 9 && courseOf(round.key) == 2) {
    K.hn = 1;
    if (sum < rp) K.hu = 1;
  }
  if (last && N == 9 && courseOf(round.key) == 3) {
    K.sn = 1;
    if (sum < rp) K.su = 1;
  }
  if (last && N == 9 && courseOf(round.key) == 1) {
    K.dn = 1;
    if (sum < rp) K.du = 1;
  }
  const m = TEE[hole.tee].c * DIFF[hole.dif].coin,
    tot = Math.round((bon.reduce((a, b) => a + b[1], 0) * m) / 5) * 5;
  save.coins += tot;
  save.holes++;
  holeCounts(n, d, pk);
  if (last) tally('nine');
  if (last && sum < rp) tally('under');
  if (last) addXp(N == 9 ? 150 : 40);
  if (top) save.bests = { ...save.bests, [W.n]: n };
  if (rec) save.loops = { ...save.loops, [round.key]: sum };
  save.run = round.all && !last ? { next: round.sc.length, tee: hole.tee, RD: JSON.parse(JSON.stringify(round)) } : null;
  // who won is kept the moment the last putt drops, even if the app closes right after
  if (last) matchDone();
  const won = [...pendingWins, ...checkGoals()];
  pendingWins = [];
  saveGame();
  return { pk, n, par, d, bon, was, top, N, last, sum, rp, pb, rec, m, tot, won, tb: tb && b1 != null };
}
function showResult() {
  if (inEvent()) return eventStep();
  if (eventKind()) return dailyDone(hole.n);
  const { pk, n, par, d, bon, was, top, N, last, sum, rp, pb, rec, m, tot, won, tb } = hole.rec || (hole.rec = scoreHole());
  SND.coin();
  mode = 'end';
  $('hud').hidden = true;
  if (round.all && !last) W.prep(nextHole());
  $('eT').className = d < 0 && !pk ? 'red' : '';
  $('eT').textContent = n == 1 ? 'Ace!' : pk ? 'Picked up' : scoreName(d);
  $('eS').textContent = last
    ? `${LOOPS[round.key].n} done in ${sum}, ${vsPar(sum - rp)}${rec ? '. Your best yet!' : `. Your best is ${pb}.`}`
    : `${n} stroke${n == 1 ? '' : 's'}, ${hole.putts} putt${hole.putts == 1 ? '' : 's'}${hole.long && par > 3 ? `, ${hole.long} yd drive` : ''}${top && was != null ? '. New best!' : tb ? `. Best yet from ${TEE[hole.tee].n.toLowerCase()} on ${DIFF[hole.dif].n}.` : '.'}`;
  $('eL').innerHTML =
    (round.all ? scorecard(round.sc.length - 1) : '') +
    matchLine() +
    prizes(won) +
    (hole.gain ?? (hole.gain = gainRows())) +
    `<p class="bon">${bon.map(b => `<b>${b[0]} ${b[1]}</b>`).join(', ')}. ${TEE[hole.tee].n} tees and ${DIFF[hole.dif].n}: x${m.toFixed(2)}</p>`;
  $('eC').classList.add('coin');
  $('eC').textContent = `${tot.toLocaleString('en-US')} coins earned. ` + spinText();
  $('eM').innerHTML = save.spins ? spinMeter() : '';
  friendButton();
  if (last && round.mt) {
    const q = matchTitle();
    $('eT').textContent = q[0];
    $('eT').className = q[1] ? 'red' : '';
  }
  $('again').textContent =
    round.all && !last
      ? `On to ${W.HOLES[round.list[round.sc.length]].name}`
      : last
        ? round.mt
          ? 'Try to beat it again'
          : `Play ${LOOPS[round.key].n.toLowerCase()} again`
        : 'Play it again';
  $('end').hidden = false;
  $('eL').scrollTop = $('end').scrollTop = 0;
}
