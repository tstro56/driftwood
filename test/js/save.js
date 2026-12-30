// Driftwood: Saved progress: this browser first, then the player's own cloud record. Two devices add up.
'use strict';

// ===== saved progress: this browser, plus the player's own private record =====
const SAVE_KEY = 'dwtest1',
  fresh = () => ({
    rev: 0,
    coins: 0,
    own: {},
    eq: { driver: 'starter', wood: 'starter', iron: 'starter', wedge: 'starter', putter: 'starter' },
    dif: 'club',
    tee: 'white',
    snd: true,
    holes: 0,
    spins: 0,
    dry: 0,
    best: null,
    bests: {},
    bt: {},
    tru: null,
    // the tour: best result of each event, season titles, and an event in progress
    tour: {},
    title: {},
    trn: null,
    loops: {},
    pick: 'L0',
    run: null,
    k: {},
    got: {},
    ball: 'white',
    trail: 'cream',
    day: null,
    spun: 0,
    told: 0,
    lrn: 0, // 1 once the lesson was offered, 2 once it was finished
    v: 2,
    desert: 0,
    farm: 0,
    frost: 0,
    nick: '',
    xp: 0,
    wk: null, // this week's tally
    ch: {},
    chB: {},
    pt: {},
    fit: Object.fromEntries(Object.keys(SLOTS).map(k => [k, { g: 'std', s: 'std', h: 'std', f: 1 }])),
    cover: 'std',
    bagS: 'std',
    sl: { dist: 3, tour: 3, soft: 3, wind: 3 },
    bk: 'std',
    kits: {}, // two saved bag setups
    rec: {}, // who won each match with a friend
    guest: {}, // a friend's score for a tour event
  });
const FLIP_SETS = [
    [0, 3, 4],
    [18, 21, 19],
    [9, 10, 12],
    [2, 5, 1],
    [14, 15, 13],
    [22, 20, 23],
    [6, 8, 16],
    [24, 11, 17],
    [7, 25, 26],
  ],
  FLIP_NAMES = [
    'Upside Open',
    'Farm Reverse',
    'Red Rock Reverse',
    'Timber Turnaround',
    'Canyon Switchback',
    'Harvest Rewind',
    'Water Everywhere',
    'Long Way Round',
    'Upside Final',
  ];
const LOOPS = {
    L0: { n: 'Holes 1 to 3', h: [0, 1, 2] },
    L1: { n: 'Holes 4 to 6', h: [3, 4, 5] },
    L2: { n: 'Holes 7 to 9', h: [6, 7, 8] },
    full: { n: 'All 9 holes', h: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
    D0: { n: 'Holes 1 to 3', h: [9, 10, 11] },
    D1: { n: 'Holes 4 to 6', h: [12, 13, 14] },
    D2: { n: 'Holes 7 to 9', h: [15, 16, 17] },
    dfull: { n: 'All 9 holes', h: [9, 10, 11, 12, 13, 14, 15, 16, 17] },
    H0: { n: 'Holes 1 to 3', h: [18, 19, 20] },
    H1: { n: 'Holes 4 to 6', h: [21, 22, 23] },
    H2: { n: 'Holes 7 to 9', h: [24, 25, 26] },
    S0: { n: 'Holes 1 to 3', h: [27, 28, 29] },
    S1: { n: 'Holes 4 to 6', h: [30, 31, 32] },
    S2: { n: 'Holes 7 to 9', h: [33, 34, 35] },
    sfull: { n: 'All 9 holes', h: [27, 28, 29, 30, 31, 32, 33, 34, 35] },
    Y0: { n: 'Holes 1 to 3', h: [63, 64, 65] },
    Y1: { n: 'Holes 4 to 6', h: [66, 67, 68] },
    Y2: { n: 'Holes 7 to 9', h: [69, 70, 71] },
    yfull: { n: 'All 9 holes', h: [63, 64, 65, 66, 67, 68, 69, 70, 71] },
    // the Flip Side: nine threes, each won at a tour event in season 4
    ...Object.fromEntries(FLIP_SETS.map((h, i) => ['F' + i, { n: FLIP_NAMES[i], h: h.map(k => k + 36) }])),
    hfull: { n: 'All 9 holes', h: [18, 19, 20, 21, 22, 23, 24, 25, 26] },
  },
  COURSE = ['Evergreen', 'Red Rock', 'Harvest', 'Frostline', 'Flip Side', 'Yosemite Lakes'],
  LOOP_KEYS = [
    ['L0', 'L1', 'L2', 'full'],
    ['D0', 'D1', 'D2', 'dfull'],
    ['H0', 'H1', 'H2', 'hfull'],
    ['S0', 'S1', 'S2', 'sfull'],
    FLIP_SETS.map((h, i) => 'F' + i),
    ['Y0', 'Y1', 'Y2', 'yfull'],
  ],
  // the first hole of a course. The home course came after the 27 flipped holes
  courseBase = c => (c == 5 ? 63 : c * 9),
  // which of the three courses a loop or a hole is on, and whether you may play it yet
  courseOf = p => (LOOPS[p] ? LOOP_KEYS.findIndex(L => L.includes(p)) : +p > 62 ? 5 : Math.min(4, ((+p || 0) / 9) | 0)),
  // a Flip Side three opens when you win its event, on any level
  flipOpen = i => [0, 1, 2].some(t => save.tour[`${t}.${27 + i}`]?.w),
  courseOpen = c =>
    !c || c == 5 || !!(c == 1 ? save.desert : c == 2 ? save.farm : c == 3 ? save.frost : FLIP_SETS.some((h, i) => flipOpen(i))),
  pickOpen = p =>
    courseOf(p) == 4 ? FLIP_SETS.some((h, i) => (p == 'F' + i || h.includes(+p - 36)) && flipOpen(i)) : courseOpen(courseOf(p)),
  parOf = h => h.reduce((a, i) => a + W.HOLES[i].par, 0);
// a player from before levels starts with what they have already done
function pastXp(o) {
  const sum = x => Object.values(x || {}).reduce((a, b) => a + (+b || 0), 0);
  return Math.min(
    26000,
    Math.round(
      (o.holes | 0) * 45 + sum(o.ch) * 60 + Object.keys(o.got || {}).length * 50 + Object.keys(o.tour || {}).length * 90,
    ),
  );
}
// anyone who was playing before a course opened walks straight in
const openSave = o => {
  const m = Object.assign(fresh(), o);
  if (!o.v && o.rev > 0) m.desert = 1;
  if (o.farm == null && o.rev > 0) m.farm = 1;
  if (o.frost == null && o.rev > 0) m.frost = 1;
  if (o.xp == null && o.rev > 0) m.xp = pastXp(o);
  return m;
};
// a flipped hole borrows its original's painting
const picOf = n => (n >= 36 && n < 63 ? n - 36 : n) + 1;
let save = fresh();
const goodSave = o => o && typeof o == 'object' && typeof o.coins == 'number' && o.own && o.eq;
try {
  const o = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (goodSave(o)) save = openSave(o);
} catch (e) {}
// saves from before the loops had names
function fixRound(r) {
  if (r && !r.list) r.list = r.all ? [0, 1, 2] : [r.i | 0];
  if (r && r.all && !r.key) r.key = 'L0';
  return r;
}
// a field of the wrong kind falls back to a new player's, so one bad value can never stop the game loading
const mendSave = o => {
  const f = fresh();
  for (const k in f) {
    const a = f[k],
      b = o[k];
    // a single hole is kept as a number, a set of holes by name
    if (k == 'pick' && typeof b == 'number') continue;
    if (a !== null && (b == null || typeof b != typeof a || (typeof a == 'number' && !isFinite(b)) || Array.isArray(b))) o[k] = a;
  }
  for (const k of ['run', 'day', 'best', 'wk']) if (o[k] === undefined) o[k] = null;
  if (!['white', 'blue', 'black'].includes(o.tee)) o.tee = 'white';
  if (!['casual', 'club', 'tour'].includes(o.dif)) o.dif = 'club';
  for (const k in f.fit) {
    const q = o.fit[k];
    if (!q || typeof q != 'object') o.fit = { ...o.fit, [k]: f.fit[k] };
  }
  for (const k in f.sl) if (!(o.sl[k] >= 0)) o.sl = { ...o.sl, [k]: 0 };
  if (!(o.coins >= 0)) o.coins = 0;
  if (!(o.xp >= 0)) o.xp = 0;
  const w_ = o.wk;
  if (w_ && !(typeof w_ == 'object' && w_.w >= 0 && w_.c && w_.d && typeof w_.c == 'object' && typeof w_.d == 'object'))
    o.wk = null;
  const r = o.run,
    L = r && r.RD && fixRound(r.RD).list;
  if (
    r &&
    (!(L && L.every(i => W.HOLES[i]) && (r.next != null ? L[r.next] != null : W.HOLES[r.hole] && r.H && Array.isArray(r.b))) ||
      (r.RD && (!Array.isArray(r.RD.sc) || (r.RD.all && !LOOPS[r.RD.key]))))
  )
    o.run = null;
  const u = o.tru;
  if (
    u &&
    !(
      typeof u == 'object' &&
      TRAIL.CH[u.ci] &&
      TRAIL.CH[u.ci].k == 'round' &&
      u.RD &&
      Array.isArray(u.RD.sc) &&
      ((u.next > 0 && u.next < [].concat(TRAIL.CH[u.ci].h).length) || (u.H && Array.isArray(u.b)))
    )
  )
    o.tru = null;
  const v = o.trn,
    okT = q => q && [0, 1, 2].includes(q.t) && q.e >= 0 && q.e < 45 && q.sd > 0;
  if (
    v &&
    !(
      typeof v == 'object' &&
      v.RD &&
      okT(v.RD.tour) &&
      Array.isArray(v.RD.sc) &&
      Array.isArray(v.RD.list) &&
      v.RD.list.every(i => W.HOLES[i]) &&
      v.RD.list[v.RD.sc.length] != null &&
      (v.next != null || (v.H && Array.isArray(v.b)))
    )
  )
    o.trn = null;
  o.tour = Object.fromEntries(
    Object.entries(o.tour).filter(
      ([k, r]) => /^[012]\.([0-9]|[123][0-9]|4[0-4])$/.test(k) && r && r.p > 0 && isFinite(r.s) && r.sd > 0,
    ),
  );
  // clubs are drawn into the page, so only plain whole numbers are let in
  o.own = Object.fromEntries(
    Object.entries(o.own)
      .filter(([k, q]) => /^[\w.-]+$/.test(k) && q && q.lv > 0)
      .map(([k, q]) => [k, { ...q, lv: q.lv | 0, n: q.n | 0, ...(q.t != null ? { t: q.t | 0 } : {}) }]),
  );
  // friends' names and setups are drawn into the page too
  const okName = n => typeof n == 'string' && /^[A-Za-z0-9 ]{1,12}$/.test(n),
    only = (q, f) => Object.fromEntries(Object.entries(q).filter(f));
  o.nick = String(o.nick || '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .slice(0, 12);
  o.rec = only(o.rec, ([k, v]) => /^([A-Za-z0-9 ]{1,12}|\*)\|[\w.]+$/.test(k) && v > 0 && (k[0] == '*' || [1, 2, 3].includes(v)));
  o.guest = only(
    o.guest,
    ([k, g]) =>
      /^[012]\.\d+$/.test(k) && g && okName(g.nm) && Array.isArray(g.s) && g.s.length == 3 && g.s.every(isFinite) && g.sd >= 0,
  );
  o.kits = only(o.kits, ([k, q]) => /^[12]$/.test(k) && q && q.eq && q.fit && okName(q.n));
  if (o.loop && o.loops.L0 == null) o.loops = { ...o.loops, L0: o.loop };
  if (o.pick == 'all' || !(o.pick in LOOPS || W.HOLES[o.pick])) o.pick = 'L0';
  if (o.best && !o.bests[0]) o.bests = { ...o.bests, 0: o.best };
  return o;
};
mendSave(save);
// two phones can both play. Everything won is kept from both, and coins and balls are added up from what each device earned and spent
const DEVICE = (() => {
    try {
      let d = localStorage.getItem('dwtest1d');
      if (!d) localStorage.setItem('dwtest1d', (d = Math.random().toString(36).slice(2, 10)));
      return d;
    } catch (e) {
      return Math.random().toString(36).slice(2, 10);
    }
  })(),
  SLEEVES = ['dist', 'tour', 'soft', 'wind'],
  countables = o => [o.coins, ...SLEEVES.map(k => o.sl[k] | 0), o.xp | 0];
let lastCounts = null;
function countChanges(o) {
  padCounts(o);
  if (!o.cb || !o.cn) {
    o.cb = countables(o);
    o.cid = Math.random().toString(36).slice(2, 10);
    o.cn = {};
    lastCounts = countables(o);
  }
  const v = countables(o);
  if (!lastCounts) lastCounts = v;
  const d = v.map((x, i) => x - lastCounts[i]);
  if (d.some(x => x)) {
    const c = o.cn[DEVICE] || [0, 0, 0, 0, 0, 0, 0];
    o.cn = { ...o.cn, [DEVICE]: [c[0] + 1, ...d.map((x, i) => x + c[i + 1])] };
  }
  lastCounts = v;
}
// xp joined the countables later: older records get a slot for it, starting from what they had
function padCounts(o) {
  if (!o.cb || !o.cn) return;
  if (!Array.isArray(o.cb) || Object.values(o.cn).some(q => !Array.isArray(q))) return void (o.cb = o.cn = o.cid = null);
  if (o.cb.length < 6) o.cb = [...o.cb, o.xp | 0];
  for (const d in o.cn) if (o.cn[d].length < 7) o.cn = { ...o.cn, [d]: [...o.cn[d], 0] };
}
const maxOf = (a, b) => {
    const o = { ...a };
    for (const k in b) o[k] = Math.max(+o[k] || 0, +b[k] || 0);
    return o;
  },
  minOf = (a, b) => {
    const o = { ...a };
    for (const k in b) o[k] = o[k] == null ? b[k] : Math.min(o[k], b[k]);
    return o;
  },
  playedCount = o => o.holes + o.spins;
// hi has the newer settings; both keep everything they won
function mergeSaves(hi, lo) {
  padCounts(hi);
  padCounts(lo);
  const o = { ...lo, ...hi };
  o.got = maxOf(lo.got, hi.got);
  o.pt = maxOf(lo.pt, hi.pt);
  o.ch = maxOf(lo.ch, hi.ch);
  o.desert = hi.desert || lo.desert ? 1 : 0;
  o.farm = hi.farm || lo.farm ? 1 : 0;
  o.frost = hi.frost || lo.frost ? 1 : 0;
  o.bests = minOf(lo.bests, hi.bests);
  o.bt = minOf(lo.bt || {}, hi.bt || {});
  o.loops = minOf(lo.loops, hi.loops);
  o.title = maxOf(lo.title || {}, hi.title || {});
  for (const k of ['kits', 'rec', 'guest']) o[k] = { ...lo[k], ...hi[k] };
  o.tour = { ...lo.tour };
  for (const k in hi.tour) {
    const a = o.tour[k],
      b = hi.tour[k];
    o.tour[k] = !a ? b : { ...(b.p < a.p || (b.p == a.p && b.s <= a.s) ? b : a), w: a.w || b.w ? 1 : 0 };
  }
  o.own = { ...lo.own };
  for (const k in hi.own) {
    const a = o.own[k],
      b = hi.own[k];
    {
      const q = !a || b.lv > a.lv || (b.lv == a.lv && b.n >= a.n) ? { ...b } : { ...a },
        m = Math.max(a && a.t | 0, b.t | 0);
      if (m) q.t = m;
      o.own[k] = q;
    }
  }
  o.chB = { ...lo.chB };
  for (const i in hi.chB) {
    const c = TRAIL.CH[i],
      a = o.chB[i],
      b = hi.chB[i];
    o.chB[i] = a == null ? b : c && c.lo ? Math.min(a, b) : Math.max(a, b);
  }
  const kn = (hi.k.last | 0) >= (lo.k.last | 0) ? hi : lo;
  o.k = maxOf(lo.k, hi.k);
  if (kn.k.str != null) o.k.str = kn.k.str;
  if (hi.k.one != null) o.k.one = hi.k.one;
  for (const k of ['holes', 'spins', 'spun', 'told', 'lrn']) o[k] = Math.max(hi[k], lo[k]);
  if (hi.day && lo.day && hi.day.d == lo.day.d) {
    const b = [hi.day.best, lo.day.best].filter(x => x != null);
    o.day = { d: hi.day.d, best: b.length ? Math.min(...b) : null, n: Math.max(hi.day.n, lo.day.n) };
  } else o.day = !hi.day || (lo.day && lo.day.d > hi.day.d) ? lo.day : hi.day;
  // the week's tally: the later week, or the most of each if it is the same one
  const wa = hi.wk,
    wb = lo.wk;
  o.wk =
    !wa || !wb
      ? wa || wb
      : wa.w != wb.w
        ? wa.w > wb.w
          ? wa
          : wb
        : { w: wa.w, c: maxOf(wa.c, wb.c), d: maxOf(wa.d, wb.d), p: wa.p || wb.p ? 1 : 0 };
  if (hi.cid && hi.cid == lo.cid) {
    o.cn = { ...lo.cn };
    for (const d in hi.cn) if (!o.cn[d] || hi.cn[d][0] > o.cn[d][0]) o.cn[d] = hi.cn[d];
    const v = hi.cb.map((b, i) =>
      Math.max(
        0,
        Object.values(o.cn).reduce((a, c) => a + c[i + 1], b),
      ),
    );
    o.coins = v[0];
    o.sl = Object.fromEntries(SLEEVES.map((k, i) => [k, v[i + 1]]));
    o.xp = v[5];
  } else {
    const m = playedCount(hi) >= playedCount(lo) ? hi : lo;
    for (const k of ['coins', 'sl', 'xp', 'cb', 'cn', 'cid']) o[k] = m[k];
  }
  o.rev = Math.max(hi.rev, lo.rev) + 1;
  return mendSave(o);
}
let cloudDoc = null,
  cloudBusy = false,
  cloudDirty = false,
  seenCloud = '';
const stampOf = o => o.by + '.' + o.rev,
  cloneSave = o => JSON.parse(JSON.stringify(o)),
  keepLocal = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (e) {}
  };
// take in whatever another device wrote. mine: this device is being played, so its settings and its round win
function takeCloud(o, mine) {
  countChanges(save);
  const b = mendSave(openSave(cloneSave(o)));
  let m = mine || !((b.t || 0) > (save.t || 0) || (!b.t && !save.t && b.rev > save.rev));
  if (!playedCount(save) && playedCount(b)) m = false;
  save = m ? mergeSaves(save, b) : mergeSaves(b, save);
  lastCounts = countables(save);
  seenCloud = stampOf(o);
  save.by = DEVICE;
  keepLocal();
  applyLooks();
  if (mode == 'home' && !wiping) homeScreen();
  if (mode == 'bag') bagScreen();
  if (mode == 'slots' && !spinning) slotScreen();
}
async function pushCloud() {
  if (!cloudDoc) return;
  if (cloudBusy) {
    cloudDirty = true;
    return;
  }
  cloudBusy = true;
  try {
    const q = await cloudDoc.get(),
      o = q.exists ? q.data() : null;
    if (goodSave(o) && o.by != DEVICE && stampOf(o) != seenCloud) takeCloud(o, mode != 'home' || save.rev != syncedRev);
    const r = save.rev;
    await cloudDoc.set(cloneSave(save));
    syncedRev = r;
  } catch (e) {}
  cloudBusy = false;
  if (cloudDirty) {
    cloudDirty = false;
    pushCloud();
  }
}
let syncedRev = save.rev;
countChanges(save);
function saveGame() {
  countChanges(save);
  save.rev++;
  save.t = Date.now();
  save.by = DEVICE;
  keepLocal();
  pushCloud();
}
// another tab may have played on while this one sat in the background
function newerSave() {
  try {
    const o = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!goodSave(o) || !(o.rev > save.rev)) return;
    // mid round, keep the round in hand and take in what the other tab won
    if (mode != 'home') {
      const r = o.rev;
      takeCloud(o, true);
      save.rev = Math.max(save.rev, r) + 1;
      return keepLocal();
    }
    save = mendSave(openSave(o));
    lastCounts = countables(save);
    applyLooks();
    homeScreen();
  } catch (e) {}
}
async function pullCloud() {
  if (!cloudDoc || cloudBusy || mode != 'home') return;
  try {
    const q = await cloudDoc.get(),
      o = q.exists ? q.data() : null;
    if (goodSave(o) && o.by != DEVICE && stampOf(o) != seenCloud && mode == 'home') {
      takeCloud(o, false);
      pushCloud();
    }
  } catch (e) {}
}
async function connectCloud() {
  try {
    const u = await window.claude?.use?.('user'),
      db = await window.claude?.use?.('db');
    if (!u || !db) return;
    const id = await u.id();
    if (!id) return;
    const r = db.doc('data/users/' + id + '/golf'),
      q = await r.get(),
      o = q.exists ? q.data() : null;
    if (!q.exists && q.metadata?.fromCache) return;
    if (goodSave(o) && (o.by != DEVICE || o.rev > save.rev)) takeCloud(o, mode != 'home' || save.rev != syncedRev);
    cloudDoc = r;
    pushCloud();
  } catch (e) {}
}
const lineOf = k => {
    const l = save.eq[k];
    return LINES[l] && (l == 'starter' || save.own[k + '.' + l]) ? l : 'starter';
  },
  clubStats = k => stats(lineOf(k), save.own[k + '.' + lineOf(k)]?.lv, k == 'putter');
