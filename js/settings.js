// Driftwood: Everything that changes the feel: swing, difficulty, clubs, shafts, balls, courses.
'use strict';

const $ = i => document.getElementById(i),
  { sm, mix } = W,
  V3 = THREE.Vector3,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  DEG = 180 / Math.PI,
  GRAVITY = 10.73,
  BALL_R = 0.0234;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4,
  pick = a => a[(Math.random() * a.length) | 0];
// ===== tuning: change these to change the feel =====
const TUNE = {
  full: 0.21, // backswing length, share of screen height
  tempo: 9.5, // club speed a well timed full swing reaches
  dead: 3, // degrees off straight that still count as dead straight
  flex: { driver: 14.5, wood: 15.5, iron: 18.5, wedge: 22, putter: 30 }, // club head: lower = heavier, trails your thumb more
  fall: { driver: 0.27, wood: 0.255, iron: 0.225, wedge: 0.2 }, // seconds from the top to the ball at full tempo: longer = heavier
  flick: 11, // thumb speed that counts as a clean, full tempo
  pull: 0.27, // putter: pull for a full length putt, share of screen height
  gust: [0.62, 0.58, 0.48, 0.45, 0.42, 0.38, 0.34, 0.3, 0.26, 0.22, 0], // share of the wind each club feels, driver to putter
  wild: 0.1, // pure chance in the face angle, degrees
  heft: { driver: 9, wood: 10, iron: 12.5, wedge: 16 }, // pull back: lower = the club trails your thumb more
  stall: 0.32, // seconds you can hang at the top before the swing cancels
  hard: [1.45, 1.28, 1.16, 1.1, 1.05, 1, 0.94, 0.88, 0.78, 0.72, 0.7], // how much each club punishes a miss, driver to putter
  quick: 1.5,
  slow: 0.55, // clean tempo window
  putt: 80,
  green: 0.8,
}; // feet a full putt rolls on the flat; green friction
const DIFF = {
  casual: { d: 'Bigger cup, light wind, and misses are forgiven.', n: 'Easy', s: 0.55, wind: 6, cup: 0.145, coin: 1, sl: 0.62 },
  club: { d: 'A fair test. Coins x1.2.', n: 'Normal', s: 0.85, wind: 9, cup: 0.125, coin: 1.2, sl: 0.78 },
  tour: { d: 'Small cup, strong wind, misses go far. Coins x1.5.', n: 'Hard', s: 1.25, wind: 18, cup: 0.092, coin: 1.5, sl: 1 },
};
const TEE = { white: { n: 'Short', c: 1 }, blue: { n: 'Medium', c: 1.1 }, black: { n: 'Long', c: 1.25 } };

// ===== clubs =====
const SLOTS = { driver: 'Driver', wood: '3-wood', iron: 'Irons', wedge: 'Wedges', putter: 'Putter' };
const CLUB_LIST = [
  ['Driver', 'driver', 245, 11.5, 2600],
  ['3-wood', 'wood', 220, 12.5, 3500],
  ['4-iron', 'iron', 190, 14, 4600],
  ['5-iron', 'iron', 178, 15.5, 5200],
  ['6-iron', 'iron', 166, 17, 5900],
  ['7-iron', 'iron', 154, 19, 6600],
  ['8-iron', 'iron', 142, 21.5, 7400],
  ['9-iron', 'iron', 130, 24, 8100],
  ['P wedge', 'wedge', 116, 27, 8700],
  ['S wedge', 'wedge', 88, 33, 9400],
  ['Putter', 'putter', 30, 0, 0],
].map(a => ({ n: a[0], k: a[1], y: a[2], la: a[3], rpm: a[4] }));
const LINES = {
  starter: { n: 'Old Growth', r: 0, p: 0, s: 0, f: 0, pt: 0, c: '#8a9484' },
  timber: { n: 'Timber', r: 1, p: 4, s: 0, f: -2, pt: 1.5, c: '#c77f3a' },
  moss: { n: 'Moss', r: 1, p: -2, s: 1, f: 4, pt: 2.5, c: '#7fa648' },
  basalt: { n: 'Basalt', r: 2, p: 2, s: 6, f: -3, pt: 4, c: '#2b7672' },
  storm: { n: 'Stormfront', r: 3, p: 7, s: 3, f: -4, pt: 6, c: '#d5432a' },
  // won on the tour, never in the slots
  copper: { n: 'Copperline', r: 4, p: 4, s: 4, f: 1, pt: 4.5, c: '#c4713f' },
  silver: { n: 'Silver Birch', r: 4, p: 6, s: 5, f: 1, pt: 6.5, c: '#aeb9be' },
  goldcrest: { n: 'Goldcrest', r: 4, p: 9, s: 6, f: 2, pt: 8.5, c: '#e0a52e' },
  // the Harvest season
  cider: { n: 'Cider House', r: 4, p: 3, s: 3, f: 3, pt: 5, c: '#c9651f' },
  moonlit: { n: 'Harvest Moon', r: 4, p: 5, s: 7, f: 2, pt: 7, c: '#e9c987' },
  hallow: { n: 'Hallowed', r: 4, p: 8, s: 8, f: 2, pt: 9, c: '#6b3fa0' },
  // the Flip Side season
  cabin: { n: 'Log Cabin', r: 4, p: 4, s: 4, f: 4, pt: 5.5, c: '#a86a3a' },
  aurora: { n: 'Aurora', r: 4, p: 7, s: 7, f: 3, pt: 8, c: '#2fa57a' },
  glacier: { n: 'Glacier', r: 4, p: 10, s: 8, f: 3, pt: 10, c: '#7fb4d8' },
};
// all five clubs of one kind play a little better together
const SETS = {
  timber: { d: 'Drives and woods go 2% farther', dr: 0.02 },
  moss: { d: 'Misses are punished 8% less', fg: 0.92 },
  basalt: { d: '12% more spin, so balls stop sooner', sp: 1.12 },
  storm: { d: 'Every club goes 2.5% farther', y: 0.025 },
  copper: { d: 'Chips and pitches are 20% steadier', sc: 0.8 },
  silver: { d: 'Wind moves the ball 15% less', w: 0.85 },
  goldcrest: { d: '1.5% farther, and misses cost 5% less', y: 0.015, fg: 0.95 },
  cider: { d: 'Bad lies cost a third less distance', ru: 0.33 },
  moonlit: { d: 'Putts drop as if the cup were 6% wider', cup: 1.06 },
  hallow: { d: '1.5% farther, and wind moves it 8% less', y: 0.015, w: 0.92 },
  cabin: { d: 'Misses cost 6% less, and bad lies cost a fifth less distance', fg: 0.94, ru: 0.2 },
  aurora: { d: '1.5% farther, with 8% more spin', y: 0.015, sp: 1.08 },
  glacier: { d: 'Wind moves the ball 12% less, and the cup plays 4% wider on putts', w: 0.88, cup: 1.04 },
};
const price = () => (save.spins ? SPIN : 0),
  spinMeter = () => `<u class="mt"><i style="width:${clamp((save.coins / SPIN) * 100, 2, 100)}%"></i></u>`,
  spinText = () =>
    !save.spins
      ? 'Your first club spin is free.'
      : save.coins >= SPIN
        ? 'You can afford a spin.'
        : `${SPIN - save.coins} more for a spin.`,
  TRADE = [0, 50, 90, 200, 0],
  RARITY = ['Starter', 'Common', 'Rare', 'Epic', 'Tour'],
  COST = [[], [2, 4, 8], [3, 6, 12], [4, 8, 16], []],
  SPIN = 900;
// shaft stiffness: carry, launch, spin, how much a miss is punished, the tempo it likes, how far it bends
const FLEX = [
  {
    n: 'Soft',
    y: 0.03,
    la: 1.5,
    sp: 1.1,
    fg: 1.16,
    q: 1.24,
    s: 0.42,
    r: 0.9,
    b: 2.1,
    d: 'A little longer and higher, with more spin. Wants a smooth swing and wanders more.',
  },
  { n: 'Regular', y: 0, la: 0, sp: 1, fg: 1, q: 1.5, s: 0.55, r: 1, b: 1, d: 'Right down the middle.' },
  {
    n: 'Stiff',
    y: -0.012,
    la: -1,
    sp: 0.92,
    fg: 0.86,
    q: 1.72,
    s: 0.68,
    r: 1.1,
    b: 0.5,
    d: 'Straighter and lower, so wind matters less. Loses distance on a lazy swing.',
  },
  {
    n: 'X-stiff',
    y: -0.03,
    la: -2.1,
    sp: 0.83,
    fg: 0.74,
    q: 2.0,
    s: 0.84,
    r: 1.24,
    b: 0.22,
    d: 'The straightest and lowest of all, but you have to really go after it.',
  },
];
// ball types: carry, launch, spin, chip spin, wind felt, curve, roll, swipe strength, how it sits down on greens, cup, short-shot scatter
const KIND = {
  std: { n: 'Course', d: 'Does everything fine.', y: 0, la: 0, sp: 1, ch: 1, w: 1, cv: 1, ro: 1, sw: 1, bo: 1, cup: 1, sc: 1 },
  dist: {
    n: 'Distance',
    c: 180,
    t: '#d5432a',
    d: 'Longer, and it runs. Hard to stop on a green.',
    y: 0.04,
    la: -0.3,
    sp: 0.76,
    ch: 0.7,
    w: 1,
    cv: 0.95,
    ro: 0.82,
    sw: 0.6,
    bo: 1.12,
    cup: 1,
    sc: 1,
  },
  tour: {
    n: 'Spin',
    c: 240,
    t: '#eab53c',
    d: 'Bites, and your swipes do more. Shorter, and it curves more.',
    y: -0.02,
    la: 0.2,
    sp: 1.24,
    ch: 1.25,
    w: 1.08,
    cv: 1.22,
    ro: 1.1,
    sw: 1.4,
    bo: 0.9,
    cup: 1,
    sc: 1,
  },
  soft: {
    n: 'Soft',
    c: 150,
    t: '#4fa9a2',
    d: 'Chips check up and putts drop easier. A little short off the tee.',
    y: -0.035,
    la: 0,
    sp: 1.02,
    ch: 1.4,
    w: 1.05,
    cv: 1,
    ro: 1.05,
    sw: 1,
    bo: 0.8,
    cup: 1.13,
    sc: 0.72,
  },
  wind: {
    n: 'Wind',
    c: 180,
    t: '#34508f',
    d: 'Flies low and holds its line in a gale. Lands hot.',
    y: 0,
    la: -1.4,
    sp: 0.86,
    ch: 0.9,
    w: 0.55,
    cv: 0.84,
    ro: 0.9,
    sw: 0.8,
    bo: 1.08,
    cup: 1,
    sc: 1,
  },
};
const ballKind = () => {
    const b = (!eventKind() || inEvent()) && round && round.bk;
    return b && KIND[b] && (save.sl[b] | 0) > 0 ? b : 'std';
  },
  fullSet = () => {
    const l = lineOf('driver');
    return SETS[l] && Object.keys(SLOTS).every(k => lineOf(k) == l) ? l : null;
  },
  specs = {},
  // the ball in play, with the full set's bonus folded in
  ballSpec = () => {
    const k = ballKind(),
      l = fullSet();
    if (!l) return KIND[k];
    const id = k + l;
    if (!specs[id]) {
      const B = KIND[k],
        S = SETS[l];
      specs[id] = {
        ...B,
        y: B.y + (S.y || 0),
        dr: S.dr || 0,
        sp: B.sp * (S.sp || 1),
        w: B.w * (S.w || 1),
        sc: B.sc * (S.sc || 1),
        cup: B.cup * (S.cup || 1),
        fg: S.fg || 1,
        ru: S.ru || 0,
      };
    }
    return specs[id];
  };
const fitOf = k => save.fit[k] || { g: 'std', s: 'std', h: 'std', f: 1 },
  flexOf = k => (k == 'putter' ? FLEX[1] : FLEX[fitOf(k).f] || FLEX[1]);
const stats = (line, lv, pu) => {
  const L = LINES[line],
    u = (lv || 1) - 1;
  if (pu) return { p: 0, s: 0, f: L.pt + (L.pt ? u * 0.8 : 0) };
  return { p: L.p + (L.p > 0 ? u : 0), s: L.s + (L.s > 0 ? u : 0), f: L.f + (L.f > 0 ? u : 0) + (L.f < 0 ? u * 0.5 : 0) };
};
