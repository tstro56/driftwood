// Driftwood: modern club heads, modelled once and used on the course, in the bag and in the slots.
// Local space: the face looks down -z, the toe is +x, the hosel meets the head at HOSEL. Units are yards.
'use strict';
const CLUBS = (() => {
  const V = THREE.Vector3,
    V2 = THREE.Vector2,
    HOSEL = new V(-0.05, -0.005, 0.012);
  // finish per line: metal colour and roughness, crown tint, accent
  const FIN = {
    starter: { m: 0xc3c8ca, r: 0.34, c: 0x2b3033, a: 0x8a9484 },
    timber: { m: 0xd2c5b2, r: 0.28, c: 0x2e2119, a: 0xd08333 },
    moss: { m: 0xb9c2ba, r: 0.3, c: 0x1b2b1f, a: 0x86b53f },
    basalt: { m: 0x74868e, r: 0.24, c: 0x101b20, a: 0x35b0b4 },
    storm: { m: 0x6b6f76, r: 0.22, c: 0x121214, a: 0xe8472a },
    copper: { m: 0xc4713f, r: 0.24, c: 0x2c1710, a: 0xffb673 },
    silver: { m: 0xe3e9ec, r: 0.14, c: 0x8c999f, a: 0x2b7672 },
    goldcrest: { m: 0xf0b43a, r: 0.16, c: 0x141210, a: 0xffe08c },
    cider: { m: 0xb8672f, r: 0.3, c: 0x3a1a10, a: 0xf2a33c },
    moonlit: { m: 0xe8dcc0, r: 0.18, c: 0x23305c, a: 0xf6d98a },
    hallow: { m: 0x3a3142, r: 0.18, c: 0x24123c, a: 0xff8a1f },
    cabin: { m: 0xc9a86a, r: 0.26, c: 0x6a3618, a: 0xd2442c },
    aurora: { m: 0xa9bcc6, r: 0.18, c: 0x0c2b3c, a: 0x35e0a0 },
    glacier: { m: 0xd3e6f2, r: 0.1, c: 0x2c6796, a: 0x9be2ff },
  };
  const tex = (n, f) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    f(c.getContext('2d'), n);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const carbon = tex(128, (x, n) => {
    const s = n / 8;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const h = (i + j) % 4 < 2,
          g = x.createLinearGradient(i * s, j * s, h ? (i + 1) * s : i * s, h ? j * s : (j + 1) * s);
        g.addColorStop(0, '#8a8a8a');
        g.addColorStop(0.5, '#fff');
        g.addColorStop(1, '#777');
        x.fillStyle = g;
        x.fillRect(i * s, j * s, s, s);
      }
  });
  // iron face: fine milling, eight score lines, polished toe and heel
  const grooves = tex(512, (x, n) => {
    x.fillStyle = '#e9e9e9';
    x.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 3) {
      x.fillStyle = y % 6 ? '#f6f6f6' : '#cfcfcf';
      x.fillRect(0, y, n, 1.4);
    }
    x.fillStyle = '#fff';
    x.fillRect(0, 0, n * 0.2, n);
    x.fillRect(n * 0.8, 0, n * 0.2, n);
    x.fillStyle = '#33383a';
    for (let i = 0; i < 9; i++) x.fillRect(n * 0.23, n * (0.3 + i * 0.058), n * 0.54, n * 0.013);
  });
  const milled = tex(512, (x, n) => {
    x.fillStyle = '#d9d9d9';
    x.fillRect(0, 0, n, n);
    x.lineWidth = 2;
    for (let r = 10; r < n * 1.2; r += 7) {
      x.strokeStyle = r % 14 ? '#f4f4f4' : '#b5b5b5';
      x.beginPath();
      x.arc(n * 0.5, n * 1.1, r, 0, 7);
      x.stroke();
    }
    x.fillStyle = '#2f3436';
    for (let i = 0; i < 10; i++) x.fillRect(n * 0.2, n * (0.26 + i * 0.058), n * 0.6, n * 0.014);
  });
  const drvFace = tex(512, (x, n) => {
    x.fillStyle = '#b9bcbe';
    x.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 4) {
      x.fillStyle = y % 8 ? '#c9ccce' : '#a4a8aa';
      x.fillRect(0, y, n, 2);
    }
    x.fillStyle = '#3a3f42';
    for (let i = 0; i < 7; i++) {
      const y = n * (0.24 + i * 0.087);
      x.fillRect(n * 0.1, y, n * 0.23, n * 0.012);
      x.fillRect(n * 0.67, y, n * 0.23, n * 0.012);
    }
  });
  const gripT = tex(128, (x, n) => {
    x.fillStyle = '#8d8d8d';
    x.fillRect(0, 0, n, n);
    x.strokeStyle = '#d6d6d6';
    x.lineWidth = 5;
    for (let i = -n; i < n * 2; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i + n, n);
      x.stroke();
    }
    x.strokeStyle = '#4c4c4c';
    for (let i = 0; i < n * 3; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i - n, n);
      x.stroke();
    }
  });
  let env = null;
  // a small studio: soft sky, turf bounce and strip lights, so metal has something to reflect
  function studio(rd) {
    const s = new THREE.Scene(),
      b = (c, w, h, x, y, z) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), side: THREE.DoubleSide }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        s.add(m);
      };
    s.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(20, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec3 p;void main(){float y=normalize(p).y;vec3 c=y>0.?mix(vec3(.62,.70,.76),vec3(.30,.44,.62),y):mix(vec3(.30,.36,.22),vec3(.10,.14,.07),-y);gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}',
        }),
      ),
    );
    b([4, 3.9, 3.6], 7, 2.4, 3, 9, 2);
    b([3, 3, 3.1], 2, 9, -9, 3, 3);
    b([2.4, 2.3, 2.1], 2.2, 8, 9, 2, -5);
    b([2, 2, 2], 8, 1.4, 0, 3, -10);
    b([1.5, 1.5, 1.45], 16, 6, 0, 2.2, -9);
    b([0.9, 0.95, 1], 6, 5, 8, 3, -6);
    b([0.02, 0.02, 0.02], 9, 2, 0, 1, 10);
    const g = new THREE.PMREMGenerator(rd);
    env = g.fromScene(s, 0.02).texture;
    g.dispose();
  }
  const M = o =>
    new THREE.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 1, metalness: 1, roughness: 0.3 }, o));
  const mats = {},
    tx = {};
  // a painted part as a texture, repeated a times round and b times along
  const skinT = (p, a, b, o = 0) => {
    const id = p.k + p.c + a + b + o;
    if (tx[id]) return tx[id];
    const t = new THREE.CanvasTexture(PARTS.pat(p));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(a, b);
    t.offset.set(o, o);
    t.anisotropy = 8;
    return (tx[id] = t);
  };
  function mat(l, h = 'std') {
    const id = l + '.' + h;
    if (mats[id]) return mats[id];
    const b = base(l);
    if (h == 'std' || !PARTS.h[h]) return (mats[id] = b);
    const p = PARTS.h[h],
      r = p.r || 0.3,
      o = { ...b };
    o.metal = M({
      color: p.k == 'solid' || p.k == 'metal' ? p.m : 0xffffff,
      map: p.k == 'solid' || p.k == 'metal' ? null : skinT(p, 1, 1),
      roughness: r,
      metalness: p.k == 'metal' ? 1 : 0.55,
    });
    o.satin = o.metal.clone();
    o.satin.roughness = r + 0.15;
    o.satin.envMapIntensity = 0.7;
    o.crown = M({
      color: 0xffffff,
      map: skinT(p, 1, 1, 0.5),
      roughness: p.k == 'metal' ? 0.2 : 0.16,
      metalness: p.k == 'metal' ? 0.9 : 0.2,
      envMapIntensity: p.k == 'metal' ? 1.1 : 0.8,
    });
    o.gloss = M({ color: p.m, roughness: 0.2, metalness: 0.4 });
    o.acc = M({ color: p.a, roughness: 0.3, metalness: 0.35 });
    o.iface = b.iface.clone();
    o.iface.color.set(p.m);
    o.wface = b.wface.clone();
    o.wface.color.set(p.m);
    return (mats[id] = o);
  }
  const bases = {};
  function base(l) {
    if (bases[l]) return bases[l];
    const f = FIN[l] || FIN.starter,
      cb = carbon.clone();
    cb.needsUpdate = true;
    cb.repeat.set(30, 30);
    return (bases[l] = {
      metal: M({ color: f.m, roughness: f.r }),
      satin: M({ color: new THREE.Color(f.m).multiplyScalar(0.62), roughness: f.r + 0.2, envMapIntensity: 0.5 }),
      dark: M({ color: 0x23272a, roughness: 0.42 }),
      black: M({ color: 0x0e1011, roughness: 0.5, metalness: 0.2 }),
      crown: M({ color: f.c, map: cb, roughness: 0.13, metalness: 0.25, envMapIntensity: 1.25 }),
      gloss: M({ color: f.c, roughness: 0.1, metalness: 0.3, envMapIntensity: 1.2 }),
      acc: M({ color: f.a, roughness: 0.3, metalness: 0.35 }),
      white: M({ color: 0xf4f2ea, roughness: 0.5, metalness: 0 }),
      iface: M({ color: f.m, roughness: f.r + 0.16, map: grooves, envMapIntensity: 0.42 }),
      wface: M({ color: f.m, roughness: f.r + 0.2, map: milled, envMapIntensity: 0.95 }),
      dface: M({ color: 0xc9ced1, roughness: 0.42, metalness: 0.25, map: drvFace, envMapIntensity: 1.1 }),
    });
  }
  const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    g.add(o);
    return o;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // surface between rows of points; rows[r][i] = [x,y,z]
  function skin(rows, uv, closed = true) {
    const n = rows[0].length,
      p = [],
      t = [],
      ix = [];
    rows.forEach((r, j) =>
      r.forEach((q, i) => {
        p.push(...q);
        t.push(...uv(q, i / (n - 1), j / (rows.length - 1)));
      }),
    );
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i;
        ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (closed) {
      const N = g.attributes.normal;
      for (let j = 0; j < rows.length; j++) {
        const a = j * n,
          b = a + n - 1,
          v = new V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
        N.setXYZ(a, v.x, v.y, v.z);
        N.setXYZ(b, v.x, v.y, v.z);
      }
    }
    return g;
  }
  // ===== drivers and 3-woods: the outline from above tells you how each one plays =====
  // small and tall for the long wild ones, wide and stretched for the kind ones
  const WOODS = {
    starter: 'classic',
    timber: 'compact',
    moss: 'over',
    basalt: 'low',
    storm: 'deep',
    copper: 'pear',
    silver: 'tear',
    goldcrest: 'split',
    cider: 'egg',
    moonlit: 'moon',
    hallow: 'bat',
    cabin: 'old',
    aurora: 'swept',
    glacier: 'dart',
  };
  // w, d: how wide and how deep. t: how tall the crown stands. f: how tall the face is. k: how full the sides are
  // bend: moves a point of the outline. x and z run from 0 to 1 across the half width and the depth, n is how far round the back it is
  // face: how wide the face is next to the head behind it
  const BODY = {
    classic: {},
    compact: { w: 0.93, d: 0.8, t: 1.14, f: 1.08 },
    over: { w: 1.17, d: 1.14, t: 0.86, f: 0.92, k: 0.74 },
    low: { w: 1.02, d: 1.02, t: 0.66, f: 0.88, bend: (x, z, n) => [x * (1 - 0.16 * n * n), z] },
    deep: { w: 0.92, d: 0.86, t: 1.3, f: 1.34 },
    pear: { w: 0.98, d: 0.9, t: 1.24, f: 1.02, bend: (x, z, n) => [x * (x > 0 ? 1.08 : 1 - 0.34 * n) + 0.05 * n, z] },
    tear: { w: 1, d: 1.2, t: 0.94, bend: (x, z, n) => [x * (1 - 0.3 * Math.pow(n, 1.4)), z] },
    split: { w: 1.08, d: 1.12, t: 0.92, bend: (x, z, n) => [x, z * (1 - 0.34 * Math.exp(-Math.pow(x / 0.24, 2)) * n)] },
    egg: { w: 0.97, d: 1.04, t: 1.16, bend: (x, z, n) => [x * (1 - 0.2 * n * n), z] },
    moon: { w: 1.1, d: 1.2, t: 0.92, k: 1, face: 0.8 },
    bat: {
      w: 1.12,
      d: 1.06,
      t: 0.9,
      bend: (x, z, n) => [
        x,
        z *
          (1 -
            0.24 * Math.pow(Math.abs(Math.cos(x * Math.PI * 1.62)), 1.5) * Math.min(1, n * 1.6) +
            (Math.abs(x) < 0.2 ? 0.08 : 0)),
      ],
    },
    old: { w: 0.94, d: 0.88, t: 1.42, f: 1.1, plugs: 1, bend: (x, z, n) => [x * (1 - 0.1 * n), z] },
    swept: { w: 1.02, d: 1.14, t: 0.88, bend: (x, z, n) => [x * (1 - 0.12 * n) + 0.36 * n * n, z] },
    dart: {
      w: 1.06,
      d: 1.16,
      t: 0.78,
      f: 0.96,
      bend: (x, z, n) => [x * (1 - 0.34 * n * n), z * (1 - 0.12 * Math.exp(-Math.pow(x / 0.16, 2)) * n)],
    },
  };
  function wood(l, s, sq, h) {
    const g = new THREE.Group(),
      m = mat(l, h),
      K = BODY[WOODS[l] || 'classic'],
      N = 96,
      W_ = 0.064 * s * (K.w || 1),
      D = 0.105 * s * (K.d || 1),
      U = 0.021 * s * sq * (K.f || 1),
      L = -0.024 * s * sq,
      TOP = U + 0.019 * s * sq * (K.t || 1),
      BOT = -0.034 * s * sq;
    // outline: nearly flat across the face, a full round back, slightly fuller toward the toe
    const out = a => {
      const c = Math.cos(a),
        n = Math.sin(a),
        k = K.k || 0.82,
        // the face is narrower than the head behind it, so the front corners are always round
        q = 1 - (1 - (K.face || 0.85)) * Math.exp(-Math.max(0, n) * 5);
      if (n < 0) return [Math.sign(c) * Math.pow(Math.abs(c), 0.82) * W_ * q * (c > 0 ? 1.04 : 0.98), n * 0.01 * s, 0];
      let x = Math.sign(c) * Math.pow(Math.abs(c), k) * q * (c > 0 ? 1.04 : 0.98),
        z = Math.pow(n, K.k ? k : 0.88);
      if (K.bend) [x, z] = K.bend(x, z, n);
      return [x * W_, z * D, n];
    };
    const ring = (t, y) =>
        Array.from({ length: N + 1 }, (_, i) => {
          const [x, z, b] = out((i / N) * Math.PI * 2);
          return [x * t, y(t, b), 0.012 * s + (z - 0.012 * s) * t];
        }),
      flat = q => [q[0] * 8, q[2] * 8];
    const up = b => U * (1 - b * 0.72),
      lo = b => L * (1 - b * 0.86),
      rows = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(1 - i / n));
    const dome = t => Math.pow(1 - Math.pow(t, 2.3), 0.9);
    const crown = rows(
        t =>
          ring(t, (t, b) => {
            const e = up(b);
            return e + (TOP - e) * dome(t);
          }),
        14,
      ),
      sole = rows(
        t =>
          ring(1 - t, (q, b) => {
            const e = lo(b);
            return e + (BOT - e) * Math.pow(1 - Math.pow(q, 3), 0.9);
          }),
        12,
      );
    const cg = skin(crown, flat);
    cg.computeBoundingSphere();
    const c = add(g, cg, m.crown);
    c.material.side = THREE.DoubleSide;
    const so = add(g, skin(sole, flat), m.dark);
    so.material.side = THREE.DoubleSide;
    // band: titanium face at the front, accent ring round the back
    const band = (a0, a1, y0, y1, mm, push) => {
      const n = 40,
        rw = [0, 0.33, 0.66, 1].map(k =>
          Array.from({ length: n + 1 }, (_, i) => {
            const a = a0 + ((a1 - a0) * i) / n,
              [x, z, b] = out(a),
              q = 1 + push + 0.012 * Math.sin(k * Math.PI);
            return [x * q, y0(b) + (y1(b) - y0(b)) * k, 0.012 * s + (z - 0.012 * s) * q];
          }),
        );
      const o = add(
        g,
        skin(rw, (q, u, v) => [1 - u, 1 - v], false),
        mm,
      );
      mm.side = THREE.DoubleSide;
      return o;
    };
    band(Math.PI, Math.PI * 2, up, lo, m.dface, 0.0);
    band(0, Math.PI, up, b => up(b) * 0.2 + lo(b) * 0.8, m.gloss, 0);
    band(0.12, Math.PI - 0.12, b => up(b) * 0.45 + lo(b) * 0.55, lo, m.acc, 0.006);
    band(
      0,
      Math.PI * 2,
      b => up(b) - 0.0026 * s,
      b => up(b) + 0.0008 * s,
      m.acc,
      0.008,
    );
    // brass pins in a wooden head
    if (K.plugs)
      for (const [x, z] of [
        [-0.45, 0.4],
        [0.45, 0.4],
        [0, 0.62],
      ])
        add(
          g,
          new THREE.CylinderGeometry(0.0034 * s, 0.0034 * s, 0.0016, 16),
          m.metal,
          x * W_,
          U + (TOP - U) * dome(0.5) * 0.93,
          z * D,
        );
    // an accent line sweeping round the crown
    if (!K.plugs) {
      const pt = [];
      for (let i = 0; i <= 30; i++) {
        const a = 0.35 + ((Math.PI - 0.7) * i) / 30,
          [x, z, b] = out(a),
          t = 0.7 - 0.16 * Math.sin(a),
          e = up(b);
        pt.push(new V(x * t, e + (TOP - e) * dome(t) + 0.0002, 0.012 * s + (z - 0.012 * s) * t));
      }
      add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 40, 0.0011 * s, 6), m.acc);
    }
    // crown edge line and alignment mark
    add(g, box(0.0036 * s, 0.0014, 0.016 * s), m.white, 0, TOP * 0.86, 0.012 * s, -0.28);
    for (const q of [-1, 1]) add(g, box(0.0026 * s, 0.0012, 0.01 * s), m.acc, q * 0.012 * s, TOP * 0.85, 0.011 * s, -0.28);
    add(g, new THREE.CylinderGeometry(0.0095 * s, 0.0095 * s, 0.003, 20), m.metal, 0, BOT * 0.99, D * 0.72);
    add(g, box(0.05 * s, 0.0016, 0.008 * s), m.acc, 0, BOT * 1.0, D * 0.38);
    add(g, new THREE.CylinderGeometry(0.0085, 0.0115, 0.024, 18), m.gloss, HOSEL.x * 0.98, U * 0.9, 0.014, 0, 0, 0.42);
    return g;
  }
  function plate(pts, depth, bev) {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) q.length == 2 ? sh.lineTo(q[0], q[1]) : sh.quadraticCurveTo(q[0], q[1], q[2], q[3]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: bev > 0,
      bevelSize: bev,
      bevelThickness: bev,
      bevelSegments: 4,
      curveSegments: 24,
    });
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.104 + 0.5, p.getY(i) / 0.092 + 0.5);
    return g;
  }
  // ===== irons and wedges: the back tells you what you have. Less forgiving lines are blades, kinder ones are cavity backs =====
  const IRONS = {
    starter: 'cavity',
    moss: 'wide',
    cider: 'hollow',
    copper: 'split',
    goldcrest: 'pocket',
    silver: 'half',
    timber: 'muscle',
    basalt: 'blade',
    storm: 'forged',
    moonlit: 'crescent',
    hallow: 'bat',
    cabin: 'log',
    aurora: 'ribbon',
    glacier: 'gem',
  };
  // sizes here are thousandths of a yard. y runs from the sole, about -34, up to the toe, about 40
  // t: how thick the head is at a point; c: what other material shows, wherever its number is above zero
  const ramp = (a, b, v) => {
    v = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return v * v * (3 - 2 * v);
  };
  const wedge_ = (top, w) => y => top + w * Math.pow(Math.min(1, Math.max(0, (14 - y) / 46)), 1.15);
  const BACK = {
    // weight all round the rim, a dark hollow in the middle
    cavity: {
      t: (x, y, d) => {
        const b = wedge_(9, 16)(y),
          k = ramp(6, 8, d) * ramp(-15, -12, y);
        return b + (4 - b) * k;
      },
      c: { dark: (x, y, d) => Math.min(d - 7, y + 13.5) },
    },
    // the most forgiving: a big sole and the deepest cavity
    wide: {
      t: (x, y, d) => {
        const b = wedge_(10.5, 23)(y),
          k = ramp(5, 7, d) * ramp(-13, -10, y);
        return b + (2.6 - b) * k + 4 * ramp(10, 8, Math.hypot(x - 6, y - 3));
      },
      c: { dark: (x, y, d) => Math.min(d - 6, y + 11.5), acc: (x, y) => 9 - Math.hypot(x - 6, y - 3) },
    },
    // no hollow to be seen: the body is a sealed shell
    hollow: {
      t: (x, y, d) => wedge_(8, 18)(y) + 3.2 * ramp(0, 16, d) - 1.6 * ramp(1.6, 0, Math.abs(y + 6 - x * 0.12)),
      c: { satin: (x, y) => y + 6 - x * 0.12, dark: (x, y) => 1.2 - Math.abs(y + 6 - x * 0.12) },
    },
    // two hollows either side of a spine
    split: {
      t: (x, y, d) => {
        const b = wedge_(8, 15)(y),
          k = ramp(5.5, 7.5, d) * ramp(-14, -11, y) * ramp(3.4, 5.4, Math.abs(x - 6 - y * 0.12));
        return b + (3.8 - b) * k;
      },
      c: { dark: (x, y, d) => Math.min(d - 6.5, y + 12.5, Math.abs(x - 6 - y * 0.12) - 4.4) },
    },
    // a thin blade up top with a slot cut down into the sole
    pocket: {
      t: (x, y, d) => {
        const b = 6 + 14 * ramp(0, -5, y) + 5 * ramp(-6, -34, y);
        return b - 11 * ramp(6, 8, d + 3) * ramp(-17.5, -15.5, y) * ramp(-6.5, -8.5, y);
      },
      c: { satin: (x, y) => y + 3, dark: (x, y, d) => Math.min(d - 4, y + 16.5, -7.5 - y) },
    },
    // a shallow scoop above, solid metal below
    half: {
      t: (x, y, d) => {
        const b = wedge_(7, 13)(y);
        return b - 3.4 * ramp(5, 7, d) * ramp(-3 + x * 0.1, x * 0.1, y);
      },
      c: { satin: (x, y, d) => Math.min(d - 6, y + 1.5 - x * 0.1) },
    },
    // muscle back: thin, with one hard step of weight behind the ball
    muscle: {
      t: (x, y) => 4.6 + 6.6 * ramp(-2 + x * 0.1, -5 + x * 0.1, y) + 4 * ramp(-8, -34, y),
      c: {},
    },
    // a pure blade: nothing but a smooth swell of metal
    blade: {
      t: (x, y) => 4.2 + 7.4 * Math.exp(-(((y + 18) / 12) ** 2)) + 2 * ramp(-20, -34, y),
      c: {},
    },
    // a blade with the muscle cut to a point like an arrowhead
    forged: {
      t: (x, y) => 4 + 6.5 * ramp(1.6, -1.6, y + 4 + Math.abs(x - 6) * 0.42) + 4.5 * ramp(-12, -34, y),
      c: { satin: (x, y) => y + 4 + Math.abs(x - 6) * 0.42 },
    },
    // the weight is a crescent moon
    crescent: {
      t: (x, y, d) => {
        const m = Math.min(ramp(25, 23, Math.hypot(x - 5, y + 3)), ramp(18.5, 20.5, Math.hypot(x - 9, y - 5)));
        return 5.2 + 6.4 * m * ramp(2, 5, d) + 8 * ramp(-20, -34, y);
      },
      c: {
        crown: (x, y) => -Math.min(24 - Math.hypot(x - 5, y + 3), Math.hypot(x - 9, y - 5) - 19.5),
        acc: (x, y) => 3 - Math.hypot(x - 9, y - 5),
      },
    },
    // a carved grin
    bat: {
      t: (x, y, d) => 5.2 + 2.4 * ramp(0.8, -0.8, grinAt(x, y)) * ramp(1, 4, d) + 10 * ramp(-16, -34, y),
      c: { acc: (x, y, d) => Math.min(grinAt(x, y), d - 2) },
    },
    // stacked like the wall of a cabin
    log: {
      t: (x, y, d) =>
        wedge_(6.5, 12)(y) + 3.4 * Math.sqrt(Math.max(0, 1 - Math.pow(((((y + 34) % 12) + 12) % 12) / 6 - 1, 2))) * ramp(1, 4, d),
      c: { crown: (x, y, d) => Math.min(d - 4, 21 - Math.abs(x - 9), 4.6 - Math.abs(((((y + 34) % 12) + 12) % 12) - 6)) },
    },
    // bands of light across the back
    ribbon: {
      t: (x, y, d) => wedge_(6, 11)(y) + 2.2 * ramp(-0.6, 1.2, ribAt(x, y)) * ramp(1, 4, d),
      c: { acc: (x, y, d) => Math.min(ribAt(x, y) - 0.5, d - 3) },
    },
    // cut like a stone, ridges meeting in the middle
    gem: {
      t: (x, y, d) => {
        const u = Math.abs(x - 7),
          v = y - 2;
        return (
          4.4 +
          Math.max(0, 9 - Math.max(u * 0.5, Math.abs(v) * 0.42, (u + Math.abs(v)) * 0.36)) * ramp(0, 3, d) +
          8 * ramp(-20, -34, y)
        );
      },
      c: {
        acc: (x, y, d) =>
          Math.min(
            d - 3,
            1 -
              Math.abs(
                Math.max(Math.abs(x - 7) * 0.5, Math.abs(y - 2) * 0.42, (Math.abs(x - 7) + Math.abs(y - 2)) * 0.36) - 7.4,
              ) *
                1.6,
          ),
      },
    },
  };
  // above zero inside a carved pumpkin face: two eyes and a toothy grin
  const ribAt = (x, y) => 2.6 - Math.abs(((((y - x * 0.42 + 5 * Math.sin(x * 0.09) + 60) % 13) + 13) % 13) - 6.5);
  const grinAt = (x, y) => {
    const u = Math.abs(x - 9),
      eye = Math.min(y - 7, 15.5 - y - Math.abs(u - 9.5) * 1.5),
      v = (x - 9) / 21,
      up = -7.5 + 9 * v * v,
      lo = -17.5 + 19 * v * v,
      tooth = Math.min(3.4 - Math.abs(Math.abs(x - 9) - 7), y - (up - 4.2)),
      low = Math.min(3 - Math.abs(x - 9), lo + 4.4 - y);
    return Math.max(eye, Math.min(up - y, y - lo, 21 - u, -tooth, -low));
  };
  function inlay(m, c, step) {
    const id = 'in_' + c + step;
    if (m[id]) return m[id];
    const o = m[c].clone();
    o.side = THREE.DoubleSide;
    if (c == 'satin') o.envMapIntensity = 1.5;
    if (c == 'dark') o.envMapIntensity = 2.2;
    o.polygonOffset = true;
    o.polygonOffsetFactor = o.polygonOffsetUnits = -step * 2;
    o.onBeforeCompile = q => {
      q.vertexShader =
        'attribute float shows;varying float vShows;\n' +
        q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShows=shows;');
      q.fragmentShader =
        'varying float vShows;\n' +
        q.fragmentShader.replace('#include <map_fragment>', 'if(vShows<0.)discard;\n#include <map_fragment>');
    };
    o.customProgramCacheKey = () => 'inlay';
    return (m[id] = o);
  }
  function iron(l, wg, h_) {
    const g = new THREE.Group(),
      m = mat(l, h_),
      kind = IRONS[l] || 'cavity',
      B = BACK[kind],
      thin = ['muscle', 'blade', 'forged'].includes(kind),
      fat = kind == 'wide' || kind == 'hollow',
      t = new THREE.Group();
    g.add(t);
    t.rotation.x = wg ? 0.86 : 0.52;
    t.position.set(0, -0.004, 0.006);
    // blades are shorter from heel to toe, the forgiving ones a little longer and taller. One wedge has a high toe
    const T = (wg ? 0.045 : 0.04) * (fat ? 1.06 : thin ? 0.96 : 1) + (wg && kind == 'split' ? 0.007 : 0),
      e = fat ? 0.004 : thin ? -0.004 : 0,
      P = [
        [-0.044, -0.03],
        [0.026, -0.034],
        [0.052 + e, -0.032, 0.052 + e, -0.004],
        [0.053 + e, T * 0.75, 0.036 + e, T],
        [0.022, T * 1.06, 0.004, T * 0.62],
        [-0.03, 0.004, -0.046, -0.002],
        [-0.052, -0.016, -0.044, -0.03],
      ];
    const sh = new THREE.Shape();
    sh.moveTo(P[0][0], P[0][1]);
    for (const q of P.slice(1)) q.length == 2 ? sh.lineTo(q[0], q[1]) : sh.quadraticCurveTo(q[0], q[1], q[2], q[3]);
    const O = sh.getPoints(18),
      x0 = Math.min(...O.map(q => q.x)),
      x1 = Math.max(...O.map(q => q.x)),
      NX = 116,
      NY = 66,
      F = -0.0022,
      cut = x => {
        let a = 9,
          b = -9;
        for (let i = 0; i < O.length; i++) {
          const p = O[i],
            q = O[(i + 1) % O.length];
          if (p.x == q.x || (p.x - x) * (q.x - x) > 0) continue;
          const y = p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x);
          a = Math.min(a, y);
          b = Math.max(b, y);
        }
        return [a, b];
      },
      edge = (x, y) => {
        let d = 9;
        for (let i = 0; i < O.length; i++) {
          const p = O[i],
            q = O[(i + 1) % O.length],
            ux = q.x - p.x,
            uy = q.y - p.y,
            L = ux * ux + uy * uy || 1,
            k = Math.min(1, Math.max(0, ((x - p.x) * ux + (y - p.y) * uy) / L));
          d = Math.min(d, Math.hypot(x - p.x - ux * k, y - p.y - uy * k));
        }
        return d * 1000;
      };
    // the back, point by point, rounded over at its edges
    const pos = [],
      uv = [],
      ix = [],
      shows = Object.fromEntries(Object.keys(B.c).map(k => [k, []])),
      rim = [[], []];
    for (let i = 0; i <= NX; i++) {
      const x = x0 + (x1 - x0) * (0.0004 + 0.9992 * (0.5 - 0.175 * Math.cos((i / NX) * Math.PI) - 0.65 * (0.5 - i / NX))),
        [a, b] = cut(x);
      for (let k = 0; k <= NY; k++) {
        const y = a + ((b - a) * k) / NY,
          d = edge(x, y),
          r = Math.max(0, 1 - d / 2.4),
          z = B.t(x * 1000, y * 1000, d) - 2.2 - 2 * (1 - Math.sqrt(1 - r * r));
        pos.push(x, y, z / 1000);
        uv.push(x * 8, y * 8);
        for (const c in shows) shows[c].push(B.c[c](x * 1000, y * 1000, d));
        if (k == 0) rim[0].push([x, y, z / 1000]);
        if (k == NY) rim[1].push([x, y, z / 1000]);
        if (i < NX && k < NY) {
          const q = i * (NY + 1) + k,
            w = q + NY + 1;
          ix.push(q, w, q + 1, q + 1, w, w + 1);
        }
      }
    }
    const whole = new THREE.BufferGeometry();
    whole.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    whole.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    whole.setIndex(ix);
    whole.computeVertexNormals();
    m.metal.side = THREE.DoubleSide;
    add(t, whole, m.metal);
    // the other materials are the same surface, cut off cleanly where their number drops below zero
    let step = 0;
    for (const c in shows) {
      const q = whole.clone();
      q.setAttribute('shows', new THREE.Float32BufferAttribute(shows[c], 1));
      add(t, q, inlay(m, c, ++step));
    }
    // the edge from the face round to the back, then the face itself
    for (const r of rim)
      add(
        t,
        skin([r.map(q => [q[0], q[1], F]), r], q => [q[0] * 8, q[2] * 8], false),
        m.metal,
      );
    add(t, new THREE.ShapeGeometry(sh, 18), m.metal, 0, 0, F);
    const f = plate(
      P.map(q => q.map(v => v * 0.955)),
      0.0004,
      0,
    );
    add(t, f, wg ? m.wface : m.iface, 0, 0.0004, -0.003);
    add(t, box(wg ? 0.05 : 0.052, 0.0017, 0.0008), m.acc, 0.001, -0.0225, -0.0036);
    // small marks, each sitting on the surface under it
    const on = (x, y) => (B.t(x, y, edge(x / 1000, y / 1000)) - 2.2) / 1000,
      lean = (x, y) => Math.atan2(on(x, y - 3) - on(x, y + 3), 0.006),
      bar = (x, y, w, h, mm) => add(t, box(w / 1000, h / 1000, 0.0012), mm, x / 1000, y / 1000, on(x, y), lean(x, y)),
      dot = (x, y, r, mm) =>
        add(
          t,
          new THREE.CylinderGeometry(r / 1000, r / 1000, 0.0012, 22),
          mm,
          x / 1000,
          y / 1000,
          on(x, y),
          Math.PI / 2 + lean(x, y),
        );
    const deco = {
      cavity: () => (bar(6, -4, 34, 4.4, m.acc), bar(20, 4, 14, 2.2, m.white)),
      wide: () => bar(4, -22, 46, 3, m.acc),
      hollow: () => (dot(38, 12, 3.6, m.acc), bar(0, -18, 40, 2.4, m.acc)),
      split: () => bar(5.4, 2, 2.6, 20, m.acc),
      pocket: () => bar(4, -12, 26, 4, m.acc),
      half: () => (bar(2, -14, 30, 2.2, m.acc), dot(30, 14, 2.4, m.acc)),
      muscle: () => bar(4, -13, 28, 2.6, m.acc),
      blade: () => dot(4, -17, 3, m.acc),
      forged: () => bar(6, -17, 3, 9, m.acc),
      crescent: () => 0,
      bat: () => bar(4, -26, 30, 2, m.acc),
      log: () => (dot(-16, -8, 2.6, m.acc), dot(33, -8, 2.6, m.acc)),
      ribbon: () => dot(36, 18, 2.6, m.white),
      gem: () => bar(4, -26, 26, 2, m.acc),
    };
    deco[kind]();
    // wedges get milled dots, the way real ones do
    if (wg && (thin || kind == 'split')) for (let i = 0; i < 3; i++) dot(-22 + i * 7, -22, 2, m.dark);
    add(g, new THREE.CylinderGeometry(0.0082, 0.0098, 0.046, 20), m.metal, -0.0555, 0.01, 0.01, 0.02, 0, 0.5);
    return g;
  }
  // ===== putters: ten shapes, from thin blades to big mallets =====
  // every shape is drawn from above, x toe to heel and y back from the face, then given its depth
  const PUTTERS = {
    starter: 'blade',
    timber: 'slim',
    moss: 'moon',
    basalt: 'fang',
    storm: 'wing',
    copper: 'wide',
    silver: 'flange',
    goldcrest: 'fang',
    cider: 'ring',
    moonlit: 'crescent',
    hallow: 'bat',
    cabin: 'log',
    aurora: 'halo',
    glacier: 'gem',
  };
  const TOP = -0.01,
    SOLE = -0.0288;
  const draw = f => {
      const s = new THREE.Shape();
      f(s);
      s.closePath();
      return s;
    },
    // a rounded rectangle, from x0 to x1 and z0 to z1
    rect = (x0, x1, z0, z1, r) =>
      draw(s => {
        s.moveTo(x0 + r, z0);
        s.lineTo(x1 - r, z0);
        s.quadraticCurveTo(x1, z0, x1, z0 + r);
        s.lineTo(x1, z1 - r);
        s.quadraticCurveTo(x1, z1, x1 - r, z1);
        s.lineTo(x0 + r, z1);
        s.quadraticCurveTo(x0, z1, x0, z1 - r);
        s.lineTo(x0, z0 + r);
        s.quadraticCurveTo(x0, z0, x0 + r, z0);
      }),
    // the same outline on both sides: P runs from the face round to the middle of the back
    even = P =>
      draw(s => {
        s.moveTo(-P[0][0], P[0][1]);
        s.lineTo(P[0][0], P[0][1]);
        for (const q of P.slice(1)) q.length == 2 ? s.lineTo(q[0], q[1]) : s.quadraticCurveTo(q[0], q[1], q[2], q[3]);
        for (let i = P.length - 1; i > 0; i--) {
          const q = P[i],
            b = P[i - 1].slice(-2);
          q.length == 2 ? s.lineTo(-b[0], b[1]) : s.quadraticCurveTo(-q[0], q[1], -b[0], b[1]);
        }
      });
  function slab(g, sh, m, top = TOP, low = SOLE, bev = 0.0016) {
    const b = new THREE.ExtrudeGeometry(sh, {
      depth: top - low - bev * 2,
      bevelEnabled: true,
      bevelSize: bev,
      bevelThickness: bev,
      bevelSegments: 3,
      curveSegments: 20,
    });
    b.rotateX(Math.PI / 2);
    const u = b.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, b.attributes.position.getX(i) * 8, b.attributes.position.getZ(i) * 8);
    return add(g, b, m, 0, top - bev, 0);
  }
  const round = (g, r, h, m, x, y, z) => add(g, new THREE.CylinderGeometry(r, r, h, 28), m, x, y, z);
  function putter(l, h) {
    const g = new THREE.Group(),
      m = mat(l, h),
      kind = PUTTERS[l] || 'blade',
      hole = (s, x, z, r) => {
        const p = new THREE.Path();
        p.absarc(x, z, r, 0, Math.PI * 2, true);
        s.holes.push(p);
        return s;
      },
      // the face: a dark plate with a coloured insert
      face = (w, ins = 0.074, mm = m.dark) => {
        add(g, box(w * 2 + 0.002, 0.0205, 0.004), mm, 0, -0.0192, -0.0016);
        add(g, box(ins, 0.0145, 0.002), m.acc, 0, -0.0188, -0.0042);
      },
      // lines to aim with, on a surface at height y
      sight = (y, z, len, three = 1) => {
        for (const x of three ? [-0.0066, 0, 0.0066] : [0])
          add(g, box(x ? 0.0016 : 0.0026, 0.0012, len), x ? m.white : three ? m.acc : m.white, x, y, z);
      },
      // a stepped neck, or a plain round one
      neck = mm => {
        add(g, box(0.01, 0.03, 0.011), mm, -0.03, 0.004, 0.009);
        add(g, box(0.024, 0.009, 0.01), mm, -0.04, 0.018, 0.01);
      },
      post = mm => {
        const c = add(g, new THREE.CylinderGeometry(0.0062, 0.0074, 0.04, 20), mm, -0.047, 0.006, 0.01);
        c.rotation.z = 0.3;
      };
    const K = {
      // the classic: a thin top line, a low flange and weight in the heel and toe
      blade() {
        slab(g, rect(-0.059, 0.059, 0, 0.009, 0.003), m.metal);
        slab(g, rect(-0.057, 0.057, 0.002, 0.037, 0.006), m.metal, -0.0215);
        for (const e of [-1, 1]) {
          slab(g, rect(e < 0 ? -0.058 : 0.034, e < 0 ? -0.034 : 0.058, 0.004, 0.034, 0.005), m.metal, -0.0145);
          round(g, 0.0056, 0.002, m.acc, e * 0.046, -0.014, 0.021);
        }
        face(0.058);
        sight(-0.021, 0.022, 0.022, 0);
        neck(m.metal);
      },
      // barely thicker than a ruler, with a strip of colour along the back
      slim() {
        slab(
          g,
          draw(s => {
            s.moveTo(-0.056, 0);
            s.lineTo(0.058, 0);
            s.quadraticCurveTo(0.066, 0.008, 0.056, 0.014);
            s.quadraticCurveTo(0, 0.022, -0.054, 0.013);
            s.quadraticCurveTo(-0.062, 0.007, -0.056, 0);
          }),
          m.metal,
          -0.007,
        );
        add(g, box(0.076, 0.009, 0.004), m.acc, 0.002, -0.0185, 0.0165);
        face(0.055, 0.06, m.metal);
        sight(-0.0066, 0.008, 0.013, 0);
        post(m.metal);
      },
      // a plain half moon
      moon() {
        slab(
          g,
          even([
            [0.058, 0],
            [0.062, 0.03, 0.044, 0.05],
            [0.026, 0.068, 0, 0.068],
          ]),
          m.satin,
          -0.0135,
        );
        slab(g, rect(-0.059, 0.059, 0, 0.012, 0.004), m.metal);
        slab(
          g,
          even([
            [0.03, 0.018],
            [0.036, 0.034, 0.024, 0.044],
            [0.014, 0.053, 0, 0.053],
          ]),
          m.crown,
          -0.0115,
          -0.02,
        );
        face(0.058);
        sight(-0.0108, 0.036, 0.03);
        neck(m.metal);
      },
      // the swept-back horns
      fang() {
        slab(
          g,
          even([
            [0.06, 0],
            [0.06, 0.02],
            [0.06, 0.028, 0.052, 0.034],
            [0.05, 0.088],
            [0.046, 0.098, 0.038, 0.094],
            [0.026, 0.048],
            [0, 0.048],
          ]),
          m.satin,
        );
        face(0.06);
        sight(-0.0095, 0.026, 0.04);
        for (const x of [-0.043, 0.043]) round(g, 0.0058, 0.002, m.metal, x, -0.0098, 0.078);
        neck(m.satin);
      },
      // a wide square frame with weights out at the four corners
      wing() {
        slab(
          g,
          even([
            [0.062, 0],
            [0.064, 0.016],
            [0.044, 0.03],
            [0.044, 0.052],
            [0.066, 0.062],
            [0.066, 0.088],
            [0.05, 0.092],
            [0.03, 0.074],
            [0, 0.074],
          ]),
          m.satin,
          -0.012,
        );
        slab(g, rect(-0.016, 0.016, 0.006, 0.07, 0.005), m.crown, -0.0085);
        slab(g, rect(-0.063, 0.063, 0, 0.009, 0.003), m.metal);
        for (const e of [-1, 1]) {
          round(g, 0.0082, 0.004, m.metal, e * 0.056, -0.0115, 0.078);
          round(g, 0.0046, 0.0052, m.acc, e * 0.056, -0.0115, 0.078);
        }
        face(0.062);
        sight(-0.0078, 0.038, 0.052);
        neck(m.metal);
      },
      // a deep, square-shouldered blade in two steps
      wide() {
        slab(g, rect(-0.057, 0.057, 0, 0.05, 0.007), m.metal, -0.019);
        slab(g, rect(-0.058, 0.058, 0, 0.022, 0.004), m.metal);
        slab(g, rect(-0.03, 0.03, 0.026, 0.045, 0.003), m.dark, -0.0178, -0.026);
        for (const e of [-1, 1]) round(g, 0.0062, 0.002, m.acc, e * 0.044, -0.0186, 0.036);
        face(0.057);
        sight(-0.0095, 0.0115, 0.018, 0);
        sight(-0.0174, 0.0355, 0.017, 0);
        neck(m.metal);
      },
      // slim and polished, a soft curved flange and one dot
      flange() {
        slab(g, rect(-0.06, 0.06, 0, 0.0075, 0.003), m.metal);
        slab(
          g,
          even([
            [0.058, 0.002],
            [0.062, 0.02, 0.046, 0.026],
            [0.024, 0.033, 0, 0.033],
          ]),
          m.metal,
          -0.0195,
        );
        face(0.059, 0.05, m.metal);
        round(g, 0.0032, 0.0016, m.acc, 0, -0.0095, 0.0042);
        add(g, box(0.05, 0.0012, 0.0016), m.acc, 0, -0.019, 0.0225);
        post(m.metal);
      },
      // a half barrel with a ring cut through it, big enough to scoop up a ball
      ring() {
        slab(
          g,
          hole(
            even([
              [0.056, 0],
              [0.064, 0.03, 0.052, 0.054],
              [0.034, 0.084, 0, 0.084],
            ]),
            0,
            0.05,
            0.0225,
          ),
          m.satin,
        );
        const t = add(g, new THREE.TorusGeometry(0.0238, 0.0022, 10, 48), m.acc, 0, TOP + 0.0002, 0.05, Math.PI / 2);
        t.scale.z = 0.6;
        slab(g, rect(-0.058, 0.058, 0, 0.01, 0.003), m.metal, -0.0085);
        face(0.057);
        sight(-0.008, 0.015, 0.022);
        neck(m.metal);
      },
      // a crescent moon behind a straight face, with a star in its arms
      crescent() {
        const s = draw(q => {
          q.absarc(0.004, 0.036, 0.05, -0.62, Math.PI + 0.62, false);
        });
        slab(g, hole(s, 0.011, 0.043, 0.0315), m.metal, -0.0115);
        slab(g, rect(-0.06, 0.06, 0, 0.0125, 0.004), m.crown);
        const st = draw(q => {
          for (let i = 0; i < 10; i++) {
            const r = i % 2 ? 0.0036 : 0.0088,
              a = (i * Math.PI) / 5 + Math.PI / 2;
            q[i ? 'lineTo' : 'moveTo'](0.011 + Math.cos(a) * r, 0.04 + Math.sin(a) * r);
          }
        });
        slab(g, st, m.acc, -0.0135, -0.025, 0.0008);
        add(g, box(0.004, 0.006, 0.062), m.dark, 0.011, -0.0245, 0.043);
        face(0.059);
        sight(-0.0095, 0.0065, 0.011);
        neck(m.crown);
      },
      // wings spread and a scalloped back edge
      bat() {
        slab(
          g,
          even([
            [0.052, 0],
            [0.056, 0.012],
            [0.074, 0.016],
            [0.072, 0.034, 0.066, 0.058],
            [0.052, 0.044, 0.041, 0.068],
            [0.026, 0.052, 0.013, 0.078],
            [0.006, 0.084, 0, 0.092],
          ]),
          m.satin,
          -0.012,
        );
        for (const e of [-1, 1])
          for (const [x, z] of [
            [0.062, 0.05],
            [0.039, 0.058],
          ]) {
            const L = Math.hypot(x - 0.016, z - 0.014),
              b = add(g, box(0.0026, 0.003, L), m.acc, (e * (x + 0.016)) / 2, -0.0114, (z + 0.014) / 2);
            b.rotation.y = e * Math.atan2(x - 0.016, z - 0.014);
          }
        slab(
          g,
          even([
            [0.012, 0.008],
            [0.014, 0.05, 0, 0.078],
          ]),
          m.crown,
          -0.0088,
        );
        slab(g, rect(-0.053, 0.053, 0, 0.009, 0.003), m.metal);
        face(0.053);
        sight(-0.0082, 0.03, 0.03, 0);
        neck(m.metal);
      },
      // three logs, stacked behind a brass face
      log() {
        slab(g, rect(-0.056, 0.056, 0, 0.012, 0.003), m.metal);
        for (const [y, z, r] of [
          [-0.0205, 0.0215, 0.0088],
          [-0.0205, 0.0385, 0.0088],
        ]) {
          add(g, new THREE.CylinderGeometry(r, r, 0.112, 26).rotateZ(Math.PI / 2), m.crown, 0, y, z);
          for (const e of [-1, 1]) {
            add(g, new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.0012, 26).rotateZ(Math.PI / 2), m.metal, e * 0.0564, y, z);
            add(g, new THREE.CylinderGeometry(r * 0.4, r * 0.4, 0.0016, 20).rotateZ(Math.PI / 2), m.crown, e * 0.0565, y, z);
          }
        }
        add(g, new THREE.CylinderGeometry(0.0084, 0.0084, 0.108, 26).rotateZ(Math.PI / 2), m.crown, 0, -0.0095, 0.03);
        for (const x of [-0.04, 0.04]) add(g, box(0.006, 0.0012, 0.03), m.metal, x, -0.0008, 0.03);
        face(0.056);
        sight(-0.0009, 0.03, 0.013, 0);
        neck(m.metal);
      },
      // two rings of light, one inside the other
      halo() {
        slab(g, rect(-0.06, 0.06, 0, 0.011, 0.004), m.metal);
        for (const [r, w, mm, y] of [
          [0.056, 0.0085, m.satin, -0.0125],
          [0.036, 0.0055, m.acc, -0.0145],
        ]) {
          const q = draw(p => p.absarc(0, 0.008, r, 0, Math.PI, false)),
            i = new THREE.Path();
          i.absarc(0, 0.0095, r - w, 0.02, Math.PI - 0.02, false);
          q.holes.push(i);
          slab(g, q, mm, y, SOLE + 0.001, 0.001);
        }
        slab(g, rect(-0.008, 0.008, 0.008, 0.064, 0.003), m.crown, -0.0112);
        face(0.059);
        sight(-0.0105, 0.036, 0.046, 0);
        neck(m.metal);
      },
      // a block of cut ice
      gem() {
        const E = k =>
          even([
            [0.058 * k + 0.002, 0.02 - 0.02 * k],
            [0.062 * k, 0.034],
            [0.036 * k, 0.034 + 0.046 * k],
            [0, 0.034 + 0.046 * k],
          ]);
        slab(g, E(1), m.satin, -0.019, SOLE, 0.0006);
        slab(g, E(0.84), m.metal, -0.0145, -0.021, 0.0006);
        slab(g, E(0.62), m.crown, -0.0105, -0.016, 0.0006);
        slab(g, rect(-0.06, 0.06, 0, 0.0095, 0.002), m.metal);
        face(0.059);
        sight(-0.0098, 0.034, 0.034);
        neck(m.metal);
      },
    };
    K[kind]();
    return g;
  }
  function head(k, l, h) {
    return k == 'driver'
      ? wood(l, 1, 1, h)
      : k == 'wood'
        ? wood(l, 0.84, 0.72, h)
        : k == 'putter'
          ? putter(l, h)
          : iron(l, k == 'wedge', h);
  }
  // shaft and grip materials
  const rod = (k, l, g = 'std', sh = 'std', h = 'std') => {
    const m = mat(l, h),
      G = PARTS.g[g] || PARTS.g.std,
      S = PARTS.s[sh],
      w = k == 'driver' || k == 'wood',
      gr = gripT.clone();
    gr.needsUpdate = true;
    gr.repeat.set(3, 9);
    return {
      shaft:
        !S || sh == 'std'
          ? w
            ? M({ color: 0x1b1e21, roughness: 0.22, metalness: 0.4 })
            : M({ color: 0xd5d9db, roughness: 0.16 })
          : M({
              color: 0xffffff,
              map: skinT(S, 1, S.k == 'grad' ? 1 : S.k == 'wood' ? 2 : 7),
              roughness: S.k == 'metal' ? 0.18 : 0.26,
              metalness: S.k == 'metal' ? 1 : 0.15,
              envMapIntensity: S.k == 'metal' ? 1.1 : 0.7,
            }),
      grip:
        g == 'std'
          ? M({ color: 0x2b2e30, map: gr, roughness: 0.85, metalness: 0 })
          : M({
              color: 0xffffff,
              map: skinT(G, 1, G.k == 'serape' || G.k == 'stars' ? 2 : 4),
              roughness: 0.72,
              metalness: 0,
              envMapIntensity: 0.7,
            }),
      band: m.acc,
      ferrule: m.black,
    };
  };
  // ---- headcovers and the bag, for the tee and the bag screen. Yards, standing on y = 0
  const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n),
    sph = (r, n = 18) => new THREE.SphereGeometry(r, n, (n * 0.7) | 0),
    flat_ = (c, r = 0.8) => M({ color: c, roughness: r, metalness: 0, envMapIntensity: 0.7 });
  function cover(id, s = 1) {
    const p = PARTS.c[id] || PARTS.c.std,
      g = new THREE.Group(),
      m = M({ color: 0xffffff, map: skinT(p, 2, 1), roughness: 0.95, metalness: 0, envMapIntensity: 0.65 }),
      P = flat_(p.p ?? 0xd5432a, 0.95),
      Q = flat_(p.q ?? 0xf7f0d8, 0.95),
      K = flat_(0x14181a, 0.3);
    const pr = [
      [0.028, 0],
      [0.031, 0.05],
      [0.034, 0.1],
      [0.056, 0.135],
      [0.068, 0.175],
      [0.066, 0.215],
      [0.048, 0.247],
      [0.02, 0.262],
      [0, 0.264],
    ].map(q => new V2(q[0], q[1]));
    add(g, new THREE.LatheGeometry(pr, 24), m);
    const t = p.t || 'pom';
    if (t == 'pom') add(g, sph(0.036), P, 0, 0.285, 0);
    if (t == 'bear' || t == 'fox' || t == 'owl') {
      for (const e of [-1, 1]) {
        if (t == 'bear') add(g, sph(0.024), P, e * 0.046, 0.248, 0);
        else
          add(
            g,
            new THREE.ConeGeometry(t == 'owl' ? 0.018 : 0.026, t == 'owl' ? 0.045 : 0.068, 10),
            P,
            e * 0.04,
            0.265,
            0,
            0,
            0,
            -e * 0.28,
          );
        add(g, sph(t == 'owl' ? 0.021 : 0.0085), t == 'owl' ? Q : K, e * 0.024, 0.205, 0.058);
        if (t == 'owl') add(g, sph(0.01), K, e * 0.024, 0.205, 0.074);
      }
      if (t == 'owl') add(g, new THREE.ConeGeometry(0.01, 0.026, 8), flat_(0xe07a2a), 0, 0.182, 0.07, 2.4);
      else {
        const n = add(g, sph(0.03), Q, 0, 0.176, 0.052);
        n.scale.set(1, 0.72, t == 'fox' ? 1.5 : 1);
        add(g, sph(0.01), K, 0, 0.184, t == 'fox' ? 0.096 : 0.082);
      }
    }
    if (t == 'cactus') {
      for (const e of [-1, 1]) {
        add(g, cyl(0.017, 0.017, 0.05), m, e * 0.076, 0.19, 0, 0, 0, 1.57);
        add(g, sph(0.017), m, e * 0.1, 0.19, 0);
        add(g, cyl(0.017, 0.017, 0.055), m, e * 0.1, 0.218, 0);
        add(g, sph(0.017), m, e * 0.1, 0.246, 0);
      }
      add(g, sph(0.018), flat_(0xe0527a), 0, 0.272, 0);
    }
    g.scale.setScalar(s);
    return g;
  }
  // the whole bag, with whatever the clubs are wearing. f = {iron:[line,head], ...}
  function bag(bg, cv, f) {
    const p = PARTS.b[bg] || PARTS.b.std,
      g = new THREE.Group(),
      t = new THREE.Group(),
      mt = p.k == 'metal',
      m = M({
        color: 0xffffff,
        map: skinT(p, 2, 2),
        roughness: mt ? 0.32 : 0.86,
        metalness: mt ? 0.8 : 0,
        envMapIntensity: mt ? 1 : 0.7,
      }),
      A = flat_(p.a),
      S = flat_(p.s, 0.6);
    g.add(t);
    t.rotation.x = 0.2;
    const b = (geo, mm, ...a) => add(t, geo, mm, ...a);
    b(cyl(0.15, 0.128, 0.8, 28), m, 0, 0.43, 0);
    b(cyl(0.136, 0.142, 0.07, 28), A, 0, 0.035, 0);
    b(cyl(0.168, 0.154, 0.075, 28), A, 0, 0.85, 0);
    b(new THREE.TorusGeometry(0.164, 0.011, 8, 30), S, 0, 0.888, 0, 1.57);
    b(cyl(0.155, 0.155, 0.012, 28), flat_(0x101314), 0, 0.886, 0);
    const pk = (w, h, d, x, y, z, mm) => {
      const o = b(sph(0.5, 20), mm, x, y, z);
      o.scale.set(w, h, d);
      return o;
    };
    pk(0.22, 0.3, 0.14, 0, 0.26, 0.12, m);
    pk(0.19, 0.2, 0.11, 0, 0.6, 0.125, A);
    for (const [y, w] of [
      [0.36, 0.15],
      [0.66, 0.12],
    ])
      b(box(w, 0.007, 0.012), S, 0, y, 0.184);
    pk(0.11, 0.28, 0.15, -0.135, 0.4, 0.02, A);
    b(new THREE.TorusGeometry(0.17, 0.016, 8, 24, 3.3), A, 0.145, 0.58, 0, 0, 0, -1.65);
    b(box(0.05, 0.007, 0.01), S, 0, 0.62, 0.18);
    for (const e of [-1, 1]) b(cyl(0.008, 0.008, 0.8, 8), flat_(0x2a2d30, 0.4), e * 0.13, 0.42, -0.16, 0.3, 0, e * 0.1);
    for (const [x, z, h, s, r] of [
      [-0.095, -0.02, 0.9, 1.1, 0.2],
      [0.088, -0.03, 0.87, 1.0, -0.2],
      [-0.004, -0.075, 0.95, 1.05, 0.01],
    ]) {
      const c = cover(cv, s);
      c.position.set(x, h, z);
      c.rotation.set(-0.05, x * 3, -r);
      t.add(c);
    }
    const rm = M({ color: 0xd5d9db, roughness: 0.2 });
    [
      [-0.075, 0.075, -0.35],
      [-0.025, 0.09, -0.1],
      [0.03, 0.088, 0.15],
      [0.08, 0.065, 0.4],
    ].forEach(([x, z, r], i) => {
      const k = i == 3 ? 'wedge' : 'iron',
        [l, hd] = (f && f[k]) || ['starter', 'std'];
      b(cyl(0.007, 0.007, 0.2, 8), rm, x, 0.94 + i * 0.012, z);
      const o = head(k, l, hd);
      o.scale.setScalar(1.05);
      o.position.set(x + 0.05, 1.05 + i * 0.012, z);
      o.rotation.set(3.14, r, 0);
      t.add(o);
    });
    return g;
  }
  // bag and slot pictures: the same model, photographed
  const pics = {};
  // photograph a scene and hand back a picture
  function shoot(rd, s, c, out = 192) {
    const n = out * 2,
      L = new THREE.DirectionalLight(0xffffff, 0.55);
    L.position.set(-0.6, 0.8, -0.9);
    s.add(L);
    const rt = new THREE.WebGLRenderTarget(n, n),
      px = new Uint8Array(n * n * 4),
      oc = new THREE.Color(),
      oa = rd.getClearAlpha();
    rd.getClearColor(oc);
    rd.setClearColor(0, 0);
    rd.setRenderTarget(rt);
    rd.clear();
    rd.render(s, c);
    rd.readRenderTargetPixels(rt, 0, 0, n, n, px);
    rd.setRenderTarget(null);
    rd.setClearColor(oc, oa);
    rt.dispose();
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d'),
      im = ((cv.width = cv.height = n), x.createImageData(n, n));
    for (let j = 0; j < n; j++) im.data.set(px.subarray((n - 1 - j) * n * 4, (n - j) * n * 4), j * n * 4);
    x.putImageData(im, 0, 0);
    const o = document.createElement('canvas');
    o.width = o.height = out;
    const y = o.getContext('2d');
    y.imageSmoothingQuality = 'high';
    y.drawImage(cv, 0, 0, out, out);
    return o.toDataURL('image/png');
  }
  const wrapS = o => {
    const s = new THREE.Scene();
    s.add(o);
    return s;
  };
  function coverPic(rd, i) {
    const id = 'c.' + i;
    if (pics[id]) return pics[id];
    const c = new THREE.PerspectiveCamera(24, 1, 0.05, 5),
      g = cover(i);
    g.rotation.y = 0.35;
    g.scale.x *= 1;
    c.position.set(0, 0.24, -0.86);
    c.lookAt(0, 0.158, 0);
    g.rotation.y += Math.PI;
    return (pics[id] = shoot(rd, wrapS(g), c));
  }
  function bagPic(rd, b, cv, f) {
    const id = 'b.' + b + cv + JSON.stringify(f || 0);
    if (pics[id]) return pics[id];
    const c = new THREE.PerspectiveCamera(24, 1, 0.05, 9),
      g = bag(b, cv, f);
    g.rotation.y = Math.PI + 0.5;
    c.position.set(0, 1.05, -3.5);
    c.lookAt(0, 0.66, 0);
    return (pics[id] = shoot(rd, wrapS(g), c, 256));
  }
  // head, a short length of shaft, and the grip, so one picture shows every part
  function fullPic(rd, k, l, F) {
    const id = 'f.' + [k, l, F.g, F.s, F.h];
    if (pics[id]) return pics[id];
    const g = new THREE.Group(),
      R = rod(k, l, F.g, F.s, F.h),
      up = new V(-0.62, 0.78, 0.03).normalize(),
      q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), up);
    g.add(head(k, l, F.h));
    const cy = (r1, r2, at, len, m) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 20), m);
      o.position.copy(HOSEL).addScaledVector(up, at + len / 2);
      o.quaternion.copy(q);
      g.add(o);
    };
    cy(0.0078, 0.0092, 0.018, 0.026, R.ferrule);
    cy(0.0094, 0.0094, 0.044, 0.004, R.band);
    cy(0.0074, 0.007, 0.048, 0.14, R.shaft);
    cy(0.0125, 0.01, 0.186, 0.13, R.grip);
    cy(0.013, 0.013, 0.316, 0.006, R.band);
    const w = k == 'driver' || k == 'wood',
      c = new THREE.PerspectiveCamera(26, 1, 0.05, 5);
    if (k == 'iron' || k == 'wedge') g.rotation.x = -0.5;
    c.position.set(-0.05, w ? 0.44 : k == 'putter' ? 0.4 : 0.14, w ? -0.8 : 0.78);
    c.lookAt(-0.108, 0.112, 0.02);
    return (pics[id] = shoot(rd, wrapS(g), c, 256));
  }
  function pic(rd, k, l, hd = 'std') {
    const id = k + l + '.' + hd;
    if (pics[id]) return pics[id];
    const s = new THREE.Scene(),
      h = head(k, l, hd),
      R = rod(k, l, 'std', 'std', hd),
      g = new THREE.Group();
    g.add(h);
    s.add(g);
    const up = new V(-0.48, 0.877, 0.02).normalize(),
      a = HOSEL.clone(),
      q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), up);
    const cy = (r1, r2, at, len, m) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 20), m);
      o.position.copy(a).addScaledVector(up, at + len / 2);
      o.quaternion.copy(q);
      g.add(o);
    };
    cy(0.0078, 0.0092, 0.02, 0.03, R.ferrule);
    cy(0.0094, 0.0094, 0.05, 0.004, R.band);
    cy(0.0066, 0.007, 0.054, 0.3, R.shaft);
    const c = new THREE.PerspectiveCamera(22, 1, 0.05, 5),
      w = k == 'driver' || k == 'wood',
      pt = k == 'putter';
    // tipped forward so the back catches the light
    if (!w && !pt) g.rotation.x = k == 'iron' ? -0.86 : -1.18;
    // woods from high above the face, where the outline shows, irons from behind so the back shows, putter from behind the ball
    const e = w ? [0.2, 0.46, -0.16] : pt ? [0.17, 0.3, 0.42] : [0.06, 0.19, 0.42],
      t = w ? [-0.002, 0.004, 0.046] : pt ? [0, 0.002, 0.034] : [-0.004, 0.012, 0.004],
      z = k == 'wood' ? 0.86 : w ? 1 : pt ? 0.92 : 0.8;
    c.position.set(e[0] * z, e[1] * z, e[2] * z);
    c.lookAt(t[0], t[1], t[2]);
    return (pics[id] = shoot(rd, s, c));
  }
  // what each shape is called in the bag
  const SHAPE = {
    blade: 'Classic blade',
    slim: 'Slim blade',
    wide: 'Wide blade',
    flange: 'Flange blade',
    moon: 'Half-moon mallet',
    fang: 'Fang mallet',
    wing: 'Winged mallet',
    ring: 'Ring mallet',
    crescent: 'Crescent mallet',
    bat: 'Bat-wing mallet',
    log: 'Log mallet',
    halo: 'Halo mallet',
    gem: 'Hex mallet',
  };
  const BACKS = {
    cavity: 'Cavity back',
    wide: 'Wide cavity back',
    hollow: 'Hollow body',
    split: 'Split cavity back',
    pocket: 'Pocket cavity back',
    half: 'Half cavity back',
    muscle: 'Muscle-back blade',
    blade: 'Pure blade',
    forged: 'Forged blade',
    crescent: 'Crescent back',
    bat: "Jack-o'-lantern back",
    log: 'Log-wall back',
    ribbon: 'Ribbon blade',
    gem: 'Cut-gem blade',
  };
  const HEADS = {
    classic: 'Classic round head',
    compact: 'Compact head',
    over: 'Oversize head',
    low: 'Low-profile head',
    deep: 'Deep-face head',
    pear: 'Pear-shaped head',
    tear: 'Teardrop head',
    split: 'Split-tail head',
    egg: 'Acorn head',
    moon: 'Full-moon head',
    bat: 'Bat-wing head',
    old: 'Old wooden head',
    swept: 'Swept-back head',
    dart: 'Dart head',
  };
  return {
    shape: (k, l) =>
      k == 'putter'
        ? SHAPE[PUTTERS[l] || 'blade']
        : k == 'iron' || k == 'wedge'
          ? BACKS[IRONS[l] || 'cavity']
          : HEADS[WOODS[l] || 'classic'],
    shoot,
    stage: wrapS,
    metal: M,
    studio,
    head,
    rod,
    pic,
    coverPic,
    bagPic,
    fullPic,
    bag,
    cover,
    HOSEL,
    mat,
  };
})();
