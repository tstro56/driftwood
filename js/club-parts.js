// Driftwood: everything you can dress a club or a bag in. Grips, heads, headcovers and bags are looks only.
// Each part: [name, pattern, colours, extra]. pat() paints the pattern on a small tile that repeats without a seam.
'use strict';
const PARTS = (() => {
  const g = {
    std: ['Cord', 'cord', ['#2b2e30', '#45494c']],
    maize: ['Maize', 'cord', ['#d99a1c', '#f7cf5e']],
    poppy: ['Poppy', 'cord', ['#a92c17', '#ee6a48']],
    lake: ['Lake', 'cord', ['#1d5f60', '#4fa9a2']],
    leather: ['Saddle', 'stitch', ['#8a4f27', '#c98a50', '#f3dcae']],
    candy: ['Candy', 'spiral', ['#fbf5e4', '#d5432a']],
    snake: ['Diamondback', 'dia', ['#6b4a2e', '#d9b26a', '#2c2018']],
    serape: ['Serape', 'serape', ['#d5432a', '#f2bf4a', '#2b7672', '#fbf5e4', '#7c3f78']],
    night: ['Stargazer', 'stars', ['#16204e', '#ffe08c']],
    moss: ['Fern', 'leaf', ['#2f5a3c', '#9dbb5e']],
    gold: ['Gold cord', 'cord', ['#a86c08', '#ffe08a']],
    denim: ['Denim', 'stitch', ['#2f4f7a', '#5f84b4', '#f2bf4a']],
    argyle: ['Argyle', 'dia', ['#7c2f3a', '#e8d9b8', '#3a1a24']],
    pearl: ['Pearl', 'cord', ['#cfc8d4', '#ffffff']],
    woven: ['Woven', 'serape', ['#3a5a8c', '#f7f0d8', '#7fb0a0', '#1c2c4c', '#e8a05c']],
    straw: ['Straw', 'cord', ['#b98a2c', '#f0d488']],
    pumpkin: ['Pumpkin', 'cord', ['#b34a0c', '#ff9a3c']],
    tartan: ['Farm tartan', 'plaid', ['#8c2a1c', '#1a1412', '#e8c060']],
    web: ['Cobweb', 'vein', ['#17141f', '#cfd3dc', '#6a6478']],
    brick: ['Brickwork', 'stitch', ['#8f3f2a', '#c46a4a', '#f0dcc0']],
    frost: ['Frost', 'cord', ['#8fb4cf', '#f2f8fc']],
    mitten: ['Mitten', 'zig', ['#a8281c', '#f7f0d8', '#143231']],
    pine: ['Pine bough', 'leaf', ['#1f3f34', '#6f9a7a']],
    cocoa: ['Cocoa', 'stitch', ['#4a2c1e', '#8a5a3c', '#f3e6d0']],
    wildpoppy: ['Wild poppy', 'camo', ['#c9a24a', '#e8661f', '#8a8a42', '#f6b93c']],
    oakbark: ['Oak bark', 'vein', ['#5a4a3c', '#8a765f', '#3a2e24']],
    cattail: ['Cattail', 'ribs', ['#6b7a3a', '#c9b566']],
    creek: ['Creekstone', 'topo', ['#3f5a58', '#a9c4b4']],
    acorn: ['Acorn', 'dia', ['#8a5a2c', '#d9a860', '#4a2f18']],
  };
  const s = {
    std: ['Factory', 'none', []],
    bone: ['Bone', 'solid', ['#f4efe2']],
    poppy: ['Poppy', 'solid', ['#d5432a']],
    copper: ['Copper', 'metal', ['#c9713c']],
    hickory: ['Hickory', 'wood', ['#a8743f', '#6f4522', '#d9a468']],
    barber: ['Barber', 'spiral', ['#fbf5e4', '#d5432a']],
    turq: ['Turquoise', 'vein', ['#2fa39b', '#7a4a2a', '#8fe0d2']],
    sunset: ['Sunset', 'grad', ['#3a2c78', '#c8507e', '#ffb45c']],
    birch: ['Birch', 'birch', ['#efe9da', '#3a332c']],
    cobra: ['Kingsnake', 'bands', ['#15191b', '#d5432a', '#f2bf4a']],
    gold: ['Gold', 'metal', ['#f0b429']],
    ivy: ['Ivy', 'leaf', ['#23482f', '#7fae5a']],
    candy: ['Blue candy', 'spiral', ['#fbf5e4', '#2f7fd0']],
    obsidian: ['Obsidian', 'vein', ['#121318', '#5a3fa0', '#2f8f9a']],
    neon: ['Neon', 'bands', ['#10141c', '#25e0c0', '#ff4fa0']],
    apple: ['Applewood', 'wood', ['#9a5a34', '#5c2f1a', '#d08a58']],
    candycorn: ['Candy corn', 'bands', ['#fb8b1e', '#fff6e0', '#f9cf2c']],
    midnight: ['Midnight', 'stars', ['#140f2c', '#ffb04a']],
    iron: ['Barn iron', 'metal', ['#5a4a44']],
    steel: ['Blued steel', 'metal', ['#46627e']],
    icicle: ['Icicle', 'vein', ['#bfe0ee', '#ffffff', '#7fb0cc']],
    skipole: ['Ski pole', 'bands', ['#2b2e31', '#f2f4f5', '#d5432a']],
    spruce: ['Spruce', 'wood', ['#8a6a48', '#4a3524', '#c0a078']],
    manzanita: ['Manzanita', 'wood', ['#7a2f22', '#4a1a14', '#b0583c']],
    cypress: ['Cypress', 'leaf', ['#1d3a2c', '#4a7048']],
    drygrass: ['Dry grass', 'bands', ['#d8b86c', '#a8843c', '#f0dca4']],
    redwood: ['Redwood', 'wood', ['#8c4530', '#542418', '#c47a5a']],
  };
  // heads also carry a metal colour, an accent and how shiny they are
  const h = {
    std: ['Factory', 'none', []],
    snow: ['Snow', 'solid', ['#f4f2ea'], { m: 0xe9ecec, a: 0x2b7672 }],
    oxide: ['Black oxide', 'solid', ['#17191b'], { m: 0x2b2e31, a: 0xd9d2be, r: 0.38 }],
    camp: ['Camp stripe', 'serape', ['#143231', '#f2bf4a', '#d5432a', '#f7f0d8', '#2b7672'], { m: 0xc3c8ca, a: 0xf2bf4a }],
    patina: ['Patina', 'vein', ['#3f8f80', '#b0683a', '#8fd0bc'], { m: 0x4f9c8b, a: 0xc9713c, r: 0.42 }],
    topo: ['Contour', 'topo', ['#1f4a46', '#9fd0c4'], { m: 0x9fb9b4, a: 0x9fd0c4 }],
    dawn: ['First light', 'grad', ['#6a3a78', '#e0637c', '#ffc56e'], { m: 0xe0a08c, a: 0xffd88a }],
    canyon: ['Canyon', 'bands', ['#c9562e', '#f0b070', '#7a2f2a'], { m: 0xc8744a, a: 0xffd9a0 }],
    galaxy: ['Night sky', 'stars', ['#141a44', '#ffe9a8'], { m: 0x3c4678, a: 0xffe08c }],
    marble: ['Marble', 'vein', ['#f3efe6', '#8f9399', '#d9b46a'], { m: 0xe6e2d8, a: 0xd9a441 }],
    gold: ['Gold', 'metal', ['#eab021'], { m: 0xf0b52c, a: 0xfff0b0, r: 0.2 }],
    jade: ['Jade', 'vein', ['#2f7a5a', '#a8dcb8', '#16402f'], { m: 0x5fa585, a: 0xd9f0c8, r: 0.3 }],
    flame: ['Hot rod', 'zig', ['#15100e', '#e8432e', '#ffb53c'], { m: 0x3a2c28, a: 0xffb53c }],
    opal: ['Opal', 'grad', ['#8fd0d8', '#e8c0e0', '#fff0c8'], { m: 0xdce8ec, a: 0xe8a0d0, r: 0.18 }],
    tide: ['Tide chart', 'topo', ['#1c4f7a', '#a9dcec'], { m: 0x8fb4c8, a: 0xffe0a0 }],
    harvest: ['Harvest', 'grad', ['#6a2a18', '#d9691f', '#f7c848'], { m: 0xc88a4c, a: 0xffe0a0 }],
    rust: ['Old tractor', 'vein', ['#8c3f22', '#4c5a48', '#d08a50'], { m: 0x8a5a3e, a: 0xf2bf4a, r: 0.45 }],
    ghost: ['Ghost', 'solid', ['#e6eeec'], { m: 0xdfe9e8, a: 0x9fe0c0, r: 0.24 }],
    crown: ['Crown jewel', 'dia', ['#5a1030', '#e0b040', '#2c0618'], { m: 0xe8b84a, a: 0xff4f7a, r: 0.18 }],
    icecap: ['Ice cap', 'vein', ['#dfeef5', '#8fbcd6', '#ffffff'], { m: 0xbfd8e6, a: 0x2f7fd0, r: 0.2 }],
    fireside: ['Fireside', 'grad', ['#2a1410', '#c8431c', '#ffc25a'], { m: 0x5a2c20, a: 0xffc25a }],
    slate: ['Slate', 'topo', ['#2f3a44', '#9fb0bd'], { m: 0x5a6872, a: 0xdfe8ee, r: 0.4 }],
    granite: ['Sierra granite', 'vein', ['#b7b2aa', '#7f7a74', '#e4e0d8'], { m: 0xb9b4ac, a: 0xe8661f, r: 0.4 }],
    twolakes: ['Two lakes', 'topo', ['#1f5f5c', '#9fd6c8'], { m: 0x7fb0a8, a: 0xf2bf4a }],
    sundown: ['Foothill sundown', 'grad', ['#7a4a2c', '#e8964a', '#ffe0a0'], { m: 0xd0a070, a: 0xfff0c8, r: 0.24 }],
  };
  // headcovers: what sits on top, a pom-pom or an animal
  const c = {
    std: ['Wool', 'knit', ['#143231', '#f7f0d8']],
    bee: ['Bumble', 'bands', ['#f2bf4a', '#15191b', '#f2bf4a'], { t: 'pom', p: 0xf2bf4a }],
    argyle: ['Argyle', 'dia', ['#2b7672', '#f7f0d8', '#143231'], { t: 'pom', p: 0xd5432a }],
    ski: ['Lodge knit', 'zig', ['#d5432a', '#f7f0d8', '#143231'], { t: 'pom', p: 0xf7f0d8 }],
    cactus: ['Saguaro', 'ribs', ['#3b7a4a', '#a7cc6a'], { t: 'cactus' }],
    bear: ['Bear', 'fur', ['#5a3a24', '#8a5c38'], { t: 'bear', p: 0x5a3a24, q: 0xc79a6a }],
    fox: ['Fox', 'fur', ['#d0601f', '#f09048'], { t: 'fox', p: 0xd0601f, q: 0xfbf0dc }],
    owl: ['Owl', 'leaf', ['#6f5a48', '#cdb38a'], { t: 'owl', p: 0x7a624c, q: 0xf2bf4a }],
    coyote: ['Coyote', 'fur', ['#8f7a62', '#c8b08c'], { t: 'fox', p: 0x8f7a62, q: 0xf2e4c8 }],
    gold: ['Trophy', 'serape', ['#eab021', '#fff3b0', '#a86c08', '#eab021', '#fff3b0'], { t: 'pom', p: 0xfff3b0 }],
    badger: ['Badger', 'fur', ['#4a4d50', '#8d9294'], { t: 'bear', p: 0x3a3d40, q: 0xf2f0e8 }],
    wolf: ['White wolf', 'fur', ['#dfe3e2', '#ffffff'], { t: 'fox', p: 0xdfe3e2, q: 0x8f9a9e }],
    raven: ['Raven', 'leaf', ['#101316', '#2f3a48'], { t: 'owl', p: 0x15191d, q: 0xf0b42c }],
    panda: ['Panda', 'fur', ['#f4f2ec', '#dcd8cc'], { t: 'bear', p: 0x1a1c1e, q: 0xffffff }],
    redpanda: ['Red panda', 'fur', ['#8c3216', '#c4582a'], { t: 'fox', p: 0x9a3a1a, q: 0xfff4e0 }],
    tiger: ['Tiger', 'bands', ['#e8861f', '#1a1412', '#f0a040'], { t: 'fox', p: 0xe8861f, q: 0xfff4e0 }],
    phoenix: ['Phoenix', 'leaf', ['#b3200e', '#ffb53c'], { t: 'owl', p: 0xc42a10, q: 0xffd451 }],
    jay: ['Blue jay', 'leaf', ['#2a5fa8', '#dcebf6'], { t: 'owl', p: 0x2f6ab8, q: 0xf4f8fa }],
    crow: ['Old crow', 'leaf', ['#17151c', '#4a4256'], { t: 'owl', p: 0x1c1a22, q: 0x8a8494 }],
    patch: ['Patch', 'ribs', ['#d9661a', '#f49a3c'], { t: 'pom', p: 0x5a7a32 }],
    cat: ['Black cat', 'fur', ['#15131a', '#322c3c'], { t: 'fox', p: 0x15131a, q: 0xb8d048 }],
    hedgehog: ['Hedgehog', 'fur', ['#5c4030', '#a8845c'], { t: 'bear', p: 0x6a4a34, q: 0xf0d8b0 }],
    snowy: ['Snowy owl', 'leaf', ['#e6e4dc', '#b8b4aa'], { t: 'owl', p: 0xf2f0e8, q: 0xf2bf4a }],
    wraith: ['Wraith', 'fur', ['#4a2f78', '#8a62c4'], { t: 'fox', p: 0x4a2f78, q: 0xff8a1f }],
    penguin: ['Penguin', 'fur', ['#1a2026', '#39434c'], { t: 'owl', p: 0x15191d, q: 0xf2f0e8 }],
    moose: ['Moose', 'fur', ['#4a3222', '#7a5638'], { t: 'bear', p: 0x4a3222, q: 0xb08a60 }],
    husky: ['Husky', 'fur', ['#6f7a84', '#e8ecee'], { t: 'fox', p: 0x6f7a84, q: 0xf4f6f7 }],
    bobble: ['Bobble hat', 'knit', ['#2f5f8c', '#f7f0d8'], { t: 'pom', p: 0xd5432a }],
    oak: ['Live oak', 'leaf', ['#3f5a34', '#9aac62'], { t: 'pom', p: 0x8a5a2c }],
    quail: ['Quail', 'leaf', ['#5a6a78', '#c9b896'], { t: 'owl', p: 0x5a6a78, q: 0xf4ead0 }],
    deer: ['Mule deer', 'fur', ['#a07a50', '#cdaa7c'], { t: 'fox', p: 0xa07a50, q: 0xf4ead8 }],
    squirrel: ['Ground squirrel', 'fur', ['#8a7a62', '#b8a684'], { t: 'bear', p: 0x8a7a62, q: 0xf0e4c8 }],
    bluebird: ['Bluebird', 'leaf', ['#3f7fc0', '#e89a5c'], { t: 'owl', p: 0x3f7fc0, q: 0xf0a868 }],
    turkey: ['Wild turkey', 'bands', ['#4a2f22', '#a8683c', '#e0c090'], { t: 'owl', p: 0x4a2f22, q: 0xd5432a }],
    bobcat: ['Bobcat', 'fur', ['#b08858', '#6a4a2c'], { t: 'fox', p: 0xb08858, q: 0xfbf0dc }],
  };
  const b = {
    std: ['Canvas', 'solid', ['#2b7672'], { a: 0x143231, s: 0xf2bf4a }],
    maize: ['Lookout', 'solid', ['#eab53c'], { a: 0x143231, s: 0xd5432a }],
    plaid: ['Flannel', 'plaid', ['#b9321c', '#15191b', '#f2bf4a'], { a: 0x15191b, s: 0xf7f0d8 }],
    birch: ['Birch', 'birch', ['#efe9da', '#3a332c'], { a: 0x6f4522, s: 0x2b7672 }],
    camo: ['Undergrowth', 'camo', ['#4a6a3c', '#8a8a4a', '#2c4030', '#b8a868'], { a: 0x2c4030, s: 0xd9a441 }],
    saddle: ['Saddlebag', 'stitch', ['#7a4524', '#b87a44', '#f0d8a8'], { a: 0x4b2a16, s: 0xd9a441 }],
    serape: ['Serape', 'serape', ['#d5432a', '#f2bf4a', '#2b7672', '#fbf5e4', '#7c3f78'], { a: 0x3b2016, s: 0xfbf5e4 }],
    mesa: ['Mesa', 'bands', ['#cf6238', '#f3bd80', '#7a2f3a'], { a: 0x5e2434, s: 0xf6d3a2 }],
    night: ['Starlight', 'stars', ['#141a44', '#ffe9a8'], { a: 0x0b0f2c, s: 0x7c9ad0 }],
    gold: ['Tour gold', 'metal', ['#eab021'], { a: 0x15191b, s: 0xfff3b0 }],
    copper: ['Copper kettle', 'metal', ['#c4713f'], { a: 0x2c1710, s: 0xffb673 }],
    silver: ['Silver birch', 'birch', ['#e9eef0', '#6f7c82'], { a: 0x2b7672, s: 0xdfe6ea }],
    champ: ['Champion', 'stars', ['#15191b', '#f0b42c'], { a: 0xc98d1c, s: 0xffe08c }],
    denim: ['Denim', 'stitch', ['#2f4f7a', '#5f84b4', '#f2bf4a'], { a: 0x1c2f4c, s: 0xf2bf4a }],
    letter: ['Letterman', 'bands', ['#1c3a6a', '#f2bf4a', '#f7f0d8'], { a: 0x122444, s: 0xf7f0d8 }],
    orchid: ['Orchid', 'camo', ['#c45f9a', '#e8a8c8', '#7a2f68', '#f6dce8'], { a: 0x4a1c40, s: 0xf6dce8 }],
    legend: ['Living legend', 'metal', ['#f4f0e4'], { a: 0xd9a441, s: 0xffe08c }],
    postcard: ['Postcard', 'serape', ['#f0dcb0', '#2f86a0', '#f7f0d8', '#d5432a', '#e8a05c'], { a: 0x2c4a58, s: 0xf7f0d8 }],
    hay: ['Hayloft', 'stitch', ['#c9982f', '#e8c468', '#7a4a1c'], { a: 0x6a3f1a, s: 0xa5342a }],
    orchard: ['Orchard', 'leaf', ['#8c1f1a', '#e8a05c'], { a: 0x2f4a28, s: 0xf0d488 }],
    cider: ['Cider barrel', 'wood', ['#a8622c', '#5c2f14', '#d9944c'], { a: 0x3a1c0e, s: 0xf2a33c }],
    moonlit: ['Harvest moon', 'topo', ['#23305c', '#e8c888'], { a: 0x141c3a, s: 0xf6d98a }],
    hallow: ['Hallowed', 'stars', ['#24123c', '#ff8a1f'], { a: 0x120820, s: 0xff8a1f }],
    brick: ['Brickyard', 'plaid', ['#a94a32', '#5c2418', '#f0dcc0'], { a: 0x3a1812, s: 0xf0dcc0 }],
    steel: ['Blued steel', 'metal', ['#46627e'], { a: 0x16222e, s: 0xa9c0d4 }],
    crown: ['Crown jewel', 'dia', ['#5a1030', '#e0b040', '#2c0618'], { a: 0x2c0618, s: 0xffd451 }],
    lodge: ['Lodge blanket', 'serape', ['#7a2418', '#f0e4c8', '#1f3f34', '#d9982f', '#2b3f5c'], { a: 0x2c1a12, s: 0xf0e4c8 }],
    flurry: ['Flurry', 'stars', ['#2f4f74', '#f4f8fb'], { a: 0x1a2f48, s: 0xbfe0ee }],
    sled: ['Toboggan', 'wood', ['#b8864c', '#7a4f24', '#e0b880'], { a: 0x8c2418, s: 0xf7f0d8 }],
    scorecard: ['Scorecard', 'card', ['#f7f0d8', '#2f5a3c', '#d5432a', '#143231'], { a: 0x2f5a3c, s: 0xd5432a }],
    foothills: ['Foothills', 'topo', ['#d8b878', '#8a6a3c'], { a: 0x4a5a30, s: 0xe8661f }],
    lakeside: ['Lakeside', 'serape', ['#1f5f5c', '#d8c08c', '#3f5a34', '#9fd6c8', '#8a5a2c'], { a: 0x143231, s: 0xd8c08c }],
    picnic: ['Picnic', 'plaid', ['#f7f0d8', '#c8402c', '#e8a05c'], { a: 0x2f5a3c, s: 0xf7f0d8 }],
    dusk: ['Last light', 'grad', ['#3a4a6a', '#d9713c', '#ffd98a'], { a: 0x2a2f48, s: 0xffd98a }],
    member: ['Members only', 'stitch', ['#1f3f2c', '#3f6a4a', '#f0c860'], { a: 0x122a1c, s: 0xf0c860 }],
  };
  const ALL = { g, s, h, c, b },
    KIND = { g: 'grip', s: 'shaft', h: 'head', c: 'headcover', b: 'bag' };
  const o = {};
  for (const k in ALL) {
    o[k] = {};
    for (const i in ALL[k]) {
      const q = ALL[k][i];
      o[k][i] = { n: q[0], k: q[1], c: q[2], ...(q[3] || {}) };
    }
  }
  // ---- the patterns
  const cache = {};
  function pat(p) {
    const id = p.k + p.c;
    if (cache[id]) return cache[id];
    const n = 256,
      cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const x = cv.getContext('2d'),
      c = p.c;
    let r = 11;
    const R = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
    const wrap = f => {
      for (const a of [-n, 0, n])
        for (const b_ of [-n, 0, n]) {
          x.save();
          x.translate(a, b_);
          f();
          x.restore();
        }
    };
    x.fillStyle = c[0] || '#888';
    x.fillRect(0, 0, n, n);
    x.lineCap = 'round';
    const line = (P, w, col) => {
      x.strokeStyle = col;
      x.lineWidth = w;
      x.beginPath();
      P.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
      x.stroke();
    };
    const K = {
      cord() {
        for (let i = -n; i < n * 2; i += 32) {
          line(
            [
              [i, 0],
              [i + n, n],
            ],
            7,
            c[1],
          );
          line(
            [
              [i, 0],
              [i - n, n],
            ],
            5,
            '#0003',
          );
        }
      },
      stitch() {
        for (let i = 0; i < 700; i++) {
          x.fillStyle = R() < 0.5 ? '#0000001c' : '#ffffff14';
          x.fillRect(R() * n, R() * n, 6, 3);
        }
        x.fillStyle = c[1];
        x.fillRect(116, 0, 24, n);
        for (let y = 8; y < n; y += 32) {
          line(
            [
              [112, y],
              [144, y + 14],
            ],
            6,
            c[2],
          );
          line(
            [
              [144, y],
              [112, y + 14],
            ],
            6,
            c[2],
          );
        }
      },
      spiral() {
        for (let i = -n; i < n * 2; i += 128)
          line(
            [
              [i - 20, -20],
              [i + n + 20, n + 20],
            ],
            44,
            c[1],
          );
      },
      dia() {
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            const X = i * 128 + 64,
              Y = j * 128 + 64;
            for (const [q, col] of [
              [62, c[2]],
              [48, c[1]],
              [22, c[0]],
            ]) {
              x.fillStyle = col;
              x.beginPath();
              x.moveTo(X, Y - q);
              x.lineTo(X + q, Y);
              x.lineTo(X, Y + q);
              x.lineTo(X - q, Y);
              x.fill();
            }
          }
      },
      serape() {
        let y = 0,
          i = 0;
        const w = [26, 8, 14, 6, 30, 8, 12, 20, 8, 36, 10, 16, 8, 54];
        while (y < n) {
          x.fillStyle = c[i % c.length];
          x.fillRect(0, y, n, w[i % 14]);
          y += w[i % 14];
          i++;
        }
        for (let i = 0; i < 500; i++) {
          x.fillStyle = R() < 0.5 ? '#0000001c' : '#ffffff22';
          x.fillRect(R() * n, R() * n, 20, 2);
        }
      },
      stars() {
        for (let i = 0; i < 34; i++) {
          const X = R() * n,
            Y = R() * n,
            q = 3 + R() * R() * 15;
          wrap(() => {
            x.fillStyle = c[1];
            x.beginPath();
            for (let j = 0; j < 8; j++) {
              const a = j * 0.785,
                k = j % 2 ? q * 0.32 : q;
              x.lineTo(X + Math.cos(a) * k, Y + Math.sin(a) * k);
            }
            x.fill();
          });
        }
      },
      leaf() {
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            const X = i * 32 + (j % 2) * 16,
              Y = j * 32;
            wrap(() => {
              x.fillStyle = (i + j) % 3 ? c[1] : c[0];
              x.globalAlpha = 0.85;
              x.beginPath();
              x.ellipse(X, Y, 9, 17, 0.5, 0, 7);
              x.fill();
              x.globalAlpha = 1;
            });
          }
      },
      solid() {
        for (let i = 0; i < 500; i++) {
          x.fillStyle = R() < 0.5 ? '#00000010' : '#ffffff18';
          x.fillRect(R() * n, R() * n, 26, 2);
        }
      },
      metal() {
        for (let i = 0; i < n; i += 2) {
          x.fillStyle = R() < 0.5 ? '#00000014' : '#ffffff24';
          x.fillRect(0, i, n, 1.5);
        }
      },
      wood() {
        for (let i = 0; i < 60; i++) {
          const X = R() * n,
            w = 1 + R() * 4,
            q = R() * 14;
          wrap(() => {
            x.strokeStyle = R() < 0.5 ? c[1] : c[2];
            x.globalAlpha = 0.5;
            x.lineWidth = w;
            x.beginPath();
            x.moveTo(X, 0);
            x.bezierCurveTo(X + q, 85, X - q, 170, X, n);
            x.stroke();
            x.globalAlpha = 1;
          });
        }
      },
      vein() {
        for (let i = 0; i < 13; i++) {
          let X = R() * n,
            Y = R() * n;
          const P = [[X, Y]];
          for (let j = 0; j < 7; j++) {
            X += (R() - 0.35) * 60;
            Y += (R() - 0.5) * 60;
            P.push([X, Y]);
          }
          const w = 2 + R() * 6,
            cl = R() < 0.6 ? c[1] : c[2];
          wrap(() => line(P, w, cl));
        }
      },
      grad() {
        const q = x.createLinearGradient(0, 0, 0, n);
        c.forEach((v, i) => q.addColorStop((i / (c.length - 1)) * 0.86 + 0.07, v));
        x.fillStyle = q;
        x.fillRect(0, 0, n, n);
      },
      birch() {
        for (let i = 0; i < 46; i++) {
          const X = R() * n,
            Y = R() * n,
            w = 14 + R() * 54,
            q = 2 + R() * 6;
          wrap(() => {
            x.fillStyle = c[1];
            x.globalAlpha = 0.5 + R() * 0.4;
            x.beginPath();
            x.ellipse(X, Y, w / 2, q / 2, 0, 0, 7);
            x.fill();
            x.globalAlpha = 1;
          });
        }
      },
      bands() {
        for (let i = 0; i < 4; i++) {
          x.fillStyle = c[1];
          x.fillRect(0, i * 64 + 22, n, 24);
          x.fillStyle = c[2];
          x.fillRect(0, i * 64 + 46, n, 9);
        }
      },
      topo() {
        for (let j = 0; j < 11; j++) {
          x.strokeStyle = c[1];
          x.lineWidth = j % 3 ? 3 : 6;
          x.beginPath();
          for (let i = 0; i <= 64; i++) {
            const u = (i / 64) * 6.283,
              Y = j * 23.3 + 15 * Math.sin(u + j * 0.5) + 8 * Math.sin(u * 2 + j);
            i ? x.lineTo(i * 4, Y) : x.moveTo(0, Y);
          }
          x.stroke();
        }
      },
      zig() {
        for (let j = 0; j < 4; j++)
          for (const [o_, w, cl] of [
            [0, 20, c[1]],
            [30, 9, c[2]],
          ]) {
            const P = [];
            for (let i = -1; i <= 9; i++) P.push([i * 32, j * 64 + o_ + (i % 2 ? 22 : 0)]);
            line(P, w, cl);
          }
      },
      knit() {
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 16; j++) {
            x.fillStyle = j % 8 > 5 ? c[1] : c[0];
            x.fillRect(i * 16, j * 16, 16, 16);
            x.strokeStyle = '#0004';
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(i * 16, j * 16);
            x.lineTo(i * 16 + 8, j * 16 + 10);
            x.lineTo(i * 16 + 16, j * 16);
            x.stroke();
          }
      },
      ribs() {
        for (let i = 0; i < 8; i++) {
          x.fillStyle = i % 2 ? c[1] : c[0];
          x.globalAlpha = i % 2 ? 0.55 : 1;
          x.fillRect(i * 32, 0, 32, n);
        }
        x.globalAlpha = 1;
        for (let i = 0; i < 60; i++) {
          x.fillStyle = '#fff8dc';
          x.fillRect(((i * 32) % n) + 15, (i * 41) % n, 3, 8);
        }
      },
      fur() {
        for (let i = 0; i < 900; i++) {
          const X = R() * n,
            Y = R() * n;
          line(
            [
              [X, Y],
              [X + (R() - 0.5) * 8, Y + 14],
            ],
            3,
            R() < 0.5 ? c[1] : c[0],
          );
        }
      },
      plaid() {
        for (const [o_, w, cl, a] of [
          [0, 56, c[1], 0.55],
          [128, 56, c[1], 0.55],
          [90, 6, c[2], 0.9],
          [218, 6, c[2], 0.9],
        ]) {
          x.globalAlpha = a;
          x.fillStyle = cl;
          x.fillRect(o_, 0, w, n);
          x.fillRect(0, o_, n, w);
        }
        x.globalAlpha = 1;
      },
      camo() {
        for (let i = 0; i < 34; i++) {
          const X = R() * n,
            Y = R() * n,
            q = 14 + R() * 28,
            cl = c[1 + (i % 3)];
          wrap(() => {
            x.fillStyle = cl;
            x.beginPath();
            x.ellipse(X, Y, q * 1.5, q * 0.7, i, 0, 7);
            x.ellipse(X + q, Y + q * 0.5, q, q * 0.6, i * 2, 0, 7);
            x.fill();
          });
        }
      },
      // a scorecard: ruled boxes, with a circled birdie here and there
      card() {
        x.fillStyle = c[1];
        x.fillRect(0, 0, n, 30);
        x.fillRect(0, 128, n, 30);
        for (let i = 0; i <= 8; i++)
          line(
            [
              [i * 32, 0],
              [i * 32, n],
            ],
            2.5,
            c[1],
          );
        for (const y of [62, 94, 190, 222])
          line(
            [
              [0, y],
              [n, y],
            ],
            2.5,
            c[1],
          );
        x.font = '900 25px sans-serif';
        x.textAlign = 'center';
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 8; i++) {
            const v = 3 + ((i * 5 + j * 3) % 3),
              X = i * 32 + 16,
              Y = [55, 87, 183, 215][j];
            x.fillStyle = v == 3 ? c[2] : c[3];
            x.fillText(v, X, Y);
            if (v == 3) {
              x.strokeStyle = c[2];
              x.lineWidth = 2.5;
              x.beginPath();
              x.arc(X, Y - 9, 13, 0, 7);
              x.stroke();
            }
          }
      },
      none() {},
    };
    (K[p.k] || K.solid)();
    return (cache[id] = cv);
  }
  // a flat picture of a grip or a shaft: the pattern wrapped round a slanted rod
  const pics = {};
  function rodPic(k, i) {
    const id = k + i;
    if (pics[id]) return pics[id];
    const p = o[k][i],
      cv = document.createElement('canvas');
    cv.width = cv.height = 132;
    const x = cv.getContext('2d'),
      w = k == 'g' ? 40 : 22;
    x.translate(66, 66);
    x.rotate(0.55);
    const t = document.createElement('canvas');
    t.width = t.height = 64;
    t.getContext('2d').drawImage(pat(p.k == 'none' ? { k: 'metal', c: ['#c9ced1'] } : p), 0, 0, 64, 64);
    x.beginPath();
    x.roundRect ? x.roundRect(-w / 2, -60, w, 120, k == 'g' ? 14 : 5) : x.rect(-w / 2, -60, w, 120);
    x.clip();
    x.fillStyle = x.createPattern(t, 'repeat');
    x.fillRect(-w / 2, -60, w, 120);
    const g_ = x.createLinearGradient(-w / 2, 0, w / 2, 0);
    for (const [a, b_] of [
      [0, '#ffffff30'],
      [0.25, '#ffffff90'],
      [0.45, '#ffffff00'],
      [1, '#0b2324b0'],
    ])
      g_.addColorStop(a, b_);
    x.fillStyle = g_;
    x.fillRect(-w / 2, -60, w, 120);
    return (pics[id] = cv.toDataURL());
  }
  return { ...o, KIND, pat, rodPic };
})();
