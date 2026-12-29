// Driftwood: Renderer, ball, shot trace, bag and the club in your hands.
'use strict';

// ===== renderer =====
const canvas = $('gl'),
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' }),
  camera = new THREE.PerspectiveCamera(52, 1, 0.12, 3200);
let VW,
  VH,
  pixelRatio = Math.min(devicePixelRatio || 1, 2.25);
const maxRatio = pixelRatio;
function fitScreen() {
  VW = innerWidth;
  VH = window.dwApp ? window.dwApp.height() : innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(VW, VH, false);
  W.U.uPx.value = pixelRatio / maxRatio;
  camera.aspect = VW / VH;
  camera.updateProjectionMatrix();
}
addEventListener('resize', fitScreen);
fitScreen();
// ball, shadow, tee peg
// each ball is a small painted wrapper: [name, base, drawing on a 256 by 128 sheet]
const stars = (x, n, c, r) => {
  x.fillStyle = c;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      X = (i * 67 + 20) % 256,
      Y = 20 + ((i * 41) % 92);
    x.beginPath();
    for (let j = 0; j < 10; j++) {
      const q = j * 0.628 + a,
        k = j % 2 ? r * 0.42 : r;
      x.lineTo(X + Math.cos(q) * k, Y + Math.sin(q) * k);
    }
    x.fill();
  }
};
// painters shared by the ball skins. A skin is 256 by 128 and meets itself at the sides
const BP = {
  grad(x, c) {
    const g = x.createLinearGradient(0, 0, 0, 128);
    c.forEach((q, i) => g.addColorStop(0.08 + (0.84 * i) / (c.length - 1), q));
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
  },
  bands(x, c) {
    c.forEach((q, i) => {
      x.fillStyle = q;
      x.fillRect(0, (128 * i) / c.length, 256, 128 / c.length + 1);
    });
  },
  swirl(x, c, w = 9) {
    x.lineWidth = w;
    for (let i = -2; i < 12; i++) {
      x.strokeStyle = c[Math.abs(i) % c.length];
      x.beginPath();
      x.moveTo(i * 32, 0);
      x.bezierCurveTo(i * 32 + 60, 40, i * 32 - 30, 88, i * 32 + 32, 128);
      x.stroke();
    }
  },
  plaid(x, c) {
    for (const [i, w, a] of [
      [2, 26, 0.75],
      [0, 14, 0.85],
      [1, 4, 1],
    ]) {
      x.globalAlpha = a;
      x.fillStyle = c[i];
      for (let k = 0; k < 4; k++) x.fillRect(k * 64 + 18 + i * 8, 0, w, 128);
      for (let k = 0; k < 2; k++) x.fillRect(0, k * 64 + 18 + i * 8, 256, w);
    }
    x.globalAlpha = 1;
  },
  waves(x, c) {
    for (let i = 0; i < 7; i++) {
      x.strokeStyle = c[i % c.length];
      x.lineWidth = 11;
      x.beginPath();
      for (let a = -8; a <= 264; a += 4) x.lineTo(a, 10 + i * 18 + 7 * Math.sin(a * 0.0982 + i));
      x.stroke();
    }
  },
  blobs(x, c, n, r) {
    for (let i = 0; i < n; i++)
      for (const o of [-256, 0, 256]) {
        x.fillStyle = c[i % c.length];
        x.beginPath();
        x.ellipse(((i * 97) % 256) + o, 14 + ((i * 53) % 100), r * (0.6 + (i % 4) * 0.25), r * (0.4 + (i % 3) * 0.25), i, 0, 7);
        x.fill();
      }
  },
  rings(x, c) {
    for (const X of [64, 192])
      [33, 28, 24].forEach((r, i) => {
        x.fillStyle = c[i];
        x.beginPath();
        x.arc(X + (i == 2 ? 3 : 0), 64, r, 0, 7);
        x.fill();
      });
  },
  hex(x, c) {
    x.strokeStyle = c;
    x.lineWidth = 3.5;
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 9; i++) {
        x.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k * Math.PI) / 3 + Math.PI / 6;
          x.lineTo(i * 32 + (j % 2) * 16 + Math.cos(a) * 18, j * 24 + Math.sin(a) * 16);
        }
        x.stroke();
      }
  },
  clover(x, c) {
    x.fillStyle = c;
    for (const [X, Y] of [
      [64, 64],
      [192, 64],
      [128, 30],
      [0, 30],
      [256, 30],
      [128, 100],
      [0, 100],
      [256, 100],
    ]) {
      for (let k = 0; k < 4; k++) {
        const a = k * 1.571 + 0.78;
        x.beginPath();
        x.arc(X + Math.cos(a) * 8, Y + Math.sin(a) * 8, 8, 0, 7);
        x.fill();
      }
      x.fillRect(X - 1.5, Y + 6, 3, 16);
    }
  },
  ribs(x, c) {
    for (let i = 0; i < 16; i++) {
      x.fillStyle = c[i % 2];
      x.globalAlpha = 0.6;
      x.fillRect(i * 16 + (i % 2 ? 3 : 0), 0, i % 2 ? 8 : 5, 128);
    }
    x.globalAlpha = 1;
  },
  face(x, c) {
    x.fillStyle = c;
    for (const X of [64, 192]) {
      for (const e of [-1, 1]) {
        x.beginPath();
        x.moveTo(X + e * 6, 58);
        x.lineTo(X + e * 24, 58);
        x.lineTo(X + e * 16, 40);
        x.fill();
      }
      x.beginPath();
      x.moveTo(X - 28, 70);
      for (let i = 0; i <= 8; i++) x.lineTo(X - 28 + i * 7, i % 2 ? 80 : 72 + 3 * Math.sin((i / 8) * 3.14));
      for (let i = 8; i >= 0; i--) x.lineTo(X - 28 + i * 7, 74 + 18 * Math.sin((i / 8) * 3.14) - (i % 2 ? 6 : 0));
      x.fill();
    }
  },
  barn(x) {
    x.strokeStyle = '#7d231b';
    x.lineWidth = 2;
    for (let i = 0; i < 32; i++) {
      x.beginPath();
      x.moveTo(i * 8, 0);
      x.lineTo(i * 8, 128);
      x.stroke();
    }
    x.strokeStyle = '#f3ead6';
    x.lineWidth = 6;
    for (const X of [40, 168]) {
      x.strokeRect(X, 40, 48, 48);
      x.beginPath();
      x.moveTo(X, 40);
      x.lineTo(X + 48, 88);
      x.moveTo(X + 48, 40);
      x.lineTo(X, 88);
      x.stroke();
    }
  },
  bats(x, c) {
    x.fillStyle = c;
    for (const [X, Y, s] of [
      [64, 60, 1.5],
      [192, 60, 1.5],
      [20, 34, 0.9],
      [128, 38, 1],
      [128, 88, 0.8],
      [236, 88, 0.8],
    ]) {
      x.beginPath();
      x.moveTo(X, Y + 6 * s);
      for (const e of [1, -1]) {
        x.quadraticCurveTo(X + e * 6 * s, Y - 2 * s, X + e * 10 * s, Y + 5 * s);
        x.quadraticCurveTo(X + e * 14 * s, Y - 1 * s, X + e * 20 * s, Y + 3 * s);
        x.quadraticCurveTo(X + e * 15 * s, Y - 9 * s, X + e * 4 * s, Y - 5 * s);
        x.lineTo(X + e * 2 * s, Y - 9 * s);
        x.lineTo(X, Y - 5 * s);
      }
      x.fill();
    }
  },
  cracks(x, c) {
    x.strokeStyle = c;
    for (let i = 0; i < 11; i++) {
      let X = (i * 71) % 256,
        Y = (i * 43) % 128;
      x.lineWidth = i % 3 ? 1.6 : 3.2;
      x.beginPath();
      x.moveTo(X, Y);
      for (let k = 0; k < 6; k++) x.lineTo((X += Math.cos(i * 2.1 + k * 0.8) * 20), (Y += Math.sin(i * 1.3 + k * 1.1) * 15));
      x.stroke();
    }
  },
  flakes(x, c) {
    x.strokeStyle = c;
    x.lineCap = 'round';
    for (const [X, Y, r] of [
      [64, 64, 27],
      [192, 64, 27],
      [128, 26, 13],
      [0, 26, 13],
      [256, 26, 13],
      [128, 102, 13],
      [0, 102, 13],
      [256, 102, 13],
    ]) {
      x.lineWidth = r / 7;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3,
          C = Math.cos(a),
          S = Math.sin(a);
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(X + C * r, Y + S * r);
        for (const e of [-0.6, 0.6]) {
          x.moveTo(X + C * r * 0.58, Y + S * r * 0.58);
          x.lineTo(X + C * r * 0.58 + Math.cos(a + e) * r * 0.36, Y + S * r * 0.58 + Math.sin(a + e) * r * 0.36);
        }
        x.stroke();
      }
    }
  },
  sweater(x, c) {
    x.fillStyle = c;
    for (const Y of [14, 106]) for (let i = 0; i < 32; i++) x.fillRect(i * 8, Y + (i % 2) * 5, 5, 5);
    for (const Y of [30, 92]) x.fillRect(0, Y, 256, 5);
    for (let i = 0; i < 8; i++) {
      const X = i * 32 + 16;
      for (let k = 0; k < 5; k++) x.fillRect(X - 2 - k * 2.6, 46 + k * 7, 4 + k * 5.2, 5);
      x.fillRect(X - 2, 80, 4, 6);
    }
  },
  brick(x, c) {
    x.strokeStyle = c;
    x.lineWidth = 3;
    for (let j = 0; j < 9; j++) {
      x.beginPath();
      x.moveTo(0, j * 16);
      x.lineTo(256, j * 16);
      for (let i = 0; i < 9; i++) {
        x.moveTo(i * 32 + (j % 2) * 16, j * 16);
        x.lineTo(i * 32 + (j % 2) * 16, j * 16 + 16);
      }
      x.stroke();
    }
  },
};
const BALLS = {
  white: ['White', '#ffffff'],
  maize: ['Maize', '#f7c12e'],
  poppy: ['Poppy', '#ee4b2b'],
  moss: ['Moss', '#86bd3f'],
  stripe: [
    'Ranger',
    '#ffffff',
    x => {
      x.fillStyle = '#1f5fb0';
      x.fillRect(0, 46, 256, 36);
    },
  ],
  twotone: [
    'Split',
    '#ffffff',
    x => {
      x.fillStyle = '#e8432e';
      x.fillRect(0, 0, 128, 128);
    },
  ],
  sand: [
    'Beach',
    '#f3d9a0',
    x => {
      x.fillStyle = '#d9a55c';
      for (let i = 0; i < 150; i++) x.fillRect((i * 83) % 256, (i * 47) % 128, 3, 3);
    },
  ],
  checker: [
    'Rally',
    '#ffffff',
    x => {
      x.fillStyle = '#15191b';
      for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16);
    },
  ],
  granite: [
    'Granite',
    '#8f9399',
    x => {
      for (let i = 0; i < 420; i++) {
        x.fillStyle = ['#5e6268', '#b9bdc2', '#3c4046'][i % 3];
        x.fillRect((i * 97) % 256, (i * 53) % 128, 4, 3);
      }
    },
  ],
  dusk: [
    'Dusk',
    '#ff9a6b',
    x => {
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.1, '#3a2c78');
      g.addColorStop(0.5, '#c8507e');
      g.addColorStop(0.9, '#ffb45c');
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 128);
    },
  ],
  marble: [
    'Marble',
    '#f4efe4',
    x => {
      x.lineWidth = 5;
      for (let i = 0; i < 9; i++) {
        x.strokeStyle = ['#2b7672', '#9fd0c4', '#d9a441'][i % 3];
        x.beginPath();
        x.moveTo(i * 34 - 20, 0);
        x.bezierCurveTo(i * 34 + 50, 40, i * 34 - 50, 84, i * 34 + 24, 128);
        x.stroke();
      }
    },
  ],
  gold: [
    'Gold',
    '#e9b21f',
    x => {
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#fff3b0');
      g.addColorStop(0.45, '#efb925');
      g.addColorStop(1, '#a86c08');
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 128);
    },
  ],
  ace: ['Ace', '#15191b', x => stars(x, 16, '#ffd451', 15)],
  terra: [
    'Sandstone',
    '#d98a52',
    x => {
      ['#b5552f', '#efc08a', '#c46a3a', '#f0d3a4', '#9d4428'].forEach((c, i) => {
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(0, 14 + i * 24);
        for (let a = 0; a <= 256; a += 8) x.lineTo(a, 14 + i * 24 + 5 * Math.sin(a * 0.049 + i));
        for (let a = 256; a >= 0; a -= 8) x.lineTo(a, 24 + i * 24 + 5 * Math.sin(a * 0.049 + i * 1.7));
        x.fill();
      });
    },
  ],
  turq: [
    'Turquoise',
    '#2fa79b',
    x => {
      x.strokeStyle = '#5a3a22';
      x.lineWidth = 2.5;
      for (let i = 0; i < 14; i++) {
        x.beginPath();
        let X = (i * 61) % 256,
          Y = (i * 37) % 128;
        x.moveTo(X, Y);
        for (let k = 0; k < 4; k++) {
          X += Math.sin(i * 3 + k * 2) * 26;
          Y += Math.cos(i * 5 + k) * 20;
          x.lineTo(X, Y);
        }
        x.stroke();
      }
    },
  ],
  night: [
    'Desert night',
    '#12203f',
    x => {
      for (let i = 0; i < 90; i++) {
        x.fillStyle = ['#fff8e2', '#9fd0c4', '#ffd76a'][i % 3];
        const r = i % 11 ? 1 : 2.4;
        x.beginPath();
        x.arc((i * 97) % 256, (i * 59) % 128, r, 0, 7);
        x.fill();
      }
    },
  ],
  copper: [
    'Copper',
    '#c4713f',
    x => {
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#ffd0a0');
      g.addColorStop(0.45, '#c8703a');
      g.addColorStop(1, '#6a3218');
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 128);
    },
  ],
  silver: [
    'Silver',
    '#dfe6ea',
    x => {
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#c3ced4');
      g.addColorStop(1, '#6d7b83');
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 128);
    },
  ],
  champ: [
    'Champion',
    '#f0b42c',
    x => {
      x.fillStyle = '#15191b';
      x.fillRect(0, 0, 256, 44);
      x.fillRect(0, 84, 256, 44);
      stars(x, 5, '#15191b', 11);
    },
  ],
  glyph: [
    'Rock art',
    '#8c3f26',
    x => {
      x.strokeStyle = '#f3d9a0';
      x.lineWidth = 5;
      x.lineCap = 'round';
      for (const X of [64, 192]) {
        x.beginPath();
        for (let a = 0; a < 17; a += 0.2) x.lineTo(X + Math.cos(a) * a * 1.8, 64 + Math.sin(a) * a * 1.8);
        x.stroke();
      }
      for (const X of [128, 0, 256]) {
        x.beginPath();
        x.moveTo(X, 34);
        x.lineTo(X, 80);
        x.moveTo(X - 18, 50);
        x.lineTo(X + 18, 50);
        x.moveTo(X, 80);
        x.lineTo(X - 13, 100);
        x.moveTo(X, 80);
        x.lineTo(X + 13, 100);
        x.stroke();
      }
    },
  ],
  // ----- from levels, the week, the farm and the later seasons
  mint: ['Mint swirl', '#e9fbf1', x => BP.swirl(x, ['#3fb58b', '#a6e6cd'])],
  tartan: ['Tartan', '#1f5a3c', x => BP.plaid(x, ['#d5432a', '#f2bf4a', '#0f2f22'])],
  wave: ['Breaker', '#eaf6fa', x => BP.waves(x, ['#1c5f95', '#3f9fc8', '#a9dcec'])],
  eight: [
    'Eight',
    '#14171a',
    x => {
      for (const X of [64, 192]) {
        x.fillStyle = '#fbf8ee';
        x.beginPath();
        x.arc(X, 64, 25, 0, 7);
        x.fill();
        x.fillStyle = '#14171a';
        x.font = '900 40px sans-serif';
        x.textAlign = 'center';
        x.fillText('8', X, 78);
      }
    },
  ],
  globe: ['Globe', '#2f86b8', x => BP.blobs(x, ['#5f9a4a', '#86b35a', '#e4d29a'], 12, 20)],
  eclipse: ['Eclipse', '#0c0e18', x => BP.rings(x, ['#ffb53c', '#fff1c0', '#0c0e18'])],
  honey: ['Honeycomb', '#f2b632', x => BP.hex(x, '#a5650e')],
  pop: ['Popsicle', '#ff5f6d', x => BP.grad(x, ['#ff4a5e', '#fff6e6', '#3f8fe0'])],
  clover: ['Clover', '#f4f8ea', x => BP.clover(x, '#3f9a48')],
  pumpkin: [
    'Pumpkin',
    '#ee7a1c',
    x => {
      BP.ribs(x, ['#c9580f', '#ff9c3a']);
      BP.face(x, '#241109');
    },
  ],
  candycorn: ['Candy corn', '#f98a1d', x => BP.bands(x, ['#fffaf0', '#fb8b1e', '#f9cf2c'])],
  eyeball: [
    'Eyeball',
    '#fbf6ee',
    x => {
      BP.swirl(x, ['#e9a59a', '#f3cfc6'], 2);
      for (const X of [64, 192])
        for (const [r, c] of [
          [30, '#2f7a5c'],
          [22, '#57b184'],
          [12, '#101314'],
        ]) {
          x.fillStyle = c;
          x.beginPath();
          x.arc(X, 64, r, 0, 7);
          x.fill();
        }
    },
  ],
  barn: ['Red barn', '#a5342a', x => BP.barn(x)],
  cider: ['Cider', '#c9651f', x => BP.grad(x, ['#ffd58a', '#d9771f', '#6e2a10'])],
  moonlit: ['Harvest moon', '#f1d79a', x => BP.blobs(x, ['#d9b56c', '#e4c584', '#c79f57'], 22, 10)],
  hallow: [
    'Hallowed',
    '#2a1440',
    x => {
      BP.grad(x, ['#1b0d2e', '#5b2b8a', '#ff8a1f']);
      BP.bats(x, '#0d0716');
    },
  ],
  ice: ['Black ice', '#7fb8d8', x => BP.cracks(x, '#eaf7fd')],
  flake: ['Snowflake', '#2f5f9c', x => BP.flakes(x, '#f4f9ff')],
  sweater: ['Ski sweater', '#b3261e', x => BP.sweater(x, '#f7f0d8')],
  // the home course: dry hills with poppies, and the big lake with its cypress row
  foothill: [
    'Foothill gold',
    '#e3bd6c',
    x => {
      x.fillStyle = '#c39448';
      for (let i = 0; i < 5; i++) {
        x.beginPath();
        x.ellipse(i * 64, 104 + (i % 2) * 14, 58, 30, 0, 0, 7);
        x.fill();
      }
      for (let i = 0; i < 26; i++) {
        x.fillStyle = i % 4 ? '#e8661f' : '#f7c23c';
        x.beginPath();
        x.arc((i * 71) % 256, 22 + ((i * 37) % 84), 5, 0, 7);
        x.fill();
      }
    },
  ],
  homelake: [
    'Home water',
    '#f4ead0',
    x => {
      x.fillStyle = '#2a7f7a';
      x.fillRect(0, 70, 256, 58);
      x.fillStyle = '#8fd0c4';
      for (let i = 0; i < 9; i++) x.fillRect((i * 61) % 256, 80 + ((i * 17) % 40), 40, 4);
      x.fillStyle = '#1d4a35';
      for (let i = 0; i < 8; i++) {
        x.beginPath();
        x.ellipse(16 + i * 32, 48, 6, 24, 0, 0, 7);
        x.fill();
      }
    },
  ],
  borealis: ['Borealis', '#0f1a46', x => BP.grad(x, ['#0f1a46', '#1f9a6a', '#7a4fc0', '#0f1a46'])],
  brick: ['Brick', '#a94a32', x => BP.brick(x, '#e2c9ac')],
  steel: ['Blued steel', '#3b5268', x => BP.grad(x, ['#a9c0d4', '#3f5b78', '#182634'])],
  crown: [
    'Crown jewel',
    '#5a1030',
    x => {
      BP.grad(x, ['#8c1c48', '#5a1030', '#2c0618']);
      stars(x, 20, '#ffd451', 9);
    },
  ],
};
// each trail: [name, tail colour, head colour, effect, width]
const TRAILS = {
  cream: ['Peach', '#ff8a4d', '#ffedbf', 0, 1],
  lake: ['Lake', '#1f8f93', '#b8fff2', 0, 1],
  glacier: ['Glacier', '#3f7be0', '#f2fbff', 0, 1.15],
  poppy: ['Poppy', '#b3121e', '#ff7a5c', 0, 1.15],
  moss: ['Moss', '#3e8f2f', '#dcff7a', 0, 1.15],
  dusk: ['Dusk', '#5b2bb0', '#ff9ad0', 0, 1.25],
  gold: ['Gold', '#b97406', '#fff0a0', 0, 1.4],
  dash: ['Morse', '#f2bf4a', '#ffffff', 1, 1.3],
  fire: ['Wildfire', '#c21807', '#ffe15a', 2, 1.9],
  rainbow: ['Rainbow', '#ff0000', '#ffffff', 3, 1.6],
  comet: ['Comet', '#2a6bff', '#ffffff', 4, 2.6],
  copper: ['Copper spark', '#7a3216', '#ffc08a', 2, 1.7],
  silver: ['Silver lining', '#6d8a99', '#ffffff', 4, 2.4],
  champ: ['Victory lap', '#c98d1c', '#fff3b0', 1, 2],
  dust: ['Red dust', '#8c3f26', '#ffcf9a', 0, 1.5],
  turq: ['Turquoise', '#127a72', '#b8fff2', 1, 1.4],
  ember: ['Campfire', '#d5432a', '#ffd76a', 2, 1.6],
  moon: ['Moonlight', '#5f7fb8', '#fffbe6', 4, 2.2],
  sky: ['Skyline', '#2f7fd0', '#ffe3b8', 0, 1.4],
  plum: ['Plum', '#5a1a5e', '#ffb0e0', 0, 1.5],
  candy: ['Candy stripe', '#e0304a', '#ffffff', 1, 1.7],
  aurora: ['Northern lights', '#1f9a6a', '#c8b0ff', 4, 2.3],
  plasma: ['Plasma', '#5a18d0', '#7dfcff', 2, 2],
  legend: ['Living legend', '#d07a10', '#ffffff', 4, 3],
  ribbon: ['Ribbon', '#d0246a', '#ffe0ec', 0, 2.1],
  confetti: ['Confetti', '#ff0000', '#ffffff', 3, 2.2],
  leaves: ['Falling leaves', '#a8330f', '#ffc24a', 1, 1.8],
  straw: ['Straw', '#a8761c', '#ffe9a0', 0, 1.6],
  avalanche: ['Avalanche', '#7fa6d8', '#ffffff', 2, 2.3],
  drygrass: ['Dry grass', '#c98f2e', '#ffe9a8', 0, 1.8],
  homelight: ['Last light home', '#d9531e', '#ffd76a', 4, 2.6],
  powder: ['Powder', '#a9c6e6', '#ffffff', 0, 2],
  borealis: ['Borealis', '#14895a', '#b48cff', 4, 2.7],
  ghost: ['Ghost', '#7fa0b0', '#f6fffb', 4, 2.4],
  cider: ['Mulled cider', '#7a2408', '#ffb25a', 2, 1.8],
  moonlit: ['Moonrise', '#c9862c', '#fff6d8', 4, 2.5],
  hallow: ['Witching hour', '#5b1fa0', '#ff9a2c', 2, 2.2],
};
const ballSkins = {},
  ballSkin = k => {
    if (ballSkins[k]) return ballSkins[k];
    const b = BALLS[k] || BALLS.white,
      c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = b[1];
    x.fillRect(0, 0, 256, 128);
    b[2] && b[2](x);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return (ballSkins[k] = { c, t });
  };
const ballPic = k => {
  const c = document.createElement('canvas');
  c.width = c.height = 120;
  const x = c.getContext('2d');
  x.beginPath();
  x.arc(60, 60, 54, 0, 7);
  x.clip();
  x.drawImage(ballSkin(k).c, 64, 0, 128, 128, 4, 4, 112, 112);
  const g = x.createRadialGradient(42, 36, 4, 60, 60, 58);
  g.addColorStop(0, '#ffffffb0');
  g.addColorStop(0.35, '#ffffff00');
  g.addColorStop(1, '#08202280');
  x.fillStyle = g;
  x.fillRect(0, 0, 120, 120);
  return c.toDataURL();
};
const trailCss = k => {
  const t = TRAILS[k];
  return t[3] == 3
    ? 'linear-gradient(90deg,#f33,#fa3,#ff4,#4d6,#49f,#c5f)'
    : t[3] == 1
      ? `repeating-linear-gradient(90deg,${t[2]} 0 12px,transparent 12px 18px)`
      : `linear-gradient(90deg,transparent,${t[1]} 30%,${t[2]})`;
};
const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R, 24, 16),
  W.lit({ color: 0xffffff, shininess: 70, emissive: 0x50555a }),
);
W.scene.add(ballMesh);
function applyLooks() {
  // a look that no longer exists goes back to the plain one
  if (!BALLS[save.ball]) save.ball = 'white';
  if (!TRAILS[save.trail]) save.trail = 'cream';
  const t = ballSkin(BALLS[save.ball] ? save.ball : 'white').t;
  ballMesh.material.map = ballMesh.material.emissiveMap = t;
  ballMesh.material.needsUpdate = true;
  const q = TRAILS[save.trail] || TRAILS.cream,
    u = traceMesh.material.uniforms;
  u.A.value.set(q[1]);
  u.B.value.set(q[2]);
  u.fx.value = q[3];
  traceMesh.userData.w = q[4];
}
const ballShadow = new THREE.Mesh(
  new THREE.CircleGeometry(1, 20),
  new THREE.MeshBasicMaterial({
    color: 0,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }),
);
ballShadow.rotation.x = -Math.PI / 2;
W.scene.add(ballShadow);
const teePeg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.005, 0.075, 8), W.lit({ color: 0xe8d6a8 }));
W.scene.add(teePeg);
// your bag, standing by the tee. It is painted into the scene, so it writes no alpha
const bagGroup = new THREE.Group(),
  bagShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.34, depthWrite: false }),
  );
bagGroup.add(bagShadow);
bagShadow.position.y = 0.02;
bagShadow.scale.set(1.5, 1, 1.1);
W.scene.add(bagGroup);
bagGroup.visible = false;
let bagKey = '';
function placeBag() {
  const f = wornBy(),
    id = [save.bagS, save.cover, JSON.stringify(f)].join();
  if (id != bagKey) {
    bagKey = id;
    if (bagGroup.children[1]) {
      bagGroup.children[1].traverse(o => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      bagGroup.remove(bagGroup.children[1]);
    }
    const g = CLUBS.bag(save.bagS, save.cover, f),
      m = new Map();
    g.traverse(o => {
      if (!o.isMesh) return;
      if (!m.has(o.material)) {
        const c = o.material.clone();
        c.opacity = 0;
        m.set(o.material, c);
      }
      o.material = m.get(o.material);
    });
    bagGroup.add(g);
    bagGroup.scale.setScalar(1.28);
  }
  const sx = Math.sin(aim),
    sz = -Math.cos(aim),
    x = ball.p.x + sx * 3.5 + sz * 1.95,
    z = ball.p.z + sz * 3.5 - sx * 1.95;
  bagGroup.position.set(x, W.hAt(x, z), z);
  bagGroup.rotation.y = -aim + 0.55;
}
// shot tracer: a ribbon that always faces the camera
const TRACE_MAX = 420,
  traceGeo = new THREE.BufferGeometry(),
  tracePos = new Float32Array(TRACE_MAX * 6),
  traceAge = new Float32Array(TRACE_MAX * 2);
traceGeo.setAttribute('position', new THREE.BufferAttribute(tracePos, 3));
traceGeo.setAttribute('v', new THREE.BufferAttribute(traceAge, 1));
traceGeo.setAttribute(
  'sd',
  new THREE.BufferAttribute(
    new Float32Array(traceAge.length).map((q, i) => (i % 2) * 2 - 1),
    1,
  ),
);
{
  const ix = [];
  for (let i = 0; i < TRACE_MAX - 1; i++) {
    const a = i * 2;
    ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  traceGeo.setIndex(ix);
}
const traceMesh = new THREE.Mesh(
  traceGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { A: { value: new THREE.Color() }, B: { value: new THREE.Color() }, fx: { value: 0 }, T: W.U.uT },
    vertexShader:
      'attribute float v,sd;varying float a,e;void main(){a=v;e=sd;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float a,e;uniform vec3 A,B;uniform float fx,T;void main(){vec3 c=mix(A,B,a);float o=.25+.7*a,s=1.-e*e;if(fx>.5&&fx<1.5)o*=step(.34,fract(a*24.-T*1.5));if(fx>1.5&&fx<2.5){float n=sin(a*70.-T*22.)*sin(a*31.+T*13.);c=mix(c,vec3(1.,.95,.6),smoothstep(.2,.9,n+s*.4));o*=.45+.65*s;}if(fx>2.5&&fx<3.5){c=.58+.42*cos(6.283*(a*1.6-T*.35+vec3(0.,.33,.67)));o=.45+.5*a;}if(fx>3.5){o=pow(s,1.5)*(.15+.85*a);c=mix(c,vec3(1.),pow(s,6.)*a);}gl_FragColor=vec4(c,o);}`,
  }),
);
traceMesh.frustumCulled = false;
W.scene.add(traceMesh);
let tracePath = [];
function drawTrace() {
  const n = Math.min(tracePath.length, TRACE_MAX);
  traceGeo.setDrawRange(0, Math.max(0, (n - 1) * 6));
  if (n < 2) return;
  const d = new V3(),
    c = new V3(),
    o = tracePath.length - n;
  for (let i = 0; i < n; i++) {
    const p = tracePath[i + o],
      a = tracePath[Math.max(0, i + o - 1)],
      b = tracePath[Math.min(tracePath.length - 1, i + o + 1)];
    d.subVectors(b, a);
    c.subVectors(camera.position, p);
    const D = c.length();
    d.cross(c)
      .normalize()
      .multiplyScalar(Math.max(0.012, D * 0.0021) * (traceMesh.userData.w || 1));
    tracePos.set([p.x + d.x, p.y + d.y, p.z + d.z, p.x - d.x, p.y - d.y, p.z - d.z], i * 6);
    traceAge[i * 2] = traceAge[i * 2 + 1] = i / n;
  }
  traceGeo.attributes.position.needsUpdate = traceGeo.attributes.v.needsUpdate = true;
}
// ===== club model. The pivot sits near the hands; the head swings on a tilted plane =====
const rig = new THREE.Group(),
  arm = new THREE.Group();
rig.add(arm);
W.scene.add(rig);
const UP = new V3(0, 1, 0),
  PV = new V3(-0.76, 1.27, 0.0),
  HD = PV.clone().negate(),
  AX = new V3().crossVectors(HD, new V3(0, 0, 1)).normalize();
arm.position.copy(PV);
const heads = {},
  HS = 1.85;
CLUBS.studio(renderer);
function buildClub(k) {
  const l = lineOf(k),
    F = fitOf(k),
    g = CLUBS.head(k, l, F.h),
    R = CLUBS.rod(k, l, F.g, F.s, F.h),
    out = new THREE.Group(),
    tip = new THREE.Group();
  g.scale.setScalar(HS);
  g.position.copy(HD);
  tip.add(g);
  out.add(tip);
  // shaft and grip are baked into arm space so the shaft can curve between still hands and a lagging head
  const A = CLUBS.HOSEL.clone().multiplyScalar(HS).add(HD),
    Z = new V3(0, 0, 0.03),
    d = Z.clone().sub(A),
    LL = d.length(),
    L2 = d.lengthSq(),
    q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  out.userData = { tip, bend: [], K: A.clone().lerp(Z, 0.72) };
  const rod = (r1, r2, a, b, m, n, par) => {
    const geo = new THREE.CylinderGeometry(r1, r2, LL * (b - a), 14, n);
    geo.applyMatrix4(new THREE.Matrix4().compose(A.clone().lerp(Z, (a + b) / 2), q, new V3(1, 1, 1)));
    const o = new THREE.Mesh(geo, m);
    o.frustumCulled = false;
    par.add(o);
    return geo;
  };
  rod(0.0145, 0.0155, 0.022, 0.052, R.ferrule, 1, tip);
  rod(0.015, 0.015, 0.05, 0.057, R.band, 1, tip);
  // steel shafts step down in rings, graphite ones taper smoothly
  const wood = k == 'driver' || k == 'wood',
    sg_ = rod(0.0135, 0.0095, 0.05, 0.74, R.shaft, 36, out);
  if (!wood) {
    const p = sg_.attributes.position,
      v = new V3(),
      c = new V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const t = clamp(v.clone().sub(A).dot(d) / L2, 0, 1);
      c.copy(A).addScaledVector(d, t);
      const w = (0.0096 + (0.0046 * Math.floor(t * 11)) / 8) / Math.max(0.001, v.distanceTo(c));
      v.sub(c).multiplyScalar(w).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    sg_.computeVertexNormals();
  }
  rod(0.0215, 0.0168, 0.72, 1.0, R.grip, 4, out);
  rod(0.0225, 0.0225, 0.995, 1.012, R.band, 1, out);
  rod(0.0178, 0.0172, 0.712, 0.724, R.band, 1, out);
  const P = sg_.attributes.position,
    t = new Float32Array(P.count),
    v = new V3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).sub(A);
    t[i] = Math.pow(1 - clamp(v.dot(d) / L2, 0, 1), 1.7);
  }
  out.userData.bend.push({ P, base: P.array.slice(), t });
  return out;
}
// two links, like a real swing: the grip turns with the hands, the shaft hinges at the wrists (w) and flexes a little (fl)
const bv = new V3();
function hinge(w, fl) {
  const o = arm.children[0];
  if (!o) return;
  const u = o.userData,
    K = u.K;
  u.tip.quaternion.setFromAxisAngle(AX, w + fl);
  u.tip.position.copy(K).applyQuaternion(u.tip.quaternion).negate().add(K);
  const b = u.bend[0];
  for (let i = 0; i < b.t.length; i++) {
    bv.fromArray(b.base, i * 3)
      .sub(K)
      .applyAxisAngle(AX, w + fl * b.t[i])
      .add(K);
    b.P.setXYZ(i, bv.x, bv.y, bv.z);
  }
  b.P.needsUpdate = true;
}
const armAngle = (q, pt) => (pt ? q * 0.62 : q > 0 ? q * 2.15 : q * 1.7),
  clubAngle = (q, pt) => (pt ? q * 0.62 : q > 0 ? q * 2.15 + 1.5 * sm(0.3, 1, q) : q * 2.3 - 1.1 * sm(0.45, 1.1, -q));
let headId = '';
function setHead(k) {
  const F = fitOf(k),
    id = [k, lineOf(k), F.g, F.s, F.h].join();
  if (headId == id) return;
  headId = id;
  if (arm.children[0]) arm.remove(arm.children[0]);
  arm.add((heads[id] = heads[id] || buildClub(k)));
}
