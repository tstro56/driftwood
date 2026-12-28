// Driftwood: Turf, sand, dust, splashes, marks, club streak and impact flash.
'use strict';

// ===== frame =====
let stepClock = 0;
const quatTmp = new THREE.Quaternion(),
  Z_AXIS = new V3(0, 0, 1);
// grass, sand and a streak behind the club head
const BITS = 340,
  bitPos = new Float32Array(BITS * 3).fill(-99),
  bitCol = new Float32Array(BITS * 3),
  bitSize = new Float32Array(BITS * 2),
  bitVel = Array.from({ length: BITS }, () => ({ t: 0 })),
  bitGeo = new THREE.BufferGeometry();
let bitNext = 0,
  bitsOn = false;
bitGeo.setAttribute('position', new THREE.BufferAttribute(bitPos, 3));
bitGeo.setAttribute('c', new THREE.BufferAttribute(bitCol, 3));
bitGeo.setAttribute('z', new THREE.BufferAttribute(bitSize, 2));
bitGeo.setAttribute(
  'id',
  new THREE.BufferAttribute(
    new Float32Array(BITS).map((q, i) => i),
    1,
  ),
);
// z = size in yards and strength; a negative size is a soft puff
const bitMesh = new THREE.Points(
  bitGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { h: { value: 800 } },
    vertexShader:
      'attribute vec3 c;attribute vec2 z;attribute float id;varying vec3 k;varying vec2 q;varying float r;uniform float h;void main(){k=c;q=z;r=fract(id*.37)*6.28+(position.x+position.y)*3.;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(abs(z.x)*h/max(.4,-m.z),z.x<0.?0.:1.6,220.);}',
    fragmentShader:
      'varying vec3 k;varying vec2 q;varying float r;void main(){vec2 u=gl_PointCoord-.5;if(q.x<0.){float d=length(u)*2.;gl_FragColor=vec4(k,q.y*smoothstep(1.,.1,d));}else{u=mat2(cos(r),-sin(r),sin(r),cos(r))*u;if(length(u*vec2(1.,1.9))>.46)discard;gl_FragColor=vec4(k*(1.05-u.y*.5),min(1.,q.y*3.));}}',
  }),
);
bitMesh.frustumCulled = false;
bitMesh.renderOrder = 4;
bitMesh.visible = false;
W.scene.add(bitMesh);
const rand = Math.random,
  mixColor = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  GRASS = [
    [0.2, 0.36, 0.12],
    [0.52, 0.68, 0.24],
  ],
  DIRT = [
    [0.24, 0.15, 0.08],
    [0.44, 0.3, 0.17],
  ],
  SAND_COL = [
    [0.66, 0.52, 0.33],
    [1, 0.95, 0.8],
  ],
  RED_DIRT = [
    [0.55, 0.24, 0.13],
    [0.86, 0.52, 0.3],
  ];
function addBit(x, y, z, vx, vy, vz, t, size, c, g = 10.7, dr = 0.6, a = 1, soft = 0) {
  const i = (bitNext = (bitNext + 1) % BITS),
    v = bitVel[i];
  v.x = vx;
  v.y = vy;
  v.z = vz;
  v.t = v.l = t;
  v.g = g;
  v.d = dr;
  v.a = a;
  v.s = size;
  v.f = soft;
  v.n = y < W.WL + 0.2 ? -99 : 0;
  bitPos.set([x, y, z], i * 3);
  bitCol.set(c, i * 3);
  bitSize.set([soft ? -size : size, a], i * 2);
  bitsOn = true;
  bitMesh.visible = true;
  bitGeo.attributes.c.needsUpdate = true;
}
function stepBits(dt) {
  if (!bitsOn) return;
  bitsOn = false;
  for (let i = 0; i < BITS; i++) {
    const v = bitVel[i];
    if (v.t <= 0) continue;
    v.t -= dt;
    if (v.t <= 0) {
      bitPos[i * 3 + 1] = -99;
      bitSize[i * 2 + 1] = 0;
      continue;
    }
    bitsOn = true;
    const k = Math.exp(-v.d * dt);
    v.x *= k;
    v.z *= k;
    v.y = v.y * k - v.g * dt;
    bitPos[i * 3] += v.x * dt;
    bitPos[i * 3 + 2] += v.z * dt;
    let y = bitPos[i * 3 + 1] + v.y * dt;
    if (!v.f && v.y < 0) {
      const g = Math.max(W.WL, W.hAt(bitPos[i * 3], bitPos[i * 3 + 2])) + 0.012;
      if (y < g) {
        y = g;
        v.y = 0;
        v.x *= 0.6;
        v.z *= 0.6;
      }
    }
    bitPos[i * 3 + 1] = y;
    const q = v.t / v.l;
    if (v.f) bitSize[i * 2] = -v.s * (1.7 - q);
    bitSize[i * 2 + 1] = v.a * Math.min(1, q * 2.4);
  }
  bitGeo.attributes.position.needsUpdate = bitGeo.attributes.z.needsUpdate = true;
  bitMesh.material.uniforms.h.value = (VH * pixelRatio) / (2 * Math.tan(camera.fov / 115));
  bitMesh.visible = bitsOn;
}
// a cone of bits thrown one way: n, speed, height, spread, colours, size
function spray(p, n, sp, hi, wide, ang, C, size, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = ang + (rand() - 0.5) * wide,
      u = sp * (0.25 + 0.75 * rand());
    addBit(
      p.x + (rand() - 0.5) * 0.09,
      p.y,
      p.z + (rand() - 0.5) * 0.09,
      Math.sin(a) * u,
      hi * (0.35 + 0.65 * rand()),
      -Math.cos(a) * u,
      (o.t || 0.6) * (0.7 + 0.6 * rand()),
      size * (0.6 + 0.8 * rand()),
      mixColor(C[0], C[1], rand()),
      o.g,
      o.d,
    );
  }
}
function puff(p, n, size, C, a, sp = 0.8, up = 0.5) {
  for (let i = 0; i < n; i++) {
    const q = rand() * 6.283,
      u = sp * rand();
    addBit(
      p.x + (rand() - 0.5) * size * 0.5,
      p.y + size * 0.15,
      p.z + (rand() - 0.5) * size * 0.5,
      Math.sin(q) * u,
      up * (0.4 + rand()),
      -Math.cos(q) * u,
      0.7 + rand() * 0.6,
      size * (0.7 + 0.6 * rand()),
      mixColor(C[0], C[1], 0.5 + rand() * 0.5),
      -0.1,
      2.2,
      a,
      1,
    );
  }
}
// marks that stay for the hole: divots, pitch marks, craters in the sand
const marks = [],
  markGeo = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
{
  const p = markGeo.attributes.position;
  for (let i = 1; i < p.count - 1; i++) {
    const q = 0.8 + 0.32 * Math.abs(Math.sin(i * 2.7));
    p.setXYZ(i, p.getX(i) * q, 0, p.getZ(i) * q);
  }
  p.setXYZ(p.count - 1, p.getX(1), 0, p.getZ(1));
}
let markNext = 0;
for (let i = 0; i < 20; i++) {
  const m = new THREE.Mesh(
    markGeo,
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  m.visible = false;
  W.scene.add(m);
  marks.push(m);
}
const markUp = new V3(),
  markQuat = new THREE.Quaternion();
function addMark(x, z, a, b, ang, c, o) {
  const m = marks[(markNext = (markNext + 1) % marks.length)],
    g = W.grad(x, z);
  m.position.set(x, W.hAt(x, z) + 0.011, z);
  m.quaternion.setFromUnitVectors(UP, markUp.set(-g[0], 1, -g[1]).normalize()).multiply(markQuat.setFromAxisAngle(UP, -ang));
  m.scale.set(a, 1, b);
  m.material.color.setHex(c);
  m.material.opacity = o;
  m.visible = true;
}
const clearMarks = () => {
  for (const m of marks) m.visible = false;
};
// the strip of turf an iron cuts loose, and the tee peg, both tumbling
const divot = new THREE.Group();
{
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.15), W.lit({ color: 0x6f9a3c })),
    b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.14), W.lit({ color: 0x5a3d24 }));
  b.position.y = -0.015;
  divot.add(a, b);
}
divot.visible = false;
W.scene.add(divot);
const tumblers = [
  { m: divot, t: 0, v: new V3() },
  { m: null, t: 0, v: new V3() },
];
function toss(k, m, x, y, z, vx, vy, vz) {
  const q = tumblers[k];
  q.m = m;
  q.t = 1.5;
  q.v.set(vx, vy, vz);
  m.position.set(x, y, z);
  m.rotation.set(0, -aim, 0);
  m.visible = true;
}
function tumble(dt) {
  for (const q of tumblers) {
    if (q.t <= 0) continue;
    q.t -= dt;
    const m = q.m;
    q.v.y -= 10.7 * dt;
    m.position.addScaledVector(q.v, dt);
    const g = W.hAt(m.position.x, m.position.z) + 0.02;
    if (m.position.y < g) {
      m.position.y = g;
      if (q.v.y < -1.2) {
        q.v.y *= -0.3;
        q.v.x *= 0.5;
        q.v.z *= 0.5;
      } else q.v.set(0, 0, 0);
    } else {
      m.rotation.x -= 13 * dt;
      m.rotation.z += 6 * dt;
    }
    if (q.t <= 0) {
      m.visible = false;
      if (m == teePeg) m.rotation.set(0, 0, 0);
    }
  }
}
// rings running out across water
const ripples = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf4fbf6, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.visible = false;
  m.userData.t = 9;
  W.scene.add(m);
  ripples.push(m);
}
function stepRipples(dt) {
  for (const m of ripples) {
    const u = m.userData;
    if (u.t > u.l) continue;
    u.t += dt;
    const q = u.t / u.l;
    m.visible = q > 0 && q < 1;
    if (m.visible) {
      const r = 0.3 + u.r * (1 - (1 - q) * (1 - q));
      m.scale.set(r, 1, r);
      m.material.opacity = 0.7 * (1 - q);
    }
  }
}
function splash() {
  const p = new V3(ball.p.x, W.WL + 0.05, ball.p.z),
    f = clamp(Math.abs(ball.v.y) / 20 + 0.25, 0.3, 1),
    C = [
      [0.72, 0.88, 0.9],
      [1, 1, 1],
    ];
  spray(p, Math.round(60 + 60 * f), 1.7 * f, 6.6 * f, 6.283, 0, C, 0.16, { t: 0.95, d: 0.3 });
  spray(p, 26, 0.5, 9 * f, 6.283, 0, C, 0.13, { t: 1.1, d: 0.3 });
  puff(
    p,
    9,
    1.1 * f + 0.4,
    [
      [0.85, 0.94, 0.94],
      [1, 1, 1],
    ],
    0.42,
    1.4,
    1.4,
  );
  ripples.forEach((m, i) => {
    m.position.set(p.x, W.WL + 0.06, p.z);
    Object.assign(m.userData, { t: -i * 0.2, l: 1.7, r: 3.6 * f + i * 0.5 });
    m.visible = false;
  });
}
// the ball comes down: what it throws up depends on what it hits
function thud(l, e, p, v) {
  if (e < 1.1) return;
  if (l == 'deck') {
    spray(
      p,
      8,
      1.4,
      1.8,
      6.283,
      0,
      [
        [0.45, 0.36, 0.26],
        [0.72, 0.62, 0.48],
      ],
      0.035,
      { t: 0.45 },
    );
    return;
  }
  const f = clamp(e / 20, 0.08, 1),
    a = Math.atan2(v.x, -v.z),
    dry = W.def.dry,
    near = camera.position.distanceTo(p);
  if (near < 30 && !lessMotion.matches) kick = Math.max(kick, 0.34 * f * (1 - near / 30));
  if (l == 'bunker') {
    spray(p, Math.round(26 + 60 * f), 2.4 * f + 0.4, 4.6 * f + 0.6, 3.2, a, SAND_COL, 0.075, { t: 0.7 });
    puff(p, 5, 0.7 * f + 0.3, SAND_COL, 0.5);
    addMark(p.x, p.z, 0.09 + 0.08 * f, 0.12 + 0.12 * f, a, 0x8f7446, 0.42);
  } else if (l == 'green') {
    spray(p, Math.round(5 + 10 * f), 1.2 * f + 0.3, 2 * f + 0.4, 2.2, a, GRASS, 0.032, { t: 0.5 });
    if (e > 5) addMark(p.x, p.z, 0.03 + 0.012 * f, 0.042 + 0.022 * f, a, 0x2c4a1c, 0.62);
  } else if (W.def.snow && (l == 'snow' || l == 'rough')) {
    puff(p, Math.round(4 + 8 * f), 0.9 * f + 0.35, POWDER, 0.5, 1.1, 0.7);
    spray(p, Math.round(14 + 26 * f), 2.2 * f + 0.4, 3.4 * f + 0.5, 3, a, POWDER, 0.07, { t: 0.8 });
  } else if (dry && (l == 'deep rough' || l == 'rough')) {
    puff(p, Math.round(4 + 7 * f), 0.9 * f + 0.35, RED_DIRT, 0.46, 1.1, 0.7);
    spray(p, Math.round(10 + 18 * f), 2 * f + 0.4, 3.4 * f + 0.4, 3, a, RED_DIRT, 0.06, { t: 0.7 });
  } else
    spray(
      p,
      Math.round(8 + 22 * f),
      2 * f + 0.4,
      3.2 * f + 0.5,
      2.6,
      a,
      l == 'fairway'
        ? GRASS
        : [
            [0.18, 0.3, 0.12],
            [0.56, 0.62, 0.26],
          ],
      l == 'fairway' ? 0.045 : 0.065,
      { t: 0.7 },
    );
}
function impact(k, p, lie) {
  hitStop = k == 'putter' ? 0.012 : 0.01 + 0.012 * p;
  spark(k == 'putter' ? 0 : p);
  kick = k == 'putter' ? 0 : p;
  buzz(k == 'putter' ? 8 : (12 + 22 * p) | 0);
  if (k == 'putter') return;
  const o = ball.p,
    sn = Math.sin(aim),
    cs = Math.cos(aim),
    tee = lie == 'tee',
    iron = k == 'iron' || k == 'wedge';
  if (lie == 'bunker') {
    spray(o, Math.round(90 + 110 * p), 4.6 * p + 1.2, 6.0 * p + 1.8, 1.25, aim, SAND_COL, 0.058, { t: 0.95 });
    puff(
      { x: o.x + sn * 0.3, y: o.y, z: o.z - cs * 0.3 },
      10,
      0.62 * p + 0.3,
      [
        [0.9, 0.8, 0.6],
        [1, 0.94, 0.78],
      ],
      0.26,
      2.4,
      1.9,
    );
    addMark(o.x + sn * 0.06, o.z - cs * 0.06, 0.1, 0.24, aim, 0x8f7446, 0.45);
    return;
  }
  if (tee && !iron) {
    spray(o, 12, 2.4 * p, 2.2 * p + 0.6, 1.6, aim, GRASS, 0.036);
    toss(1, teePeg, o.x, o.y + 0.02, o.z, -sn * 0.6 + cs * 0.5, 3.4 * p + 1.3, cs * 0.6 + sn * 0.5);
    return;
  }
  if (lie == 'deck') return;
  const dry = W.def.dry && lie == 'deep rough',
    f = lie == 'rough' || lie == 'deep rough' ? 1.35 : 1;
  spray(
    o,
    Math.round((22 + 46 * p) * f),
    4.4 * p + 0.8,
    3.8 * p + 1,
    1.25,
    aim,
    dry ? RED_DIRT : lie == 'snow' || lie == 'ice' ? POWDER : GRASS,
    lie == 'fairway' || tee ? 0.045 : 0.07,
    { t: 0.8 },
  );
  if (dry) puff(o, 7, 0.7, RED_DIRT, 0.45, 1.2, 0.9);
  if (iron && p > 0.42) {
    spray(o, Math.round(20 * p), 3.4 * p + 0.6, 3.4 * p + 0.8, 0.9, aim, dry ? RED_DIRT : DIRT, 0.05, { t: 0.8 });
    if (!shotType) {
      addMark(o.x + sn * 0.13, o.z - cs * 0.13, 0.03, 0.05 + 0.13 * p, aim, dry ? 0x7a3a22 : 0x5c4422, 0.62);
      if (!dry) {
        const q = 2.4 + 2.6 * p;
        toss(
          0,
          divot,
          o.x + sn * 0.1,
          o.y + 0.03,
          o.z - cs * 0.1,
          sn * q + (rand() - 0.5) * 0.8,
          2.4 + 1.9 * p,
          -cs * q + (rand() - 0.5) * 0.8,
        );
      }
    }
  }
}
const STREAK = 24,
  streakPos = new Float32Array(STREAK * 6),
  streakAlpha = new Float32Array(STREAK * 2),
  streakGeo = new THREE.BufferGeometry(),
  streakPts = [];
streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
streakGeo.setAttribute('v', new THREE.BufferAttribute(streakAlpha, 1));
{
  const ix = [];
  for (let i = 0; i < STREAK - 1; i++) {
    const a = i * 2;
    ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  streakGeo.setIndex(ix);
}
const streak = new THREE.Mesh(
  streakGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'attribute float v;varying float a;void main(){a=v;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(1.,.97,.86,a);}',
  }),
);
streak.frustumCulled = false;
W.scene.add(streak);
// target fan on the ground: swipe through its middle for a straight shot
const fan = new THREE.Mesh(
  new THREE.RingGeometry(0.95, 1.5, 24, 1, Math.PI / 2 - 0.36, 0.72).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({
    color: 0xf7f0d8,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
fan.visible = false;
W.scene.add(fan);
const sparkMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { q: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 u;uniform float q;void main(){float r=length(u),a=atan(u.y,u.x),s=.55+.45*pow(abs(cos(a*4.)),3.);float c=smoothstep(s*.9,s*.15,r/(.35+q*.65))*(1.-q);float o=0.;gl_FragColor=vec4(1.,.97,.86,clamp(c+o,0.,1.));}',
  }),
);
sparkMesh.visible = false;
W.scene.add(sparkMesh); // two chasing arrows round the ball when spin goes on
const curl = new THREE.Group(),
  curlMat = new THREE.MeshBasicMaterial({
    color: 0xf2bf4a,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
for (const a of [0, Math.PI]) {
  curl.add(new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 24, 1, a, 2.1), curlMat));
  const t = new THREE.Mesh(new THREE.CircleGeometry(0.24, 3), curlMat);
  t.position.set(Math.cos(a + 2.2) * 0.91, Math.sin(a + 2.2) * 0.91, 0);
  t.rotation.z = a + 2.2 + Math.PI / 2;
  curl.add(t);
}
curl.visible = false;
W.scene.add(curl);
let sparkAge = 1,
  sparkSize = 0;
function spark(p) {
  if (!p) return;
  sparkAge = 0;
  sparkSize = 0.35 + 0.75 * p;
  sparkMesh.position.copy(ball.p);
  sparkMesh.visible = true;
}
function drawStreak(on) {
  if (!on) {
    streakPts.length = 0;
    streak.visible = false;
    return;
  }
  rig.updateMatrixWorld(true);
  const o = arm.children[0].userData.tip,
    a = o.localToWorld(HD.clone()),
    b = o.localToWorld(HD.clone().multiplyScalar(0.8)),
    v = swing ? Math.abs(swing.hv) : 0;
  streakPts.push([a, b, clamp((v - 3) / 11, 0, 0.75)]);
  if (streakPts.length > STREAK) streakPts.shift();
  for (let i = 0; i < STREAK; i++) {
    const q = streakPts[Math.min(i, streakPts.length - 1)];
    streakPos.set([q[0].x, q[0].y, q[0].z, q[1].x, q[1].y, q[1].z], i * 6);
    streakAlpha[i * 2] = (q[2] * i) / STREAK;
    streakAlpha[i * 2 + 1] = 0;
  }
  streakGeo.attributes.position.needsUpdate = streakGeo.attributes.v.needsUpdate = true;
  streak.visible = true;
}
let whirl = 0,
  windTick = 0;
// nothing of the shot in the picture: no club, ball, lines or grid
const hideShot = () => {
  for (const q of tumblers) {
    q.t = 0;
    if (q.m) q.m.visible = false;
  }
  bitMesh.visible = false;
  for (const m of ripples) m.visible = false;
  bagGroup.visible =
    rig.visible =
    landGlow.visible =
    beads.visible =
    aimMesh.visible =
    aimEnd.visible =
    fan.visible =
    curl.visible =
    teePeg.visible =
      false;
  streak.visible = false;
  W.U.uGrid.value = 0;
  drawTrace();
  ballMesh.visible = ballShadow.visible = false;
};
const cupSlow = () => {
  if (lessMotion.matches || ball.st != 'roll' || ball.lie_) return 1;
  const x = hole.pin.x - ball.p.x,
    z = hole.pin.z - ball.p.z,
    q = Math.hypot(x, z),
    v = Math.hypot(ball.v.x, ball.v.z);
  return q < 0.62 && v < 3.6 && x * ball.v.x + z * ball.v.z > 0 ? 0.46 : 1;
};
