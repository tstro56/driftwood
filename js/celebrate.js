// Driftwood: Confetti, fireworks and replays.
'use strict';

// ===== celebrations: a puff at the cup for a birdie, the full sky for an eagle or an ace =====
const CONFETTI = 900,
  confPos = new Float32Array(CONFETTI * 3),
  confCol = new Float32Array(CONFETTI * 3),
  confSize = new Float32Array(CONFETTI),
  confBits = Array.from({ length: CONFETTI }, () => ({ x: 0, y: 0, z: 0, t: 0, l: 1, s: 0, f: 0 })),
  confGeo = new THREE.BufferGeometry();
let confNext = 0,
  confOn = false,
  fireworks = [];
confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3));
confGeo.setAttribute('c', new THREE.BufferAttribute(confCol, 3));
confGeo.setAttribute('s', new THREE.BufferAttribute(confSize, 1));
const confMesh = new THREE.Points(
  confGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { h: { value: 800 } },
    vertexShader:
      'attribute vec3 c;attribute float s;varying vec3 k;varying float q;uniform float h;void main(){k=c;q=s;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(abs(s)*h/max(.5,-m.z),0.,90.);}',
    fragmentShader:
      'varying vec3 k;varying float q;void main(){vec2 u=gl_PointCoord-.5;float r=length(u);if(q>0.){if(abs(u.x)>.42||abs(u.y)>.26)discard;gl_FragColor=vec4(k,1.);}else gl_FragColor=vec4(mix(k,vec3(1.),smoothstep(.2,.0,r)),smoothstep(.5,.12,r));}',
  }),
);
confMesh.frustumCulled = false;
confMesh.renderOrder = 6;
confMesh.visible = false;
W.scene.add(confMesh);
const PARTY_COLORS = ['#f2bf4a', '#d5432a', '#9fd0c4', '#f7f0d8', '#2b7672', '#ff8a4d'],
  tmpColor = new THREE.Color();
function burst(x, y, z, n, sp, cols, fire) {
  for (let i = 0; i < n; i++) {
    const j = (confNext = (confNext + 1) % CONFETTI),
      v = confBits[j],
      a = Math.random() * 6.283,
      u = Math.random() * 2 - 1,
      w = Math.sqrt(1 - u * u),
      q = fire ? sp * (0.86 + 0.2 * Math.random()) : sp * (0.35 + 0.65 * Math.random());
    v.x = Math.cos(a) * w * q * (fire ? 1 : 0.42);
    v.z = Math.sin(a) * w * q * (fire ? 1 : 0.42);
    v.y = fire ? u * q : sp * (0.6 + 0.7 * Math.random());
    v.l = v.t = fire ? 1.5 + Math.random() * 0.8 : 2.4 + Math.random() * 1.4;
    v.f = fire ? 1 : 0;
    v.s = fire ? -(0.34 + Math.random() * 0.3) : 0.085 + Math.random() * 0.06;
    confPos.set([x, y, z], j * 3);
    tmpColor.set(cols[(Math.random() * cols.length) | 0]);
    confCol.set([tmpColor.r, tmpColor.g, tmpColor.b], j * 3);
  }
  confGeo.attributes.c.needsUpdate = true;
  confOn = true;
  confMesh.visible = true;
}
function cheer(lv, t, sub = '') {
  $('cT').textContent = t;
  $('cU').textContent = sub;
  $('cU').hidden = !sub;
  $('cheer').className = 'l' + lv;
  $('cheer').hidden = false;
  clearTimeout(cheer.t);
  cheer.t = setTimeout(() => {
    $('cheer').hidden = true;
  }, [0, 1900, 3600, 5600][lv]);
  SND.win(lv);
  buzz(20 * lv);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const p = hole.pin;
  burst(
    p.x,
    p.y + 0.1,
    p.z,
    [0, 70, 170, 260][lv],
    [0, 4.2, 6, 7.5][lv],
    lv > 2 ? ['#ffd451', '#fff3b0', '#f2bf4a'] : PARTY_COLORS,
  );
  if (lv > 1) {
    const n = lv > 2 ? 13 : 5;
    for (let i = 0; i < n; i++) fireworks.push(0.25 + i * (lv > 2 ? 0.4 : 0.62) + Math.random() * 0.2);
  }
}
function stepParty(dt) {
  for (let i = fireworks.length - 1; i >= 0; i--)
    if ((fireworks[i] -= dt) <= 0) {
      fireworks.splice(i, 1);
      const a = Math.atan2(hole.pin.x - camPos.x, hole.pin.z - camPos.z) + (Math.random() - 0.5) * 0.75,
        r = 30 + Math.random() * 22;
      burst(
        camPos.x + Math.sin(a) * r,
        hole.pin.y + 9 + Math.random() * 9,
        camPos.z + Math.cos(a) * r,
        64,
        9,
        [pick(PARTY_COLORS), pick(PARTY_COLORS), '#fff3c8'],
        true,
      );
      SND.boom();
    }
  if (!confOn) return;
  let any = false;
  for (let i = 0; i < CONFETTI; i++) {
    const v = confBits[i];
    if (v.t <= 0) continue;
    v.t -= dt;
    any = true;
    const k = v.f ? Math.exp(-dt * 1.7) : Math.exp(-dt * 1.5);
    v.x *= k;
    v.z *= k;
    v.y = v.y * k - (v.f ? 2.6 : 4.6) * dt;
    confPos[i * 3] += (v.x + (v.f ? 0 : Math.sin(v.t * 6 + i) * 0.5)) * dt;
    confPos[i * 3 + 1] += v.y * dt;
    confPos[i * 3 + 2] += v.z * dt;
    const l = clamp((v.t / v.l) * 2, 0, 1);
    confSize[i] = v.t <= 0 ? 0 : v.s * (v.f ? l : l * (0.55 + 0.45 * Math.abs(Math.sin(v.t * 7 + i))));
  }
  confGeo.attributes.position.needsUpdate = confGeo.attributes.s.needsUpdate = true;
  confMesh.material.uniforms.h.value = VH * pixelRatio * 0.9;
  if (!any) {
    confOn = false;
    confMesh.visible = false;
  }
}
// ===== replays: a ball that dropped from off the green, went through a hoop or hit the flagstick, seen again from beside it =====
let replayNow = null;
function replay(cb) {
  const s = shot,
    R = s && s.rec;
  if (
    !s ||
    s.rp ||
    s.k == 'putter' ||
    !R ||
    R.length < 24 ||
    lessMotion.matches ||
    (window.__stop && !window.__rp) ||
    (round && round.ch && round.ch.t == 'ring')
  )
    return cb();
  s.rp = 1;
  const In = ball.st == 'in',
    ring = s.ring && !In && !s.pole,
    T_ = ring ? s.hc.c : hole.pin,
    te = ring || (s.pole && !In) ? s.tg : R[R.length - 1][0],
    a = Math.max(R[0][0], te - (ring ? 2.4 : 3.4)),
    b = Math.min(R[R.length - 1][0], te + (ring ? 1.3 : 2));
  let q = R.find(r => r[0] >= a),
    dx = T_.x - q[1],
    dz = T_.z - q[3],
    L = Math.hypot(dx, dz) || 1;
  dx /= L;
  dz /= L;
  const D = ring ? s.hc.R * 1.25 : 2.3,
    bk = ring ? -Math.max(17, s.hc.R * 2.9) : -5.4;
  let best = null;
  for (const sd of [1, -1])
    for (const f of [1, 0.7]) {
      const x = T_.x - dz * sd * D * f - dx * bk,
        z = T_.z + dx * sd * D * f - dz * bk,
        y = Math.max(T_.y + (ring ? 0.5 : 1.55), W.hAt(x, z) + 1.2);
      let bad = Math.max(0, y - T_.y - 3) * (ring ? 0 : 1) + (f < 1 ? 0.3 : 0);
      for (let t = 0.1; t < 1; t += 0.1) if (W.hAt(mix(x, T_.x, t), mix(z, T_.z, t)) > mix(y, T_.y + 0.3, t)) bad += 1;
      for (const t of W.cells.get(W.ck(x, z)) || []) if (Math.hypot(t.x - x, t.z - z) < t.r + 2) bad += 2;
      if (!best || bad < best.bad) best = { bad, c: new V3(x, y, z) };
    }
  replayNow = {
    cb,
    m: mode,
    st: ball.st,
    p: ball.p.clone(),
    R,
    a,
    b,
    te,
    t: a,
    i: 0,
    In,
    c: best.c,
    T: T_.clone(),
    ring,
    ev: (s.ev || []).filter(e => e[0] >= a),
    hud: $('hud').hidden,
    h: null,
  };
  mode = 'replay';
  ball.st = 'air';
  snapCamera = true;
  $('hud').hidden = $('cheer').hidden = true;
  $('rpl').hidden = false;
  $('rpl').className = '';
}
function endReplay() {
  if (!replayNow) return;
  const r = replayNow;
  replayNow = null;
  $('rpl').hidden = true;
  $('hud').hidden = r.hud;
  ball.st = r.st;
  ball.p.copy(r.p);
  mode = r.m;
  tracePath = [];
  snapCamera = true;
  r.cb();
}
function stepReplay(dt) {
  const r = replayNow,
    R = r.R,
    f = r.h != null && performance.now() - r.at > 190;
  $('rpl').className = f ? 'on' : '';
  r.t += dt * 1.25 * (f ? 2 : Math.abs(r.t - r.te) < 0.3 ? 0.5 : 1);
  while (r.i < R.length - 2 && R[r.i + 1][0] <= r.t) r.i++;
  const a = R[r.i],
    b = R[r.i + 1],
    u = clamp((r.t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1);
  ball.p.set(mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u));
  while (r.ev.length && r.ev[0][0] <= r.t) {
    const e = r.ev.shift();
    SND.land(e[2], e[3]);
  }
  if (!r.hit && r.t >= r.te) {
    r.hit = 1;
    if (r.ring) SND.win(1);
    else if (r.In) {
      SND.cup();
      ball.st = 'wet';
    } else {
      pinShake = 0.085;
      tone(1180, 0.34, 0.5, 'triangle');
      tone(2260, 0.16, 0.38, 'triangle');
    }
  }
  tracePath = [];
  const i0 = Math.max(0, r.i - 150);
  for (let i = i0; i <= r.i; i += 2) tracePath.push(replayPts[(i - i0) / 2].set(R[i][1], R[i][2], R[i][3]));
  tracePath.push(replayPts[80].copy(ball.p));
  if (r.t > r.b + (r.In ? 0.9 : 0.5)) endReplay();
}
const replayPts = Array.from({ length: 81 }, () => new V3());
const degText = (x, a, b) => (Math.abs(x) < 0.15 ? '0.0°' : `${Math.abs(x).toFixed(1)}° ${x > 0 ? a : b}`);
