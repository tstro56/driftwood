// Driftwood: trophies. Nine shapes, one for each event, and a tall one for the season, in copper, silver or gold.
'use strict';
const TROPHY = (() => {
  const METAL = [0xc8703a, 0xdfe6ea, 0xf0b42c],
    pics = {},
    at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => (o.position.set(x, y, z), o.rotation.set(rx, ry, rz), o),
    lathe = P =>
      new THREE.LatheGeometry(
        P.map(q => new THREE.Vector2(q[0], q[1])),
        48,
      ),
    cyl = (a, b, h, n = 40) => new THREE.CylinderGeometry(a, b, h, n),
    // a cup: stem, knot and bowl
    cup = (w, h) =>
      lathe([
        [0, 0],
        [0.2, 0],
        [0.19, 0.03],
        [0.06, 0.07],
        [0.045, 0.16],
        [0.08, 0.2],
        [0.05, 0.24],
        [w * 0.55, 0.32],
        [w * 0.92, 0.32 + h * 0.4],
        [w, 0.32 + h],
        [w * 0.95, 0.32 + h],
        [w * 0.8, 0.32 + h * 0.4],
        [0.02, 0.36],
      ]),
    ear = (g, m, x, y, r) => {
      for (const s of [-1, 1])
        g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 12, 40, 3.9), m), s * x, y, 0, 0, s > 0 ? 0 : Math.PI, -1.95));
    };
  const SHAPES = [
    // Riverside: a wide two-handled cup
    (g, m) => (g.add(new THREE.Mesh(cup(0.36, 0.42), m)), ear(g, m, 0.37, 0.58, 0.13)),
    // Rainmaker: a raindrop
    (g, m) =>
      g.add(
        new THREE.Mesh(
          lathe([
            [0, 0],
            [0.16, 0],
            [0.05, 0.06],
            [0.04, 0.12],
            [0.18, 0.2],
            [0.27, 0.36],
            [0.22, 0.54],
            [0.1, 0.76],
            [0, 0.98],
          ]),
          m,
        ),
      ),
    // Canyon: stepped mesa
    (g, m) =>
      [
        [0.36, 0.16],
        [0.28, 0.2],
        [0.24, 0.16],
        [0.15, 0.24],
      ].reduce((y, [r, h]) => (g.add(at(new THREE.Mesh(cyl(r * 0.93, r, h, 9), m), 0, y + h / 2, 0, 0, y * 3)), y + h), 0),
    // Gale: a flag bent by the wind
    (g, m, b) => {
      g.add(at(new THREE.Mesh(cyl(0.02, 0.026, 0.98, 16), m), -0.16, 0.49, 0));
      const f = new THREE.PlaneGeometry(0.52, 0.34, 24, 6),
        p = f.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.06 * Math.sin((p.getX(i) + 0.26) * 11) * (p.getX(i) + 0.3) * 2);
      f.computeVertexNormals();
      const o = new THREE.Mesh(f, m.clone());
      o.material.side = THREE.DoubleSide;
      g.add(at(o, 0.11, 0.78, 0));
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), b), -0.16, 1, 0));
    },
    // Three-Club: three crossed clubs
    (g, m, b) => {
      for (const a of [-0.42, 0, 0.42]) {
        const c = new THREE.Group();
        c.add(at(new THREE.Mesh(cyl(0.016, 0.016, 0.86, 12), m), 0, 0.43, 0));
        c.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), b), 0.05, 0.9, 0));
        c.children[1].scale.set(1.25, 0.72, 0.8);
        g.add(at(c, a * -0.62, 0.02, a ? 0.03 * Math.sign(a) : 0, 0, 0, a * -1));
      }
    },
    // Slick Greens: a dished plate on a stand
    (g, m) => {
      g.add(
        at(
          new THREE.Mesh(
            lathe([
              [0, 0],
              [0.24, 0.01],
              [0.36, 0.05],
              [0.42, 0.06],
              [0.42, 0.075],
              [0.35, 0.07],
              [0.22, 0.03],
              [0, 0.022],
            ]),
            m,
          ),
          0,
          0.53,
          0.02,
          1.32,
        ),
      );
      g.add(at(new THREE.Mesh(cyl(0.05, 0.16, 0.14), m), 0, 0.06, 0));
    },
    // Sundown: a half sun on the horizon
    (g, m, b) => {
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.25, 36, 20, 0, 6.283, 0, 1.571), m), 0, 0.3, 0));
      g.add(at(new THREE.Mesh(cyl(0.44, 0.44, 0.035), b), 0, 0.29, 0));
      g.add(at(new THREE.Mesh(cyl(0.07, 0.17, 0.28), m), 0, 0.14, 0));
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * 2.7 + 0.22;
        g.add(
          at(
            new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 12), m),
            Math.cos(a) * 0.42,
            0.33 + Math.sin(a) * 0.42,
            0,
            0,
            0,
            a - 1.571,
          ),
        );
      }
    },
    // Rim Rock: a stone arch
    (g, m) => {
      g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.095, 18, 48, Math.PI), m), 0, 0.42, 0));
      for (const s of [-1, 1]) g.add(at(new THREE.Mesh(cyl(0.095, 0.15, 0.43, 14), m), s * 0.3, 0.21, 0));
    },
    // the Final: a tall lidded cup
    (g, m, b) => {
      g.add(new THREE.Mesh(cup(0.29, 0.4), m));
      ear(g, m, 0.3, 0.55, 0.12);
      g.add(
        at(
          new THREE.Mesh(
            lathe([
              [0.3, 0],
              [0.3, 0.03],
              [0.2, 0.1],
              [0.05, 0.15],
              [0.03, 0.2],
              [0, 0.2],
            ]),
            b,
          ),
          0,
          0.72,
          0,
        ),
      );
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), m), 0, 0.96, 0));
    },
    // the season: a fir on a column, with a ball at its foot
    (g, m, b) => {
      g.add(at(new THREE.Mesh(cyl(0.13, 0.18, 0.2), b), 0, 0.1, 0));
      g.add(at(new THREE.Mesh(cyl(0.03, 0.04, 0.2, 14), m), 0, 0.28, 0));
      for (const [r, h, y] of [
        [0.3, 0.34, 0.46],
        [0.24, 0.32, 0.64],
        [0.17, 0.3, 0.82],
        [0.1, 0.22, 0.97],
      ])
        g.add(at(new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), m), 0, y, 0, 0, y * 5));
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), m), 0.23, 0.075, 0.14));
    },
  ];
  // photographed on a dark wood base with a metal band
  function pic(rd, i, t) {
    const id = i + '.' + t;
    if (pics[id]) return pics[id];
    const m = CLUBS.metal({
        color: METAL[t],
        roughness: 0.24,
        envMapIntensity: 1.7,
        emissive: METAL[t],
        emissiveIntensity: 0.16,
        side: THREE.DoubleSide,
      }),
      b = CLUBS.metal({ color: new THREE.Color(METAL[t]).multiplyScalar(0.72), roughness: 0.38, envMapIntensity: 1.3 }),
      wood = CLUBS.metal({ color: 0x3a241a, roughness: 0.42, metalness: 0.1 }),
      g = new THREE.Group(),
      top = new THREE.Group();
    SHAPES[i](top, m, b);
    g.add(at(new THREE.Mesh(cyl(0.3, 0.34, 0.16), wood), 0, 0.08, 0), at(new THREE.Mesh(cyl(0.322, 0.327, 0.05), m), 0, 0.08, 0));
    top.position.y = 0.16;
    g.add(top);
    g.rotation.y = 0.35;
    const c = new THREE.PerspectiveCamera(24, 1, 0.05, 9);
    c.position.set(0, 1.0, 3.15);
    c.lookAt(0, 0.6, 0);
    return (pics[id] = CLUBS.shoot(rd, CLUBS.stage(g), c, 256));
  }
  return { pic };
})();
