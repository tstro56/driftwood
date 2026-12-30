// Driftwood: Flight physics, the state of the hole you are on, reading the green, and the aiming display.
'use strict';

// ===== flight model: drag and lift from spin; a tilted spin axis curves the ball =====
const airVel = new V3(),
  liftDir = new V3(),
  sideDir = new V3(),
  accel = new V3();
function airForce(v, w, rpm, tilt, h) {
  const k = Math.min(1.25, 0.55 + Math.max(0, h) * 0.016);
  airVel.set(v.x - w.x * k, v.y, v.z - w.z * k);
  const s = airVel.length();
  accel.set(0, -GRAVITY, 0);
  if (s < 0.5) return accel;
  const sr = clamp((rpm * 0.1047 * BALL_R) / s, 0, 1.2),
    cL = Math.min(0.31, 1.2 * Math.pow(sr, 0.8)),
    cD = Math.min(0.42, 0.225 + 0.2 * sr);
  accel.addScaledVector(airVel, -0.0174 * cD * s);
  sideDir.set(-airVel.z, 0, airVel.x);
  const q = sideDir.length();
  if (q > 0.01) {
    sideDir.multiplyScalar(1 / q);
    liftDir.crossVectors(sideDir, airVel).multiplyScalar(1 / s);
    accel
      .addScaledVector(liftDir, 0.0174 * cL * s * s * Math.cos(tilt))
      .addScaledVector(sideDir, 0.0174 * cL * s * s * Math.sin(tilt));
  }
  return accel;
}
const NO_WIND = { x: 0, z: 0 };
function carryOf(sp, la, rpm) {
  const v = new V3(0, sp * Math.sin(la), -sp * Math.cos(la)),
    p = new V3();
  for (let i = 0; i < 1200; i++) {
    v.addScaledVector(airForce(v, NO_WIND, rpm * (1 - i * 0.0004), 0, p.y), 0.01);
    p.addScaledVector(v, 0.01);
    if (p.y < 0) break;
  }
  return -p.z;
}
const speedCache = {};
function speedFor(y, la, rpm) {
  const k = y.toFixed(1) + '_' + la + '_' + (rpm | 0);
  if (speedCache[k]) return speedCache[k];
  let a = 1,
    b = 105;
  for (let i = 0; i < 15; i++) {
    const m = (a + b) / 2;
    if (carryOf(m, la / DEG, rpm) < y) a = m;
    else b = m;
  }
  return (speedCache[k] = (a + b) / 2);
}

// ===== hole state =====
const eventKind = () =>
    !round
      ? null
      : round.tour
        ? 'tour'
        : round.day || (round.ch ? { shots: 'pin', putts: 'putt', round: 'twist' }[round.ch.k] : null),
  strokeCap = () => (eventKind() == 'putt' ? (round.ch && round.ch.t != 'total' ? 1 : 4) : 10);
// Hard puts more sand out where drives land, everywhere but the daily and the trail
function wantHard() {
  return (!eventKind() || inEvent()) && levelNow() == 'tour';
}
const levelNow = () => (inEvent() ? TOUR.tiers[round.tour.t].dif : eventKind() ? 'club' : (round && round.dif) || save.dif),
  teeNow = () =>
    inEvent()
      ? TOUR.tiers[round.tour.t].tee
      : round && round.ch
        ? round.ch.tee || 'white'
        : eventKind()
          ? 'blue'
          : (round && round.tee) || save.tee;
const inTrailRound = () => !!(round && round.ch && round.ch.k == 'round'),
  canSave = () => !eventKind() || inTrailRound() || inEvent(),
  // the slot in the save this round is kept in
  savedRound = () => (inEvent() ? save.trn : inTrailRound() ? save.tru : save.run);
function keepRound(o) {
  const c = { ...captureRound(), ...o };
  if (inTrailRound()) {
    delete c.RD.ch;
    save.tru = { ci: round.ci, ...c };
  } else if (inEvent()) save.trn = c;
  else save.run = c;
}
let round = null,
  hole = null,
  mode = 'home',
  weather = null,
  aim = 0,
  clubIdx = 0,
  shotType = 0,
  ball = null,
  swing = null,
  shot = null,
  clock = 0,
  fov = 52,
  snapCamera = true;
const camPos = new V3(),
  camLook = new V3(),
  SHOT_TYPES = ['Full', 'Pitch', 'Chip'],
  windVec = new V3();
const clubNow = () => CLUB_LIST[clubIdx],
  clubYards = c =>
    c.y *
    (1 + clubStats(c.k).p * 0.0125 + flexOf(c.k).y + ballSpec().y + (c.k == 'driver' || c.k == 'wood' ? ballSpec().dr || 0 : 0)),
  pinDist = () => Math.hypot(hole.pin.x - ball.p.x, hole.pin.z - ball.p.z);
// a chip or a pitch into rising ground goes up as steeply as it takes to clear it
function liftOver(la, y) {
  const reach = clamp(pinDist() * 0.85, 4, y * 0.8),
    sx = Math.sin(aim),
    cz = Math.cos(aim),
    y0 = ball.p.y;
  let up = 0;
  for (let t = 0.5; t < reach * 0.8; t += t < 4 ? 0.5 : 1) {
    const g = W.hAt(ball.p.x + sx * t, ball.p.z - cz * t) - y0 + Math.min(0.7, 0.12 + t * 0.12);
    // height of a flight that lands at reach: t tan(a) (1 - t / reach)
    up = Math.max(up, g / (t * (1 - t / reach)));
  }
  return clamp(Math.atan(up) * DEG + 3, la, 60);
}
function planShot() {
  const c = clubNow();
  if (c.k == 'putter') return { y: TUNE.putt / 3, la: 0, rpm: 0 };
  const s = clubStats(c.k),
    y = clubYards(c),
    X = flexOf(c.k),
    B = ballSpec(),
    r = c.rpm * (1 + s.s * 0.035) * X.sp;
  if (shotType == 1) return { y: Math.min(50, y * 0.55), la: liftOver(36, Math.min(50, y * 0.55)), rpm: r * 0.72 * B.ch };
  if (shotType == 2) return { y: 25, la: liftOver(22, 25), rpm: 3200 * (1 + s.s * 0.03) * B.ch };
  return { y, la: c.la + X.la + B.la, rpm: r * B.sp };
}
// off the top of a mountain a ball hangs up far past its usual number. Only the holes marked high count it
function plunge(y, at = aim) {
  if (!W.def.high) return 0;
  let e = 0;
  for (let i = 0; i < 5; i++) {
    const D = y + e,
      drop = ball.p.y - W.top(ball.p.x + Math.sin(at) * D, ball.p.z - Math.cos(at) * D);
    e = Math.max(0, drop - 8) * (y > 200 ? 0.7 : 0.92);
  }
  return e;
}
// each lie: [distance kept, spin kept, extra scatter]
const LIES = {
  tee: [1, 1, 0.9],
  deck: [1, 0.8, 1.05],
  fairway: [1, 1, 1],
  fringe: [1, 0.95, 1],
  green: [1, 1, 1],
  rough: [0.9, 0.62, 1.25],
  'deep rough': [0.74, 0.4, 1.6],
  // the long dry grass on a farm
  tall: [0.62, 0.35, 1.8],
  corn: [0.52, 0.3, 1.9],
  snow: [0.6, 0.32, 1.75],
  ice: [0.95, 0.8, 1.3],
  path: [0.97, 0.9, 1.15],
  patch: [0.8, 0.5, 1.4],
  bunker: [0.86, 0.75, 1.35],
};
const lieRow = () => (W.def.farm && ball.lie == 'deep rough' ? LIES.tall : LIES[ball.lie]) || LIES.rough;
function lieFactors() {
  const l = [...lieRow()],
    k = clubNow().k;
  if (k == 'putter') return ball.lie == 'green' || ball.lie == 'fringe' ? [1, 1, 1] : [0.5, 1, 1.4];
  if (ball.lie == 'bunker' && (k == 'wood' || k == 'driver')) l[0] = 0.5;
  if ((ball.lie == 'deep rough' || ball.lie == 'corn' || ball.lie == 'snow') && (k == 'wood' || k == 'driver')) l[0] = 0.55;
  if (k == 'wedge' && l[0] < 1) l[0] = mix(l[0], 1, 0.45);
  if (k == 'driver' && ball.lie != 'tee') l[0] *= 0.9;
  if (ballSpec().ru) l[0] = mix(l[0], 1, ballSpec().ru);
  return l;
}
function newHole(keep) {
  const t = W.TEES[teeNow()],
    D = DIFF[levelNow()],
    sky = keep ? keep.sky : W.n == 1 && Math.random() < 0.3 ? 4 : 0,
    pi = keep ? keep.pi : (Math.random() * W.PINS.length) | 0,
    q = W.PINS[pi],
    wa = keep ? keep.wa : Math.random() * 6.283,
    ws = keep
      ? keep.ws
      : !save.holes && !eventKind()
        ? 1.5
        : Math.pow(Math.random(), 1.2) * D.wind + (W.def.windy || (W.def.swirl ? 3 : 1));
  weather = W.setSky(sky);
  W.warm(renderer, camera);
  hole = {
    pin: new V3(W.GREEN[0] + q[0], 0, -W.GREEN[1] - q[1]),
    pi,
    sky,
    wa,
    ws,
    n: 0,
    putts: 0,
    fir: null,
    gir: false,
    long: 0,
    tee: teeNow(),
    dif: levelNow(),
  };
  hole.pin.y = W.hAt(hole.pin.x, hole.pin.z);
  windVec.set(Math.sin(wa), 0, -Math.cos(wa)).multiplyScalar(ws * 0.489);
  W.pin.position.copy(hole.pin);
  W.pin.rotation.y = -wa + Math.PI / 2;
  sizeCup();
  fireworks = [];
  W.U.uGale.value = 0.25 + ws * 0.075;
  ball = { p: new V3(t[0], 0, -t[1]), v: new V3(), lie: 'tee', rpm: 0, tilt: 0, st: 'rest', fric: 1 };
  ball.p.y = W.hAt(ball.p.x, ball.p.z) + BALL_R;
  shot = null;
  swing = null;
  tracePath = [];
  clearMarks();
  dropIn = null;
}
const holeLen = (t, n = W.n) => W.len(n, t);
// first aim off the tee: the spot on the fairway's centre line that a drive reaches
function safeAim(y) {
  let best = [hole.pin.x, -hole.pin.z],
    m = 1e9;
  const D = pinDist();
  for (let i = 0; i < W.FW.length - 1; i++)
    for (let t = 0; t <= 1; t += 0.1) {
      const a = W.FW[i],
        b = W.FW[i + 1],
        x = mix(a[0], b[0], t),
        d = mix(a[1], b[1], t),
        e = Math.abs(Math.hypot(x - ball.p.x, d + ball.p.z) - y);
      if (Math.hypot(hole.pin.x - x, hole.pin.z + d) > D - 20) continue;
      if (e < m) {
        m = e;
        best = [x, d];
      }
    }
  return best;
}
// ===== reading the green: a grid squared up to the putt, with dots that run downhill =====
const DOTS = 900,
  dotPos = new Float32Array(DOTS * 3),
  dotCol = new Float32Array(DOTS * 3),
  dotGeo = new THREE.BufferGeometry();
let dotList = [];
dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPos, 3));
dotGeo.setAttribute('color', new THREE.BufferAttribute(dotCol, 3));
const dotImage = document.createElement('canvas');
dotImage.width = dotImage.height = 64;
{
  const c = dotImage.getContext('2d');
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(32, 32, 24, 0, 7);
  c.fill();
}
const beads = new THREE.Points(
  dotGeo,
  new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(dotImage),
    size: 0.1,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.3,
  }),
);
beads.frustumCulled = false;
beads.visible = false;
W.scene.add(beads);
const slopeColor = sl => {
  const a = [0.86, 1, 0.92],
    b = [0.97, 0.76, 0.22],
    c = [0.92, 0.24, 0.12],
    t = sm(0.008, 0.018, sl),
    u = sm(0.02, 0.034, sl);
  return a.map((v, i) => mix(mix(v, b[i], t), c[i], u));
};
function drawGrid() {
  const d = pinDist(),
    D = Math.min(d, 34),
    cell = d < 5 ? 0.6 : d < 12 ? 1 : 1.4,
    ux = (hole.pin.x - ball.p.x) / d,
    uz = (hole.pin.z - ball.p.z) / d;
  W.U.uGo.value.set(hole.pin.x, hole.pin.z, ux, uz);
  W.U.uGc.value.set(cell, D + cell * 2, cell * 3.4);
  beads.material.size = 0.1 + Math.min(0.1, d * 0.005);
  dotList = [];
  const n0 = Math.ceil((-cell * 3) / cell),
    n1 = Math.floor((D + cell * 2) / cell),
    m = 3;
  for (let i = n0; i <= n1; i++)
    for (let j = -m; j <= m; j++)
      for (const ax of [0, 1]) {
        if (dotList.length >= DOTS) break;
        const a = -i * cell,
          b = j * cell,
          gx = hole.pin.x + ux * (a + (ax ? 0 : cell / 2)) - uz * (b + (ax ? cell / 2 : 0)),
          gz = hole.pin.z + uz * (a + (ax ? 0 : cell / 2)) + ux * (b + (ax ? cell / 2 : 0));
        if ((d < 12 && (i + j + ax) % 2) || (ax && j == m) || W.sd(gx, gz).g > -0.15) continue;
        const g = W.grad(gx, gz),
          dx = ax ? -uz : ux,
          dz = ax ? ux : uz,
          k = -(g[0] * dx + g[1] * dz);
        if (Math.abs(k) < 0.0025) continue;
        dotList.push({
          x: hole.pin.x + ux * a - uz * b,
          z: hole.pin.z + uz * a + ux * b,
          dx: dx * cell,
          dz: dz * cell,
          v: (Math.sign(k) * (0.12 + Math.abs(k) * 46)) / cell,
          o: Math.random(),
        });
        dotCol.set(slopeColor(Math.hypot(g[0], g[1])), (dotList.length - 1) * 3);
      }
  dotGeo.setDrawRange(0, dotList.length);
  dotGeo.attributes.color.needsUpdate = true;
}
function moveDots(dt) {
  for (let i = 0; i < dotList.length; i++) {
    const b = dotList[i];
    b.o = (((b.o + b.v * dt) % 1) + 1) % 1;
    const x = b.x + b.dx * b.o,
      z = b.z + b.dz * b.o;
    dotPos[i * 3] = x;
    dotPos[i * 3 + 1] = W.hAt(x, z) + 0.02;
    dotPos[i * 3 + 2] = z;
  }
  dotGeo.attributes.position.needsUpdate = true;
}
// ===== the aim line: straight, on the ground, as long as the putt would roll on a flat green =====
const AIM_SEGS = 44,
  aimPos = new Float32Array(AIM_SEGS * 12),
  aimGeo = new THREE.BufferGeometry();
aimGeo.setAttribute('position', new THREE.BufferAttribute(aimPos, 3));
{
  const ix = [];
  for (let i = 0; i < AIM_SEGS; i++) {
    const a = i * 4;
    ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  aimGeo.setIndex(ix);
}
const aimMesh = new THREE.Mesh(
  aimGeo,
  new THREE.MeshBasicMaterial({
    color: 0xf7f0d8,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
aimMesh.frustumCulled = false;
aimMesh.visible = false;
W.scene.add(aimMesh);
const aimEnd = new THREE.Mesh(
  new THREE.RingGeometry(0.1, 0.15, 32).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xf2bf4a, transparent: true, depthTest: false, depthWrite: false }),
);
aimEnd.visible = false;
W.scene.add(aimEnd);
const aimTip = new V3();
function aimLine(len, pull) {
  const ux = Math.sin(aim),
    uz = -Math.cos(aim),
    n = Math.min(AIM_SEGS, Math.max(1, Math.ceil(len / 0.36))),
    st_ = len / n,
    w = pull ? 0.032 : 0.02;
  for (let i = 0; i < AIM_SEGS; i++) {
    const a = 0.12 + i * st_,
      b = Math.min(len, a + st_ * (pull ? 0.72 : 0.5));
    for (let j = 0; j < 4; j++) {
      const q = j < 2 ? a : b,
        s = j % 2 ? w : -w,
        x = ball.p.x + ux * q - uz * s,
        z = ball.p.z + uz * q + ux * s;
      aimPos.set(i < n && b > a ? [x, W.hAt(x, z) + 0.022, z] : [0, -99, 0], i * 12 + j * 3);
    }
  }
  aimGeo.attributes.position.needsUpdate = true;
  aimMesh.material.color.setHex(pull ? 0xf2bf4a : 0xf7f0d8);
  aimTip.set(ball.p.x + ux * len, 0, ball.p.z + uz * len);
  aimTip.y = W.hAt(aimTip.x, aimTip.z) + 0.03;
  aimEnd.position.copy(aimTip);
}
const bagLimit = () =>
    round && (round.tour ? TOUR.events[round.tour.e].bag : round.ch ? round.ch.bag : round.tw == 'three' ? [1, 6, 10] : null),
  allowedClub = i => {
    const b = bagLimit();
    if (!b || b.includes(i)) return i;
    return b.filter(q => q < 10).sort((a, c) => Math.abs(a - i) - Math.abs(c - i))[0];
  };
function setup() {
  mode = 'aim';
  placeHoop();
  overhead = false;
  fastForward = false;
  airTouch = null;
  whirl = 0;
  $('hud').classList.remove('swg');
  WHOOSH.set(0, 0);
  swing = null;
  shot = null;
  tracePath = [];
  traceGeo.setDrawRange(0, 0);
  const d = pinDist();
  ball.st = 'rest';
  ball.v.set(0, 0, 0);
  shotType = 0;
  const ch_ = round && round.ch;
  if (ball.lie == 'tee' && W.par > 3 && !(ch_ && (ch_.to || ch_.ring))) {
    clubIdx = allowedClub(W.def.lay != null ? W.def.lay : teeNow() == 'white' ? 1 : 0);
    // a green well inside driver range: take the 3-wood when that lands closer to the flag
    if (W.def.real && clubIdx == 0 && Math.abs(clubYards(CLUB_LIST[1]) - d) < Math.abs(clubYards(CLUB_LIST[0]) - d))
      clubIdx = allowedClub(1);
    const q = safeAim(clubYards(CLUB_LIST[clubIdx]) + 15);
    aim = Math.atan2(q[0] - ball.p.x, q[1] + ball.p.z);
  } else {
    aim = Math.atan2(hole.pin.x - ball.p.x, -(hole.pin.z - ball.p.z));
    if (ball.lie == 'green' || (ball.lie == 'fringe' && d < 18)) clubIdx = 10;
    else {
      const f = lieRow()[0];
      clubIdx = 1;
      for (let i = 9; i > 0; i--)
        if (clubYards(CLUB_LIST[i]) * f + plunge(clubYards(CLUB_LIST[i]) * f) >= d - 4) {
          clubIdx = i;
          break;
        }
      if (ball.lie != 'fairway' && clubIdx < 2) clubIdx = 2;
      if (ball.lie == 'corn' && clubIdx < 5) clubIdx = 5;
      clubIdx = allowedClub(clubIdx);
      shotType = clubIdx > 7 ? (d < 22 ? 2 : d < 46 ? 1 : 0) : 0;
      if (clubIdx < 3 && d > clubYards(CLUB_LIST[clubIdx]) * f + 12 && !(ch_ && ch_.ring)) {
        const q = safeAim(clubYards(CLUB_LIST[clubIdx]) * f + 10);
        aim = Math.atan2(q[0] - ball.p.x, q[1] + ball.p.z);
      }
    }
  }
  ball.p.y = W.hAt(ball.p.x, ball.p.z) + BALL_R + (ball.lie == 'tee' ? 0.05 : 0);
  W.plant(ball.p.x, ball.p.z, Math.sin(aim), -Math.cos(aim));
  hole.alt = null;
  $('stats').hidden = true;
  $('bar').hidden = $('airB').hidden = false;
  $('hub').hidden = $('tabs').hidden = true;
  // whatever was open, a menu page or a sheet, is out of the way before a shot
  for (const i of [
    'home',
    'end',
    'intro',
    'cheer',
    'tour',
    'trail',
    'bag',
    'slots',
    'goals',
    'prog',
    'setS',
    'keepS',
    'balS',
    'frS',
    'tuS',
  ])
    if ($(i)) $(i).hidden = true;
  $('hud').hidden = false;
  hud();
  drawGrid();
  snapCamera = true;
  if (ball.lie == 'tee') placeBag();
  if (canSave()) {
    keepRound();
    saveGame();
  }
  coach();
  if (!$('coach').className)
    tip(
      save.told < 2 || (clubIdx == 10 && save.holes < 4)
        ? clubIdx == 10
          ? 'Pull back and let go. Dots run downhill: faster and redder means steeper. Aim uphill of the hole.'
          : 'Pull down and swipe up through the ball in one motion. Touch the upper left or right to aim.'
        : '',
    );
}
const tip = t => {
  if (inLesson()) t = ''; // the lesson has its own card
  $('tip').textContent = t;
  $('tip').classList.toggle('pt', mode == 'aim' && clubIdx == 10);
};
// the very first hole teaches itself, one thing at a time: aim, then the swing, then the putt
let coachStep = 0;
function coach() {
  if (inLesson()) return lessonCard();
  $('lsn').hidden = true;
  let c = '';
  if (!save.holes && save.lrn != 2 && !eventKind() && mode == 'aim')
    c = clubIdx == 10 ? (hole.putts < 2 ? 'putt' : '') : coachStep < 1 && !hole.n ? 'aim' : hole.n < 3 ? 'swing' : '';
  $('coach').className = c;
  $('hud').classList.toggle('tA', c == 'aim');
  if (c)
    tip(
      {
        aim: 'First, aim. Touch the left or right side of the screen. Hold it to turn faster.',
        swing: 'Now swing. Thumb low, pull down, then swipe up through the ball in one motion.',
        putt: 'Pull back, then let go. A longer pull rolls farther. Dots run downhill.',
      }[c],
    );
}
let msgTimer;
function msg(t, ms = 1700) {
  $('msg').innerHTML = t ? `<span class="${t.length > 14 ? 'sm' : ''}">${t}</span>` : '';
  $('msg').style.opacity = t ? 1 : 0;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => {
    $('msg').style.opacity = 0;
  }, ms);
}
const holeNum = n => (n % 9) + 1,
  LIE_NAMES = {
    tee: 'Tee box',
    deck: 'Boardwalk',
    fairway: 'Fairway',
    fringe: 'Fringe',
    green: 'Green',
    rough: 'Rough',
    'deep rough': 'Deep rough',
    corn: 'Corn',
    snow: 'Deep snow',
    ice: 'Ice',
    path: 'Cart path',
    patch: 'Pumpkin patch',
    bunker: 'Bunker',
  };
const lieName = l =>
  (W.def.dry && { 'deep rough': 'Desert', bunker: 'Sand' }[l]) ||
  (W.def.farm && l == 'deep rough' && 'Tall grass') ||
  (W.def.real && l == 'deep rough' && 'Dry grass') ||
  (W.def.snow && l == 'rough' && 'Light snow') ||
  LIE_NAMES[l];
let clubPicKey = '';
const toPar = () => {
  if (!round || !round.all || !round.sc.length) return null;
  return round.sc.reduce((a, b, i) => a + b - W.HOLES[round.list[i]].par, 0);
};
const drawWind = () => {
  if (clubIdx == 10) return;
  const g = gustAt(clock, gustCalc);
  $('windT').textContent = Math.round(g.s);
  $('windA').style.opacity = 1; // a level putt hides it
  $('windA').setAttribute('transform', `rotate(${((g.a - aim) * DEG).toFixed(1)})`);
  W.pin.rotation.y = -g.a + Math.PI / 2;
};
function hud() {
  const c = clubNow(),
    d = pinDist(),
    p = planShot(),
    pt = c.k == 'putter',
    dh = (hole.pin.y - ball.p.y) * 3,
    f = lieFactors()[0];
  $('toPin').textContent = Math.round(pt ? d * 3 : d);
  $('unit').textContent = pt ? 'feet' : 'yards';
  $('airB').classList.toggle('on', overhead);
  $('airB').setAttribute('aria-label', overhead ? 'Back to ball' : 'See landing');
  $('airT').hidden = !overhead;
  const inch = Math.round(dh * 12);
  if (pt) {
    $('windT').textContent = Math.abs(inch) < 1 ? 'Level' : Math.abs(inch);
    $('windA').setAttribute('transform', `rotate(${inch < 0 ? 180 : 0})`);
    $('windA').style.opacity = Math.abs(inch) < 1 ? 0 : 1;
  }
  drawWind();
  $('windU').textContent = pt ? (Math.abs(inch) < 1 ? '' : 'in') : '';
  $('wind').setAttribute('aria-label', pt ? `${Math.abs(inch)} inches ${inch < 0 ? 'downhill' : 'uphill'}` : 'Wind');
  $('cN').textContent = c.n;
  {
    const c_ = !pt && levelNow() == 'casual' && f < 0.985;
    $('cY').textContent = pt ? '' : c_ ? `${Math.round(p.y)}, plays ${Math.round(p.y * f)}` : `${Math.round(p.y)} yds`;
    $('cY').hidden = !c_;
    $('clubs').classList.toggle('ly', c_);
  }
  findCarries();
  $('typeB').textContent = SHOT_TYPES[shotType];
  $('typeB').hidden = pt || clubIdx < 7;
  $('bar').classList.toggle('wd', !(pt || clubIdx < 7));
  setHead(c.k);
  {
    const id = [c.k, lineOf(c.k), fitOf(c.k).h].join();
    if (clubPicKey != id) {
      clubPicKey = id;
      $('cP').src = CLUBS.pic(renderer, c.k, lineOf(c.k), fitOf(c.k).h);
    }
  }
  drawLanding();
}
// from above: how far to clear the water, reach the sand, or run out of fairway, along the line you are on
let carryMarks = [];
function findCarries() {
  carryMarks = [];
  if (overhead && clubIdx != 10 && mode == 'aim') {
    const y = planShot().y,
      sx = Math.sin(aim),
      cz = Math.cos(aim),
      L = Math.min(y * 1.3 + 25, pinDist() + 30),
      C = [];
    let a = '',
      w0 = 0,
      f = 0;
    for (let d = 4; d <= L; d += 2) {
      const x = ball.p.x + sx * d,
        z = ball.p.z - cz * d,
        l = W.lie(x, z);
      if (l == 'ob') break;
      if (a == 'water' && l != 'water' && d - w0 > 5) C.push([d, `${d} to clear`]);
      if (l == 'water' && a != 'water') w0 = d;
      if (l == 'bunker' && a != 'bunker') C.push([d, `${d} to sand`]);
      if (l == 'fairway') f = d;
      else if (a == 'fairway' && d > 90 && l != 'fringe' && l != 'green' && l != 'bunker') C.push([d, `${d} fairway ends`]);
      a = l;
    }
    C.sort((p, q) => Math.abs(p[0] - y) - Math.abs(q[0] - y));
    for (const q of C) if (carryMarks.length < 3 && !carryMarks.some(r => Math.abs(r[0] - q[0]) < 7)) carryMarks.push(q);
    for (const q of carryMarks) {
      q.p = new V3(ball.p.x + sx * q[0], 0, ball.p.z - cz * q[0]);
      q.p.y = W.top(q.p.x, q.p.z);
    }
  }
  for (let i = 0; i < 3; i++) {
    const e = $('cr' + i);
    e.hidden = !carryMarks[i];
    if (carryMarks[i]) e.firstChild.textContent = carryMarks[i][1];
  }
}
function placeCarries() {
  if (!carryMarks.length) return;
  if (!overhead || mode != 'aim') return findCarries();
  const y = [],
    pt = p => {
      proj.copy(p).project(camera);
      return ((1 - proj.y) / 2) * VH;
    };
  y.push(pt(landPos) + 22, pt(hole.pin) - 24);
  carryMarks.forEach((q, i) => {
    const v = pt(q.p) - 10,
      ok = !y.some(a => Math.abs(a - v) < 27);
    placeLabel('cr' + i, q.p, 0);
    if (ok) y.push(v);
    else $('cr' + i).style.opacity = 0;
  });
}
// the landing ring ignores wind, slope and lie on purpose (but not a drop off a mountain)
const landPos = new V3();
const landGlow = new THREE.Mesh(
  new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(1.,.82,.32,.26*pow(1.-h,1.6));}',
  }),
);
W.scene.add(landGlow);
function drawLanding() {
  const p = { ...planShot() },
    c = clubNow(),
    z = W.U.uZone.value;
  if (c.k == 'putter') {
    z.w = 0;
    $('zoneL').hidden = true;
    return;
  }
  const r = clamp(
    p.y *
      0.055 *
      (1 - clubStats(c.k).f * 0.05) *
      flexOf(c.k).fg *
      (levelNow() == 'casual' ? 0.8 : levelNow() == 'tour' ? 1.2 : 1),
    1.2,
    20,
  );
  p.y += plunge(p.y);
  landPos.set(ball.p.x + Math.sin(aim) * p.y, 0, ball.p.z - Math.cos(aim) * p.y);
  landPos.y = W.top(landPos.x, landPos.z);
  z.set(landPos.x, landPos.z, r, 1);
  landGlow.position.set(landPos.x, landPos.y, landPos.z);
  landGlow.scale.set(r, clamp(p.y * 0.018, 0.25, 3.2), r);
  const lv = Math.hypot(hole.pin.x - landPos.x, hole.pin.z - landPos.z);
  $('zoneL').firstChild.textContent = overhead ? `${Math.round(p.y)}, leaves ${Math.round(lv)}` : Math.round(p.y);
  $('zoneL').hidden = false;
}
