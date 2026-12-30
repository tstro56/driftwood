// Driftwood: The daily challenge and the 48 stops on the trail.
'use strict';

// ===== the daily challenge: the date decides everything, so everyone gets the same one =====
const TWISTS = {
  gale: ['Gale', '25 mph wind'],
  three: ['Three clubs', '3-wood, 8-iron, putter'],
  cup: ['Big cup', 'Triple-width cup'],
  fast: ['Fast greens', 'Putts roll 50% farther'],
};
const today = () => {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
};
const seededRandom = q => () => {
  q = (q + 0x6d2b79f5) | 0;
  let t = Math.imul(q ^ (q >>> 15), 1 | q);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function dailyPlan(D = today()) {
  const r = seededRandom(D * 7919 + 13);
  r();
  // 45 holes since the home course joined: the first 36, then Yosemite Lakes
  const M = D >= 20816 ? 45 : 9,
    q = seededRandom(((D / M) | 0) * 104729 + 7),
    o = Array.from({ length: M }, (_, i) => i);
  q();
  for (let i = M - 1; i; i--) {
    const j = (q() * (i + 1)) | 0;
    [o[i], o[j]] = [o[j], o[i]];
  }
  const kind = ['twist', 'pin', 'putt'][D % 3],
    h = o[D % M] + (o[D % M] > 35 ? 27 : 0),
    tw = kind == 'twist' ? Object.keys(TWISTS)[((D / 3) | 0) % 4] : null;
  return {
    D,
    kind,
    h,
    tw,
    r,
    pi: (r() * 6) | 0,
    wa: r() * 6.283,
    ws: tw == 'gale' ? 25 : 2 + r() * 8,
    n: kind == 'pin' ? 'Closest to the pin' : kind == 'putt' ? 'Putting test' : TWISTS[tw][0],
    d:
      kind == 'pin'
        ? `One shot at ${W.HOLES[h].name}`
        : kind == 'putt'
          ? `Five putts at ${W.HOLES[h].name}`
          : `${W.HOLES[h].name}. ${TWISTS[tw][1]}`,
  };
}
const feetText = v => (v < 1 ? `${Math.max(1, Math.round(v * 12))} in` : `${v.toFixed(v < 10 ? 1 : 0)} ft`),
  dailyText = (p, v) =>
    p.kind == 'pin' ? (v == 0 ? 'Holed it' : feetText(v)) : p.kind == 'putt' ? `${v} putts` : `${v} stroke${v == 1 ? '' : 's'}`;
function startDaily(D) {
  const p = dailyPlan(D),
    r = p.r;
  round = { day: p.kind, tw: p.tw, D: p.D, list: [p.h], sc: [], at: [] };
  pendingWins = [];
  W.load(p.h);
  newHole({ sky: 0, pi: p.pi, wa: p.wa, ws: p.ws });
  if (p.tw == 'cup') hole.cupx = 3;
  if (p.tw == 'fast') hole.fast = 0.66;
  sizeCup();
  if (p.kind == 'pin') {
    if (W.par > 3) {
      const c = [];
      for (let i = 0; i < W.FW.length - 1; i++)
        for (let t = 0; t < 1; t += 0.1) {
          const a = W.FW[i],
            b = W.FW[i + 1],
            x = mix(a[0], b[0], t),
            d = mix(a[1], b[1], t),
            q = Math.hypot(hole.pin.x - x, hole.pin.z + d);
          if (q > 75 && q < 180 && W.lie(x, -d) == 'fairway') c.push([x, d]);
        }
      const q = c[(r() * c.length) | 0] || [W.GREEN[0], W.GREEN[1] - 110];
      ball.p.set(q[0], 0, -q[1]);
      ball.lie = W.lie(ball.p.x, ball.p.z);
      ball.p.y = W.hAt(ball.p.x, ball.p.z) + BALL_R;
    }
    setup();
    msg('One shot. Get it close.', 2200);
  } else if (p.kind == 'putt') {
    round.at = puttsAt([7, 13, 21, 32, 46], r);
    nextPutt();
  } else intro();
}
// somewhere on the green each distance away; brk picks the spot with the most sideways slope
function puttsAt(L, r, brk) {
  return L.map(f => {
    let b = null,
      m = 9;
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.283,
        ux = Math.cos(a),
        uz = Math.sin(a),
        x = hole.pin.x + (ux * f) / 3,
        z = hole.pin.z + (uz * f) / 3,
        g = W.sd(x, z).g;
      if (g < -0.9) {
        if (!brk) {
          b = [x, z];
          break;
        }
        let c = 0;
        for (const t of [0.25, 0.5, 0.75]) {
          const q = W.grad(hole.pin.x + ((ux * f) / 3) * t, hole.pin.z + ((uz * f) / 3) * t);
          c += Math.abs(-q[0] * uz + q[1] * ux);
        }
        if (-c < m) {
          m = -c;
          b = [x, z];
        }
      } else if (m > 0 && g < m) {
        m = g;
        b = [x, z];
      }
    }
    return b;
  });
}
function nextPutt() {
  const q = round.at[round.sc.length];
  hole.n = hole.putts = 0;
  ball.p.set(q[0], 0, q[1]);
  ball.lie = 'green';
  ball.p.y = W.hAt(q[0], q[1]) + BALL_R;
  setup();
  msg(
    round.ch && round.ch.t == 'streak'
      ? `${feetText(pinDist() * 3)}, ${round.sc.length} in a row`
      : `Putt ${round.sc.length + 1} of ${round.at.length}`,
    1300,
  );
}
// the hole is a flat disc that looks down into itself: soil, white liner, dark floor, and the ball once it has dropped
const cupMat = new THREE.ShaderMaterial({
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
  uniforms: {
    C: { value: new V3() },
    R: { value: 0.075 },
    b: { value: new V3(0, -9, 0) },
    r: { value: 0.03 },
    K: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader:
    'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `varying vec3 p;uniform vec3 C,b,K;uniform float R,r;const float D=.105;void main(){vec3 o=p-C,d=normalize(p-cameraPosition);float A=max(1e-5,dot(d.xz,d.xz)),B=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-R*R,t=(-B+sqrt(max(0.,B*B-A*c)))/A,f=(-D-o.y)/min(d.y,-1e-4);vec3 k;
 if(t<f){vec3 h=o+d*t;float s=.62+.38*dot(normalize(h.xz),vec2(.55,.83)),e=1.-smoothstep(-.018,-.013,h.y);k=mix(vec3(.38,.25,.14),vec3(.98,.98,.93)*(.60+.40*smoothstep(-D,-.01,h.y)),e)*s;}else{vec3 h=o+d*f;k=vec3(.30,.31,.29)*(1.-.45*smoothstep(0.,R,length(h.xz-vec2(.02))));f=min(f,t);}
 k=mix(k,vec3(.043,.059,.043),smoothstep(2.6,6.5,distance(p,cameraPosition)));vec3 q=o-b;float h=dot(q,d),g=h*h-dot(q,q)+r*r;if(g>0.){float z=-h-sqrt(g);if(z>0.&&z<min(t,f)+.01){vec3 n=(q+d*z)/r;k=K*(.42+.58*clamp(n.y*.8+n.x*.25+.2,0.,1.))*mix(.80,1.,smoothstep(-D,0.,b.y));}}gl_FragColor=vec4(k,1.);}`,
});
W.pin.children[1].material = cupMat;
let dropIn = null,
  pinShake = 0;
function startDrop(vx, vz) {
  const x = ball.p.x - hole.pin.x,
    z = ball.p.z - hole.pin.z,
    R = 0.075 * (hole.cupx || 1),
    r = BALL_R * 1.35,
    q = Math.hypot(x, z) || 1,
    m = Math.min(1, (R - r * 0.6) / q),
    u = Math.hypot(vx, vz) || 1,
    k = Math.min(1, 1.5 / u);
  dropIn = {
    f0: clamp(u / 2.8, 0, 1),
    t: 0,
    n: 0,
    x: x * m,
    z: z * m,
    y: BALL_R,
    vx: vx * k,
    vy: 0,
    vz: vz * k,
    R,
    r,
    ux: vx / u,
    uz: vz / u,
  };
  if (u < 0.02) {
    dropIn.ux = Math.sin(aim);
    dropIn.uz = -Math.cos(aim);
  }
}
function stepDrop(dt) {
  if (!dropIn) return;
  dropIn.t += dt;
  const d = dropIn;
  if (d.t < 1.7) {
    const n = 6,
      h = (dt * (lessMotion.matches ? 1 : 0.62)) / n;
    for (let i = 0; i < n; i++) {
      d.vy -= 10.73 * h;
      d.x += d.vx * h;
      d.y += d.vy * h;
      d.z += d.vz * h;
      const L = Math.hypot(d.x, d.z),
        W_ = d.R - d.r;
      let hit = 0;
      if (d.y < d.r && L > W_) {
        const nx = d.x / L,
          nz = d.z / L,
          v = d.vx * nx + d.vz * nz;
        d.x = nx * W_;
        d.z = nz * W_;
        if (v > 0) {
          hit = v;
          d.vx -= nx * v * 1.55;
          d.vz -= nz * v * 1.55;
        }
      }
      if (L < 0.013 + d.r && L > 1e-4) {
        const nx = d.x / L,
          nz = d.z / L,
          v = d.vx * nx + d.vz * nz;
        d.x = nx * (0.013 + d.r);
        d.z = nz * (0.013 + d.r);
        if (v < 0) {
          hit = Math.max(hit, -v);
          d.vx -= nx * v * 1.4;
          d.vz -= nz * v * 1.4;
          pinShake = Math.max(pinShake, -v * 0.02);
        }
      }
      if (d.y < -0.105 + d.r) {
        d.y = -0.105 + d.r;
        if (d.vy < -0.12) {
          hit = Math.max(hit, -d.vy);
          d.vy *= -0.42;
          d.vx *= 0.7;
          d.vz *= 0.7;
          if (!d.f) {
            d.f = 1;
            buzz(16);
          }
        } else {
          d.vy = 0;
          d.vx *= 0.96;
          d.vz *= 0.96;
        }
      }
      if (hit > 0.16 && d.t - (d.s || -1) > 0.035) {
        d.s = d.t;
        SND.knock(clamp(hit * 0.32, 0.05, 0.4), d.f0, d.n);
        d.n++;
      }
    }
  }
  ball.p.set(hole.pin.x + d.x, hole.pin.y + 0.012 + d.y, hole.pin.z + d.z);
}
const sizeCup = () => {
  const c = hole.cupx || 1;
  W.pin.children[1].scale.setScalar(c);
  W.pin.children[2].scale.setScalar(c);
};
function dailyDone(v) {
  if (round.ch) return challengeStep(v);
  const p = dailyPlan(round.D),
    K = save.k;
  if (p.kind == 'putt') {
    round.sc.push(v);
    if (round.sc.length < round.at.length) return wipeTo(nextPutt, true);
    v = round.sc.reduce((a, b) => a + b, 0);
  }
  const o = save.day && save.day.d == p.D ? save.day : { d: p.D, best: null, n: 0 },
    first = v != null && o.best == null && (K.last | 0) < p.D,
    top = v != null && (o.best == null || v < o.best),
    was = o.best;
  save.day = { d: p.D, best: top ? v : o.best, n: o.n + 1 };
  if (first) {
    K.days = (K.days | 0) + 1;
    K.str = K.last == p.D - 1 ? (K.str | 0) + 1 : 1;
    K.strB = Math.max(K.strB | 0, K.str);
    K.last = p.D;
    save.coins += 75;
    addXp(100);
    tally('day');
  }
  const won = [...pendingWins, ...checkGoals()];
  pendingWins = [];
  saveGame();
  SND.coin();
  mode = 'end';
  $('hud').hidden = true;
  $('eT').className = top ? 'red' : '';
  $('eT').textContent = v == null ? 'No score' : dailyText(p, v);
  $('eS').textContent =
    v == null
      ? 'That one is lost. Tries are unlimited, so go again.'
      : first
        ? 'First score of the day.'
        : top && was != null
          ? `New best today. You had ${dailyText(p, was).toLowerCase()}.`
          : `Your best today is ${dailyText(p, save.day.best).toLowerCase()}.`;
  $('eL').innerHTML =
    prizes(won) +
    gainRows() +
    `<div class="ln"><span>${p.n}</span><b>${W.def.name}</b></div>` +
    (p.kind == 'putt' ? `<div class="ln"><span>Each putt</span><b>${round.sc.join(', ')}</b></div>` : '') +
    (K.str > 1 && K.last == p.D ? `<div class="ln"><span>Days in a row</span><b>${K.str}</b></div>` : '');
  $('eC').classList.toggle('coin', first);
  $('eM').innerHTML = '';
  $('eC').textContent = first ? '75 coins for today. A new challenge tomorrow.' : 'Same challenge for everyone until midnight.';
  $('again').textContent = 'Try again';
  $('eSl').textContent = 'Challenges';
  $('end').hidden = false;
  $('eL').scrollTop = $('end').scrollTop = 0;
}

// ===== the trail: 48 challenges, up to three stars each, every one with its prizes on show =====
const CHALLENGES = TRAIL.CH,
  TRAIL_ORDER = TRAIL.ord,
  trailPos = i => TRAIL_ORDER.indexOf(i);
const starTotal = () => Object.values(save.ch).reduce((a, b) => a + b, 0),
  stretchOf = i => (i / 8) | 0,
  stretchOpen = p =>
    p > 4
      ? true
      : p == 4
        ? !!save.frost
        : p == 3
          ? !!save.farm
          : p == 2
            ? !!save.desert || starTotal() >= TRAIL.gate[2]
            : starTotal() >= TRAIL.gate[p];
const tryCount = c => (c.k == 'putts' ? c.at.length : c.balls),
  trailScoreText = (c, v) =>
    c.k == 'round'
      ? v == 0
        ? 'Even par'
        : v > 0
          ? `${v} over par`
          : `${-v} under par`
      : c.t == 'long'
        ? v
          ? `${v} yards`
          : 'No drive on the fairway'
        : c.t == 'total'
          ? `${v} putts`
          : c.t == 'streak'
            ? `${v} in a row`
            : `${v} of ${tryCount(c)}`;
const trailNeedText = (c, v) =>
  c.k == 'round'
    ? v == 0
      ? 'Even par'
      : v > 0
        ? `+${v}`
        : `${v}`
    : c.t == 'long'
      ? `${v} yds`
      : c.t == 'total'
        ? `${v} putts`
        : c.t == 'streak'
          ? `${v} in a row`
          : `${v} of ${tryCount(c)}`;
const trailSoFar = () => {
  const c = round.ch,
    L = round.sc;
  if (c.k == 'round') {
    const v = L.reduce((a, b, i) => a + b - W.HOLES[round.list[i]].par, 0);
    return v == 0 ? 'Even' : v > 0 ? `+${v}` : v;
  }
  return c.t == 'long' ? `${Math.max(0, ...L)} yds` : L.reduce((a, b) => a + b, 0);
};
function startChallenge(i) {
  $('trail').hidden = $('chS').hidden = true;
  if (CHALLENGES[i].k == 'round') save.tru = null;
  const c = CHALLENGES[i],
    r = seededRandom(i * 7919 + 77);
  r();
  round = { ch: c, ci: i, r, list: [].concat(c.h), sc: [], at: [], wa: r() * 6.283 };
  pendingWins = [];
  challengeHole(0);
}
function resumeChallenge() {
  const q = save.tru,
    c = CHALLENGES[q.ci];
  $('trail').hidden = $('chS').hidden = true;
  round = { ch: c, ci: q.ci, r: seededRandom(q.ci * 7919 + 77), list: [].concat(c.h), sc: q.RD.sc, at: [], wa: q.RD.wa };
  pendingWins = [];
  challengeHole(round.sc.length, q.next != null ? null : q);
}
function challengeHole(j, k) {
  const c = round.ch;
  W.load(round.list[j]);
  newHole({ sky: 0, pi: (round.ci * 5 + j * 2) % 6, wa: round.wa + j * 2.1, ws: c.ws ?? 2.5 + (round.ci % 4) });
  if (c.cup) hole.cupx = c.cup;
  if (c.fast) hole.fast = c.fast;
  if (c.to) {
    hole.pin.set(c.to[0], W.hAt(c.to[0], -c.to[1]), -c.to[1]);
    W.pin.position.copy(hole.pin);
  }
  sizeCup();
  if (k) {
    const o = k.H;
    Object.assign(hole, {
      n: o.n,
      putts: o.putts,
      fir: o.fir,
      gir: o.gir,
      long: o.long,
      sand: o.sand,
      rk: o.rk,
      corn: o.corn,
      skate: o.skate,
    });
    ball.p.fromArray(k.b);
    ball.lie = W.lie(ball.p.x, ball.p.z);
    setup();
    return k.in && backInCup();
  }
  if (c.k == 'round') intro();
  else if (c.k == 'putts') {
    round.at = puttsAt(c.at, round.r, c.brk);
    nextPutt();
  } else challengeShot();
}
function challengeShot() {
  const c = round.ch,
    j = round.sc.length,
    q = c.from ? c.from[j % c.from.length] : W.TEES[teeNow()];
  hole.n = hole.putts = 0;
  ball.p.set(q[0], 0, -q[1]);
  ball.lie = c.from ? W.lie(q[0], -q[1]) : 'tee';
  ball.p.y = W.hAt(q[0], -q[1]) + BALL_R;
  setup();
  if (hoop && hoop.t) tip(hoop.t);
  const m = round.sc.reduce((a, b) => a + b, 0);
  msg(c.t == 'long' ? `Drive ${j + 1} of ${c.balls}` : `Ball ${j + 1} of ${c.balls}` + (j ? `, ${m} good` : ''), 1500);
}
function judgeShot() {
  const c = round.ch,
    s = shot,
    d = pinDist(),
    l = ball.lie,
    In = ball.st == 'in',
    y = Math.round(Math.hypot(ball.p.x - s.from.x, ball.p.z - s.from.z)),
    sh = l == 'fairway' || l == 'green' || In;
  if (c.t == 'ring') return s.ring ? [1, 'Through it!'] : [0, 'Missed it'];
  if (s.pen) return [0, c.t == 'long' ? 'No score' : 'Missed it'];
  if (c.t == 'thru')
    return s.thru
      ? sh
        ? [1, 'Through and safe']
        : [0, `Through, but in the ${lieName(l).toLowerCase()}`]
      : [0, 'Missed the bridge'];
  if (c.t == 'long') return sh || c.any ? [y, `${y} yards`] : [0, `${lieName(l)}, no score`];
  if (c.t == 'green') return In || l == 'green' ? [1, In ? 'Holed it!' : 'On the green'] : [0, 'Missed the green'];
  if (c.t == 'near') return In || d <= c.r ? [1, In ? 'Holed it!' : `${feetText(d * 3)}, good`] : [0, `${feetText(d * 3)} away`];
  return sh ? [1, 'Found the fairway'] : [0, lieName(l)];
}
function challengeStep(v) {
  if (inLesson()) return lessonShot();
  const c = round.ch,
    L = round.sc;
  if (c.k == 'shots') {
    L.push(v);
    if (L.length < c.balls) return wipeTo(challengeShot, true);
    return challengeEnd(c.t == 'long' ? Math.max(...L) : L.reduce((a, b) => a + b, 0));
  }
  if (c.k == 'putts') {
    const ok = ball.st == 'in' && hole.n == 1 ? 1 : 0;
    L.push(c.t == 'total' ? hole.n : ok);
    if (L.length < round.at.length && (c.t != 'streak' || ok)) return wipeTo(nextPutt, true);
    return challengeEnd(L.reduce((a, b) => a + b, 0));
  }
  L.push(hole.n);
  holeCounts(hole.n, hole.n - W.par, ball.st != 'in');
  if (L.length < round.list.length) {
    saveNextHole();
    return wipeTo(() => challengeHole(L.length));
  }
  challengeEnd(L.reduce((a, b) => a + b, 0) - parOf(round.list));
}
const starIcons = (n, k = '') =>
  `<span class="str ${k}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const prizeInfo = p => {
    const [k, i] = p.split('.');
    return { k, i, n: `${PARTS[k][i].n} ${PARTS.KIND[k]}` };
  },
  prizePic = (k, i, cl = 'driver') =>
    k == 'g' || k == 's'
      ? PARTS.rodPic(k, i)
      : k == 'h'
        ? CLUBS.pic(renderer, cl, lineOf(cl), i)
        : k == 'c'
          ? CLUBS.coverPic(renderer, i)
          : CLUBS.bagPic(renderer, i, save.cover, wornBy());
const wornBy = () => ({ iron: [lineOf('iron'), fitOf('iron').h], wedge: [lineOf('wedge'), fitOf('wedge').h] });
function wear(k, i, who = 'all') {
  if (k == 'c') save.cover = i;
  else if (k == 'b') save.bagS = i;
  else {
    const f = { ...save.fit };
    for (const q in SLOTS) if (who == 'all' || who == q) f[q] = { ...f[q], [k]: i };
    save.fit = f;
  }
  saveGame();
  applyLooks();
}
const wonPrizes = L =>
  L.map(p => {
    const q = prizeInfo(p);
    return `<div class="ln win"><img src="${prizePic(q.k, q.i)}" alt=""><span><b>${q.n}</b><br>Yours to keep</span>${winButtons('P.' + p)}</div>`;
  }).join('');
function challengeEnd(v) {
  const c = round.ch,
    i = round.ci,
    n = c.s.filter(t => (c.lo ? v <= t : v >= t)).length,
    was = save.ch[i] | 0,
    b0 = save.chB[i],
    top = b0 == null || (c.lo ? v < b0 : v > b0),
    up = Math.max(0, n - was),
    won = [],
    shut = !save.desert,
    p1 = stretchOpen(1);
  if (save.tru && save.tru.ci == i) save.tru = null;
  if (top) save.chB = { ...save.chB, [i]: v };
  addXp(30 + 60 * up);
  tally('star');
  if (up) {
    save.ch = { ...save.ch, [i]: n };
    save.coins += 40 * up;
    for (const [p, q] of [
      [c.a, 1],
      [c.b, 3],
    ])
      if (n >= q && !save.pt[p]) {
        save.pt = { ...save.pt, [p]: 1 };
        won.push(p);
      }
  }
  const news =
    shut && starTotal() >= TRAIL.gate[2]
      ? ((save.desert = 1), 'Red Rock is open. Nine new holes, and eight more trail challenges.')
      : !p1 && stretchOpen(1)
        ? 'High country is open. Eight more challenges.'
        : '';
  saveGame();
  n ? SND.win(n) : SND.no();
  if (up) SND.coin();
  mode = 'end';
  show('end');
  placeHoop();
  $('eT').className = n == 3 ? 'red' : '';
  $('eT').textContent = n == 3 ? 'Three stars!' : n == 2 ? 'Two stars' : n == 1 ? 'One star' : 'So close';
  const nx = n < 3 ? trailNeedText(c, c.s[n]) : '';
  $('eS').textContent =
    `${trailScoreText(c, v)}. ${n < 3 ? `${n ? 'The next star takes' : 'One star takes'} ${nx.toLowerCase()}${c.lo ? ' or better' : ''}.` : 'You have done it all here.'}`;
  $('eL').innerHTML =
    starIcons(n, 'big') +
    (news
      ? `<div class="frame news" style="background-image:url(img/h${shut && save.desert ? 14 : 6}.webp)"><b>${news.split('. ')[0]}</b><span>${news.split('. ').slice(1).join('. ')}</span></div>`
      : '') +
    wonPrizes(won) +
    gainRows() +
    (n < 3 && !save.pt[c.b] ? `<div class="ln"><span>Three stars wins</span><b>${prizeInfo(c.b).n}</b></div>` : '');
  $('eL').scrollTop = $('end').scrollTop = 0;
  $('eC').classList.toggle('coin', !!up);
  $('eM').innerHTML = '';
  $('eC').textContent = up ? `${40 * up} coins earned. ${starTotal()} stars so far.` : `${starTotal()} stars so far.`;
  $('again').textContent = 'Try again';
  const N = nextChallenge(i);
  round.nx = n == 3 && N != null ? N : null;
  if (round.nx != null) $('again').textContent = `Next: ${CHALLENGES[N].n}`;
  $('eSl').textContent = 'Trail';
}
const nextChallenge = i => {
  for (let k = 1; k < CHALLENGES.length; k++) {
    const j = TRAIL_ORDER[(trailPos(i) + k) % CHALLENGES.length];
    if (stretchOpen(stretchOf(j)) && (save.ch[j] | 0) < 3) return j;
  }
  return null;
};
// hoops hang along the line to the flag; the arch is its own hoop
let hoop = null;
const hoopMesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 10, 60), new THREE.MeshBasicMaterial({ color: 0xf2bf4a }));
hoopMesh.visible = false;
W.scene.add(hoopMesh);
const hoopRim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.03, 8, 60), new THREE.MeshBasicMaterial({ color: 0xd5432a }));
hoopMesh.add(hoopRim);
const targetRing = new THREE.Mesh(
  new THREE.CylinderGeometry(1, 1, 1, 56, 1, true).translate(0, 0.5, 0),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(.95,.30,.16,.75*pow(1.-h,1.4));}',
  }),
);
targetRing.visible = false;
W.scene.add(targetRing);
function placeHoop() {
  const c = round && round.ch,
    g = c && c.ring;
  hoop = null;
  hoopMesh.visible = targetRing.visible = false;
  if (c && c.t == 'near' && mode != 'end') {
    targetRing.visible = true;
    targetRing.position.copy(hole.pin);
    targetRing.position.y -= 0.5;
    targetRing.scale.set(c.r, 1.3, c.r);
  }
  if (!g || mode == 'end') return;
  const n = new V3(hole.pin.x - ball.p.x, 0, hole.pin.z - ball.p.z).normalize();
  const g_ = c.rings && c.rings[round.sc.length % c.rings.length];
  if (g == 'arch') {
    const a = W.def.arch[0];
    hoop = {
      c: new V3(a[0], W.hAt(a[0], -a[1]), -a[1]),
      n: new V3(Math.sin(a[5]), 0, -Math.cos(a[5])),
      R: a[2] - a[4] * 0.6,
      V: a[3] - a[4] * 0.6,
      arch: 1,
    };
    return;
  }
  hoop = {
    c: new V3(ball.p.x + n.x * g_[0], ball.p.y + g_[1], ball.p.z + n.z * g_[0]),
    n,
    R: g_[2],
    V: g_[2],
    t: `Hoop ${g_[0]} yards out, ${g_[1] * 3} feet up`,
  };
  hoopMesh.position.copy(hoop.c);
  hoopMesh.scale.setScalar(g_[2]);
  hoopMesh.rotation.y = Math.atan2(n.x, n.z);
  hoopMesh.visible = true;
}
// the map
let openCard = null;
function trailScreen(at) {
  show('trail');
  mode = 'trail';
  const N = starTotal(),
    X = [50, 76, 64, 30, 22, 46, 74, 50];
  $('tN').textContent = `${N} of ${CHALLENGES.length * 3} stars`;
  const nxt = TRAIL_ORDER.find(i => stretchOpen(stretchOf(i)) && !save.ch[i]) ?? -1;
  $('tL').innerHTML = TRAIL.part
    .map((n, p) => p)
    .map(p => {
      const op = stretchOpen(p),
        st_ =
          p == 5
            ? ['o3', 'o0', 'o1']
            : p == 4
              ? ['w0', 'w1', 'w2']
              : p == 3
                ? ['h2', 'h6', 'h1']
                : p == 2
                  ? ['s0', 's6', 's3']
                  : ['f0', 'f3', 'f1'],
        Y = i => 56 + i * 92,
        pts = X.map((x, i) => [x, Y(i)]);
      let d = `M50 0`;
      pts.forEach((q, i) => {
        const a = i ? pts[i - 1] : [50, 0];
        d += ` C${a[0]} ${a[1] + 46} ${q[0]} ${q[1] - 46} ${q[0]} ${q[1]}`;
      });
      d += ` L50 ${Y(7) + 60}`;
      const deco = [
        [8, 0, 0, 96],
        [88, 2, 1, 84],
        [90, 4, 0, 104],
        [7, 3, 2, 80],
        [92, 6, 2, 90],
        [8, 6, 1, 88],
      ]
        .map(
          q =>
            `<img class="dc" src="${W.sprite(st_[q[2]])}" style="left:${q[0]}%;top:${Y(q[1]) - 52}px;height:${q[3]}px" alt="">`,
        )
        .join('');
      return `<div class="frame band" style="background-image:url(img/h${TRAIL.img[p]}.webp)"><b>${TRAIL.part[p]}</b><span>${op ? `${[0, 1, 2, 3, 4, 5, 6, 7].reduce((a, i) => a + (save.ch[p * 8 + i] | 0), 0)} of 24 stars` : p == 3 || p == 4 ? `Opens at level ${p == 4 ? LEVELS.frost : LEVELS.farm}, with the course` : `Opens at ${TRAIL.gate[p]} stars${p == 2 ? ', with the course' : ''}`}</span></div><div class="path${op ? '' : ' shut'}" style="height:${Y(7) + 64}px"><svg viewBox="0 0 100 ${Y(7) + 60}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>${deco}${pts
        .map((q, i) => {
          const j = TRAIL_ORDER[p * 8 + i],
            n = save.ch[j] | 0;
          return `<button data-c="${j}" class="nd${n ? ' ok' : ''}${j == nxt ? ' nx' : ''}" style="left:${q[0]}%;top:${q[1]}px" aria-label="${CHALLENGES[j].n}, ${n} of 3 stars"${op ? '' : ' disabled'}><b>${p * 8 + i + 1}</b>${save.tru && save.tru.ci == j ? '<em>Playing</em>' : starIcons(n)}</button>`;
        })
        .join('')}</div>`;
    })
    .join('');
  $('chS').hidden = true;
  const e = $('tL').querySelector(`[data-c="${at ?? (save.tru ? save.tru.ci : nxt < 0 ? 0 : nxt)}"]`);
  if (e) $('trail').scrollTop = Math.max(0, e.getBoundingClientRect().top + $('trail').scrollTop - VH * 0.42);
}
// what each star takes; the ones already won are lit
const starNeeds = i => {
  const c = CHALLENGES[i],
    won = save.ch[i] | 0;
  return `<div class="need">${c.s.map((v, k) => `<div class="${won > k ? 'on' : ''}">${starIcons(k + 1)}<b>${trailNeedText(c, v)}</b></div>`).join('')}</div>`;
};
// the pause sheet's reminder of what you are playing for
function challengeBrief() {
  if (inLesson()) return `<div class="brief"><b>${round.ch.n}</b><p>${round.ch.d}</p></div>`;
  if (round.ch) return `<div class="brief"><b>${round.ch.n}</b><p>${round.ch.d}</p></div>${starNeeds(round.ci)}`;
  const p = dailyPlan(round.D);
  return `<div class="brief"><b>Daily: ${p.n}</b><p>${p.d}</p></div>`;
}
function challengeCard(i) {
  const c = CHALLENGES[i],
    n = save.ch[i] | 0,
    b = save.chB[i],
    P = (p, t) => {
      const q = prizeInfo(p);
      return `<button data-v="${p}" data-t="${save.pt[p] ? 'Yours already' : t + ' wins this'}" class="${save.pt[p] ? 'got' : ''}"><img src="${prizePic(q.k, q.i)}" alt=""><b>${q.n}</b><span>${save.pt[p] ? 'Won' : t}</span></button>`;
    };
  openCard = i;
  $('chT').innerHTML =
    `<div class="frame" style="background-image:url(img/h${[].concat(c.h)[0] + 1}.webp)"><b>${c.n}</b><button id="chX" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 4l15 16M20 5L4 19" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></button></div><p>${c.d}</p>${starNeeds(i)}<div class="prz">${P(c.a, 'One star')}${P(c.b, 'Three stars')}</div>${b != null ? `<p class="bst">Your best: ${trailScoreText(c, b).toLowerCase()}</p>` : ''}`;
  {
    const r = save.tru && save.tru.ci == i;
    $('chG').textContent = r ? 'Resume' : 'Play';
    $('chN').hidden = !r;
    $('chT').querySelector('.prz').insertAdjacentHTML('afterend', '<p class="lk">Tap a prize to see it on your clubs.</p>');
  }
  $('chP').hidden = true;
  $('chT').hidden = $('chG').hidden = false;
  $('chS').hidden = false;
  $('chX').onclick = () => {
    $('chS').hidden = true;
  };
}
const bigPic = p => {
  const { k, i } = prizeInfo(p);
  return k == 'c'
    ? CLUBS.bagPic(renderer, save.bagS, i, wornBy())
    : k == 'b'
      ? CLUBS.bagPic(renderer, i, save.cover, wornBy())
      : CLUBS.fullPic(renderer, 'driver', lineOf('driver'), { ...fitOf('driver'), [k]: i });
};
$('chT').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  SND.tick();
  $('chPi').src = bigPic(b.dataset.v);
  $('chPn').textContent = prizeInfo(b.dataset.v).n;
  $('chPt').textContent = b.dataset.t;
  $('chP').hidden = false;
  $('chT').hidden = $('chG').hidden = $('chN').hidden = true;
};
$('chPb').onclick = () => challengeCard(openCard);
$('tL').onclick = e => {
  const b = e.target.closest('[data-c]');
  if (b && !b.disabled) challengeCard(+b.dataset.c);
};
$('chS').onclick = e => {
  if (e.target == $('chS')) $('chS').hidden = true;
};
$('chG').onclick = () => {
  const i = openCard;
  getAudio();
  SND.tick();
  wipeTo(() => (save.tru && save.tru.ci == i ? resumeChallenge() : startChallenge(i)));
};
$('chN').onclick = () => {
  const i = openCard;
  getAudio();
  wipeTo(() => startChallenge(i));
};
