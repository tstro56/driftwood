// Driftwood: player levels, the week's list of tasks, and the results row that shows both moving.
'use strict';

const LEVELS = {
  top: 30,
  farm: 8, // the level that opens Harvest
  frost: 15, // and Frostline
  // xp from level n to n + 1
  need: n => 250 + 50 * n,
  // a look for every level from 2 up. None of these can be won any other way
  prize: [
    'ball.mint',
    'P.g.denim',
    'trail.sky',
    'P.c.panda',
    'P.s.ivy',
    'ball.tartan',
    'P.b.denim',
    'trail.plum',
    'P.h.jade',
    'ball.wave',
    'P.g.argyle',
    'P.c.redpanda',
    'trail.candy',
    'P.b.letter',
    'P.s.candy',
    'ball.eight',
    'P.h.flame',
    'trail.aurora',
    'P.c.tiger',
    'P.g.pearl',
    'ball.globe',
    'P.b.orchid',
    'trail.plasma',
    'P.s.obsidian',
    'P.h.opal',
    'ball.eclipse',
    'P.c.phoenix',
    'trail.legend',
    'P.b.legend',
  ],
};
const levelAt = xp => {
  let n = 1;
  while (n < LEVELS.top && xp >= LEVELS.need(n)) xp -= LEVELS.need(n++);
  return { n, in: xp, of: LEVELS.need(n) };
};
// what this result has earned so far. The result screen shows it once, then it is spent
let gained = { xp: 0, up: [], farm: false, week: [], prize: null };
const freshGain = () => ({ xp: 0, up: [], farm: false, week: [], prize: null });
function addXp(n) {
  const a = levelAt(save.xp).n;
  save.xp += Math.round(n);
  gained.xp += Math.round(n);
  const b = levelAt(save.xp).n;
  for (let l = a + 1; l <= b; l++) {
    winPrize(LEVELS.prize[l - 2]);
    gained.up.push(l);
  }
  if (b >= LEVELS.farm && !save.farm) save.farm = gained.farm = 1;
  if (b >= LEVELS.frost && !save.frost) save.frost = gained.frost = 1;
}
// levels reached on another phone, or before levels existed, still get their looks
function syncLevels() {
  const n = levelAt(save.xp).n;
  for (let l = 2; l <= n; l++) if (!hasPrize(LEVELS.prize[l - 2])) winPrize(LEVELS.prize[l - 2]);
  if (n >= LEVELS.farm) save.farm = 1;
  if (n >= LEVELS.frost) save.frost = 1;
}

// ===== the week: Monday to Sunday, the same five tasks for everyone =====
const weekOf = (D = today()) => Math.floor((D + 3) / 7),
  daysLeft = () => 7 - ((((today() + 3) % 7) + 7) % 7);
// one task from each row, so a week is always a mix. [id, words, how many]
const WEEK_TASKS = [
  [
    ['hole', 'Finish 18 holes', 18],
    ['black', 'Finish 6 holes from the long tees', 6],
    ['nine', 'Finish 4 rounds of 3 or 9 holes', 4],
  ],
  [
    ['bird', 'Make 6 birdies', 6],
    ['par', 'Make par or better on 10 holes', 10],
    ['bird', 'Make 8 birdies', 8],
  ],
  [
    ['one', 'One-putt 6 greens', 6],
    ['gir', 'Hit 8 greens in regulation', 8],
    ['fw', 'Hit 8 fairways off the tee', 8],
    ['putt', 'Hole 2 putts of 20 feet or more', 2],
  ],
  [
    ['day', 'Play the daily on 3 days', 3],
    ['star', 'Finish 4 trail challenges', 4],
    ['near', 'From 100 yards or more, stop 3 shots within 15 feet', 3],
  ],
  [
    ['tour', 'Finish 2 tour events', 2],
    ['long', 'Hit 4 drives of 240 yards or more', 4],
    ['under', 'Finish 2 rounds under par', 2],
  ],
];
// special prizes, one a week, in turn
const WEEK_PRIZES = [
  'ball.honey',
  'P.c.jay',
  'trail.ribbon',
  'P.g.woven',
  'P.b.postcard',
  'ball.pop',
  'P.h.tide',
  'P.s.neon',
  'ball.clover',
  'trail.confetti',
];
function weekPlan(w = weekOf()) {
  const r = seededRandom(w * 6151 + 29);
  r();
  return {
    w,
    tasks: WEEK_TASKS.map(L => {
      const [id, d, n] = L[(r() * L.length) | 0];
      return { id, d, n };
    }),
    prize: WEEK_PRIZES[w % WEEK_PRIZES.length],
  };
}
// the saved tally, started again every Monday
function weekTally() {
  const w = weekOf();
  if (!save.wk || save.wk.w !== w || typeof save.wk.c != 'object') save.wk = { w, c: {}, d: {}, p: 0 };
  return save.wk;
}
const weekDone = () => weekPlan().tasks.filter((t, i) => weekTally().d['t' + i]).length;
function tally(id, n = 1) {
  const T = weekTally(),
    P = weekPlan();
  T.c = { ...T.c, [id]: (T.c[id] | 0) + n };
  P.tasks.forEach((t, i) => {
    if (T.d['t' + i] || (T.c[t.id] | 0) < t.n) return;
    T.d = { ...T.d, ['t' + i]: 1 };
    gained.week.push(t.d);
    save.coins += 100;
    addXp(100);
  });
  if (!T.p && P.tasks.every((t, i) => T.d['t' + i])) {
    T.p = 1;
    if (hasPrize(P.prize)) save.coins += 1500;
    else winPrize(P.prize);
    gained.prize = P.prize;
    addXp(300);
  }
}
// any finished hole, whichever way you were playing it
function holeCounts(n, d, pk) {
  addXp(pk ? 25 : n == 1 ? 400 : d <= -3 ? 300 : d == -2 ? 200 : d == -1 ? 110 : d == 0 ? 75 : d == 1 ? 55 : 40);
  tally('hole');
  if (hole.tee == 'black') tally('black');
  if (pk) return;
  if (n == 1) save.k.aces = (save.k.aces | 0) + 1;
  if (d <= -2) save.k.eagles = (save.k.eagles | 0) + 1;
  if (d < 0) tally('bird');
  if (d <= 0) tally('par');
  if (hole.putts < 2) tally('one');
  if (hole.gir) tally('gir');
  if (hole.fir) tally('fw');
  if (hole.long >= 240) tally('long');
}
const xpMeter = q =>
  `<u class="mt xpm"><i style="width:${q.n >= LEVELS.top ? 100 : clamp((q.in / q.of) * 100, 2, 100)}%"></i></u>`;
// the row on a result screen
function gainRows() {
  const g = gained,
    q = levelAt(save.xp);
  gained = freshGain();
  if (!g.xp) return '';
  const win = (p, a, b) => {
    const t = prizeText(p);
    return `<div class="ln win">${t.pic}<span><b>${a}</b><br>${b || `You won the ${t.n}`}</span>${winButtons(p)}</div>`;
  };
  if (g.up.length || g.prize) setTimeout(() => SND.win(2), 500);
  return (
    (g.farm
      ? `<div class="frame news" style="background-image:url(img/h27.webp)"><b>Harvest is open</b><span>Nine farmland holes that end on Halloween night.</span></div>`
      : '') +
    (g.frost
      ? `<div class="frame news" style="background-image:url(img/h36.webp)"><b>Frostline is open</b><span>Nine holes in the snow that end under the northern lights.</span></div>`
      : '') +
    g.up.map(l => win(LEVELS.prize[l - 2], `Level ${l}!`)).join('') +
    (g.prize ? win(g.prize, 'All five done this week!') : '') +
    g.week.map(d => `<div class="ln tk"><span>${d}</span><b>Done</b></div>`).join('') +
    `<div class="xpr"><b>Level ${q.n}</b>${xpMeter(q)}<span>+${g.xp}</span></div>`
  );
}

// ===== the screen: this week, and what the levels bring =====
let progTab = 'week';
function progScreen(t) {
  if (typeof t == 'string') progTab = t;
  show('prog');
  mode = 'prog';
  const q = levelAt(save.xp);
  $('pgH').innerHTML =
    `<div class="xpr top"><b>Level ${q.n}</b>${xpMeter(q)}<span>${q.n >= LEVELS.top ? 'Top level' : `${q.of - q.in} to go`}</span></div>`;
  $('pgN').textContent = { week: 'This week', levels: 'Levels', sets: 'Club sets', rec: 'My records' }[progTab];
  $('pgH').hidden = progTab != 'levels';
  $('pgL').innerHTML = { week: weekView, levels: levelView, sets: setView, rec: recordView }[progTab](q);
  if (progTab == 'levels') {
    const e = $('pgL').querySelector('.nxt');
    if (e) $('prog').scrollTop = Math.max(0, e.offsetTop - VH * 0.45);
  } else $('prog').scrollTop = 0;
}
function weekView() {
  const P = weekPlan(),
    T = weekTally(),
    p = prizeText(P.prize),
    n = weekDone(),
    left = daysLeft();
  return (
    `<p class="tuN"><b>${n == 5 ? 'All five done' : `${n} of 5 done`}</b>${n == 5 ? 'A new list comes on Monday.' : `${left == 1 ? 'Last day. The list changes at midnight.' : `${left} days left, until Sunday night.`} Each one pays 100 coins.`}</p>` +
    P.tasks
      .map((t, i) => {
        const a = Math.min(t.n, T.c[t.id] | 0),
          ok = T.d['t' + i];
        return `<div class="goal wkt${ok ? ' ok' : ''}"><div><b>${t.d}</b><u><i style="width:${ok ? 100 : (a / t.n) * 100}%"></i></u></div><em>${ok ? 'Done' : `${a} of ${t.n}`}</em></div>`;
      })
      .join('') +
    `<div class="fw${T.p ? ' got' : ''}">${p.pic}<div><small>${T.p ? 'You won this' : 'Finish all five'}</small><b>${p.n}</b><small>${T.p ? 'It is in your bag' : hasPrize(P.prize) ? 'You have it, so 1,500 coins instead' : 'Only from the weekly list'}</small></div></div>`
  );
}
function levelView(q) {
  return (
    `<p class="tuN"><b>Every level wins a look</b>Every hole, challenge and event you finish counts. You can't win these any other way.</p><div class="lvs">` +
    LEVELS.prize
      .map((p, i) => {
        const l = i + 2,
          t = prizeText(p),
          ok = l <= q.n;
        return `<button data-lv="${p}" class="${ok ? '' : 'no'}${l == q.n + 1 ? ' nxt' : ''}"${ok ? '' : ' disabled'}><i>${l}</i>${t.pic}<span><b>${t.n}</b>${ok ? 'Yours. Tap to use it' : l == q.n + 1 ? `${q.of - q.in} xp to go` : ''}${l == LEVELS.farm ? `${ok || l == q.n + 1 ? '. ' : ''}Opens Harvest` : l == LEVELS.frost ? `${ok || l == q.n + 1 ? '. ' : ''}Opens Frostline` : ''}</span></button>`;
      })
      .join('') +
    '</div>'
  );
}
// everything worth remembering, course by course and then the best of the rest
function recordView() {
  const K = save.k,
    num = (v, u = '') => (v ? `${Math.round(v).toLocaleString('en-US')}${u}` : 'Not yet'),
    row = (t, v) => `<div class="ln${v == 'Not yet' ? ' nil' : ''}"><span>${t}</span><b>${v}</b></div>`,
    F = friendRecords(),
    all = TOUR.events.length * 3,
    won = Object.values(save.tour).filter(r => r.w).length,
    courses = COURSE.map((n, c) => {
      const three = LOOP_KEYS[c].filter(k => LOOPS[k].h.length == 3 && save.loops[k] != null),
        best3 = three.length ? three.map(k => save.loops[k] - parOf(LOOPS[k].h)).reduce((a, b) => Math.min(a, b)) : null,
        full = LOOP_KEYS[c].find(k => LOOPS[k].h.length == 9),
        f = full && save.loops[full],
        i0 = courseBase(c),
        H = c == 4 ? FLIP_SETS.flat().map(h => h + 36) : [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => i0 + i),
        played = H.filter(h => save.bests[h]).length,
        bird = H.filter(h => save.bests[h] && save.bests[h] < W.HOLES[h].par).length;
      if (!played) return '';
      return `<div class="rcc"><div class="frame" style="background-image:url(img/h${[4, 13, 21, 36, 18, 67][c]}.webp)"><b>${n}</b></div><div><div><b>${f ? f : '-'}</b><span>${f ? `Best nine, ${vsPar(f - parOf(LOOPS[full].h))}` : c == 4 ? 'No nine here' : 'Best nine'}</span></div><div><b>${best3 == null ? '-' : parText(best3)}</b><span>Best three holes</span></div><div><b>${bird}</b><span>of ${H.length} holes birdied</span></div></div></div>`;
    }).join('');
  return (
    (courses
      ? `<h3>Courses</h3>${courses}`
      : `<p class="tuN"><b>Nothing here yet</b>Finish a hole and your best scores start filling this page.</p>`) +
    `<h3>Shots</h3>` +
    row('Longest drive', num(K.far, ' yds')) +
    row('Longest putt', num(K.lputt, ' ft')) +
    row('Longest hole-out', num(K.hout, ' yds')) +
    row('Holes in one', num(Math.max(K.aces | 0, K.ace | 0))) +
    row('Eagles or better', num(Math.max(K.eagles | 0, K.eagle | 0))) +
    row('Birdies', num(K.bird)) +
    `<h3>Tour and trail</h3>` +
    row('Events won', won ? `${won} of ${all}` : 'Not yet') +
    row('Seasons won', num(Object.values(save.title).filter(Boolean).length)) +
    row('Trail stars', `${starTotal()} of ${CHALLENGES.length * 3}`) +
    row('Holes played', num(save.holes)) +
    (F.length
      ? `<h3>Against friends</h3>${F.slice(0, 12)
          .map(([n, r]) => row(n, recordText(r)))
          .join('')}`
      : '') +
    `<p class="odds">Longest putt, longest hole-out and the counts of aces and eagles started with this update.</p>`
  );
}
function setView() {
  const on = fullSet();
  return (
    `<p class="tuN"><b>${on ? `${LINES[on].n} set: on` : 'No full set yet'}</b>Put all five clubs of one kind in your bag and they play a little better together.</p><div class="lvs">` +
    Object.keys(SETS)
      .map(l => {
        const have = Object.keys(SLOTS).filter(k => save.own[k + '.' + l]).length,
          ok = have == 5;
        return `<button data-set="${l}" class="${have ? '' : 'no'}"${ok ? '' : ' disabled'}>${clubPic('driver', l)}<span><b>${LINES[l].n}</b>${SETS[l].d}</span><em>${l == on ? 'On' : ok ? 'Use' : `${have} of 5`}</em></button>`;
      })
      .join('') +
    '</div>'
  );
}
$('pgL').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.lv) return openBag(b.dataset.lv);
  if (b.dataset.set && fullSet() != b.dataset.set) {
    for (const k in SLOTS) save.eq[k] = b.dataset.set;
    saveGame();
    applyLooks();
    SND.win(1);
    buzz(14);
    progScreen();
    setToast(b.dataset.set);
  }
};
