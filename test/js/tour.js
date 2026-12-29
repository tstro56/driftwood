// Driftwood: the tour. Three difficulties, each a season of eight events and a final, three holes at a time,
// against a field of made-up golfers whose scores come from a seed, so a leaderboard can always be rebuilt.
'use strict';

const TOUR = {
  // mu: strokes a golfer of average skill drops on a hole. Lower is a tougher field
  tiers: [
    {
      n: 'Easy',
      dif: 'casual',
      tee: 'white',
      mu: 0.55,
      purse: 400,
      line: 'copper',
      d: 'Short tees, light wind and a friendly field.',
    },
    {
      n: 'Normal',
      dif: 'club',
      tee: 'blue',
      mu: 0.28,
      purse: 800,
      line: 'silver',
      d: 'Medium tees and golfers who make birdies.',
    },
    {
      n: 'Hard',
      dif: 'tour',
      tee: 'black',
      mu: 0.08,
      purse: 1500,
      line: 'goldcrest',
      d: 'Long tees, small cups, and nobody gives you anything.',
    },
  ],
  events: [
    { n: 'Riverside Open', h: [0, 3, 1], d: 'A calm day to start the season.', ws: 3 },
    { n: 'Rainmaker', h: [5, 4, 2], d: 'It rains all day. Balls stop quicker and nothing rolls out.', rain: 1, ws: 6 },
    { n: 'Canyon Classic', h: [9, 10, 12], d: 'The tour goes to the desert.', ws: 6 },
    { n: 'Gale Cup', h: [7, 3, 0], d: 'A 20 mph wind on every hole.', ws: 20, hard: 0.12 },
    {
      n: 'Three-Club Shootout',
      h: [0, 4, 8],
      d: 'Three clubs only: 3-wood, 8-iron and putter.',
      bag: [1, 6, 10],
      ws: 5,
      hard: 0.1,
    },
    {
      n: 'Slick Greens',
      h: [13, 14, 9],
      d: 'Greens cut so short that putts roll half again as far.',
      fast: 0.66,
      ws: 6,
      hard: 0.05,
    },
    { n: 'Sundown Classic', h: [6, 8, 17], d: 'Dusk, lantern light, then the stars.', ws: 7 },
    { n: 'Rim Rock Championship', h: [11, 15, 16], d: 'Three canyon holes in a 14 mph wind.', ws: 14, hard: 0.05 },
    { n: 'Tour Final', h: [2, 7, 8], d: 'Quick greens, a sea wind, and double points.', fast: 0.8, ws: 12, final: 1 },
    // season 2: the farmland
    { n: 'Orchard Open', h: [18, 21, 19], d: 'Apples, silos and a mill pond to start the season.', ws: 4 },
    { n: 'Barn Dance', h: [24, 18, 23], d: 'Over the barn if you dare.', ws: 6 },
    { n: 'Cornfield Classic', h: [22, 20, 21], d: 'Three holes lined with corn in a 12 mph wind.', ws: 12 },
    { n: 'First Frost', h: [19, 23, 18], d: 'Cold, hard greens. Putts roll a quarter farther.', fast: 0.8, ws: 6 },
    {
      n: 'Scarecrow Shootout',
      h: [18, 19, 21],
      d: 'Three clubs only: 3-wood, 8-iron and putter.',
      bag: [1, 6, 10],
      ws: 4,
      hard: 0.1,
    },
    { n: 'Mudder', h: [20, 24, 19], d: 'Rain all day. Nothing rolls out.', rain: 1, ws: 7 },
    { n: 'Pumpkin Run', h: [23, 22, 24], d: 'Sunset to nightfall in a 14 mph wind.', ws: 14, hard: 0.05 },
    { n: 'Fright Night', h: [25, 19, 26], d: 'Fog, then a full moon.', ws: 8 },
    { n: 'Halloween Final', h: [24, 25, 26], d: 'The last three holes after dark. Double points.', ws: 10, final: 1 },
    // season 3: all three courses
    { n: 'Three Corners Open', h: [0, 9, 18], d: 'The first hole of every course.', ws: 6 },
    { n: 'Short Game Derby', h: [1, 10, 19], d: 'Three par 3s. Every shot is at a flag.', ws: 7 },
    { n: 'Storm Front', h: [5, 20, 3], d: 'Rain and a 16 mph wind.', rain: 1, ws: 16, hard: 0.1 },
    { n: 'Long Haul', h: [2, 17, 22], d: 'The longest hole on each course.', ws: 7 },
    { n: 'Edge Cup', h: [7, 11, 25], d: 'Sea cliff, canyon rim and a haunted hollow, at 18 mph.', ws: 18, hard: 0.12 },
    { n: 'Glass Greens', h: [4, 13, 23], d: 'The fastest greens of the year.', fast: 0.6, ws: 6, hard: 0.08 },
    {
      n: 'Five in the Bag',
      h: [0, 12, 21],
      d: 'Driver, 5-iron, 8-iron, pitching wedge and putter.',
      bag: [0, 3, 6, 8, 10],
      ws: 8,
      hard: 0.05,
    },
    { n: 'Night Owl Masters', h: [8, 17, 26], d: 'All three finishing holes under the stars.', ws: 9 },
    { n: 'Grand Final', h: [1, 15, 26], d: 'Quick greens, a stiff wind, and double points.', fast: 0.8, ws: 14, final: 1 },
    // season 4: the Flip Side. Winning one opens its three holes to play any time, and the last five win clubs
    ...FLIP_SETS.map((h, i) => ({
      n: FLIP_NAMES[i],
      h: h.map(k => k + 36),
      d: [
        'Three Evergreen holes, green to tee.',
        'The farm, back to front.',
        'Desert holes from the wrong end, and one through the arch.',
        'Out of the woods, down the hill and back over the gorge.',
        'Off the tabletop and down the slot the other way.',
        'The corn, the bridge and the patch, in reverse. 11 mph wind.',
        'Marsh, pond and canyon, and nowhere dry to miss.',
        'Over the barn, along the rim, home by starlight. 13 mph wind.',
        'A tee on a rock in the sea, then two in the dark. Double points.',
      ][i],
      ws: [4, 5, 5, 6, 6, 11, 7, 13, 9][i],
      hard: [0.12, 0.12, 0.12, 0.15, 0.15, 0.05, 0.18, 0.18, 0.12][i],
      ...(i == 8 ? { final: 1 } : {}),
    })),
    // season 5: the home course, open from the start
    { n: 'Home Opener', h: [63, 64, 65], d: 'The first three at home, with the lake calm.', ws: 4, hard: 0.02 },
    { n: 'Dam to Dam', h: [66, 67, 64], d: 'Three par 3s, and water on all of them.', ws: 6 },
    { n: 'Creek Classic', h: [68, 69, 65], d: 'Down the creek and up the rocks.', ws: 6 },
    { n: 'Valley Wind', h: [70, 63, 71], d: 'A 16 mph wind off the valley floor.', ws: 16, hard: 0.1 },
    { n: 'Old School', h: [68, 64, 67], d: 'Three clubs only: 3-wood, 8-iron and putter.', ws: 4, bag: [1, 6, 10], hard: 0.1 },
    {
      n: 'Summer Greens',
      h: [69, 67, 65],
      d: 'Baked, shiny greens. Putts roll half again as far.',
      ws: 6,
      fast: 0.66,
      hard: 0.06,
    },
    { n: 'First Rain', h: [71, 70, 68], d: 'The first storm of fall. Nothing rolls out.', ws: 9, rain: 1 },
    { n: 'Foothill Masters', h: [64, 69, 70], d: 'Uphill into a 13 mph wind.', ws: 13, hard: 0.06 },
    {
      n: 'Club Championship',
      h: [66, 68, 71],
      d: 'Over the water, along the creek and home. Double points.',
      ws: 9,
      fast: 0.8,
      final: 1,
    },
  ],
  seasons: ['Season 1', 'Season 2', 'Season 3', 'Season 4', 'Home'],
  // what the first win of each event earns, in order: a club from the difficulty's own line, or a new look
  prizes: ['putter', 'ball', 'wedge', 'cover', 'iron', 'bag', 'wood', 'trail', 'driver'],
  points: [100, 70, 50, 40, 32, 26, 21, 17, 14, 12, 10, 8, 6, 5, 4, 3, 2, 1],
  share: [1, 0.6, 0.4, 0.3, 0.25, 0.2, 0.2, 0.2, 0.2, 0.2],
  field:
    'Nora Vance,Theo Marsh,Juniper Cole,Walt Hagerty,Priya Raman,Mateo Luna,Sol Beckett,Ines Duarte,Hank Tolliver,Mika Sato,Dot Fairley,Cash Renner,Ada Kowal,Ruben Ojeda,Faye Lindqvist,Otis Grange,Bea Whitlock,Kenji Mori,Lena Strand,Gus Pruitt,Tamsin Reed,Ivo Petrov,Rosa Quill'.split(
      ',',
    ),
};
const ME = -1,
  parText = v => (v == 0 ? 'E' : v > 0 ? '+' + v : '−' + -v),
  ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'),
  golfer = i => (i == ME ? 'You' : TOUR.field[i]),
  tourKey = (t, e) => t + '.' + e,
  eventDone = (t, e) => save.tour[tourKey(t, e)],
  seasonOf = e => (e / 9) | 0,
  // a new season opens with its course, and the last one after both finals
  seasonOpen = (t, s) =>
    !s || s == 4 || (s == 3 ? !!eventDone(t, 17) : s == 1 ? !!save.farm : !!(eventDone(t, 8) && eventDone(t, 17))),
  seasonShut = s =>
    s == 3
      ? 'Finish the season 2 final to open it'
      : s == 1
        ? `Opens with Harvest, at level ${LEVELS.farm}`
        : 'Finish the first two finals to open it',
  titleKey = (t, s) => (s ? `${t}.${s}` : `${t}`),
  eventOpen = (t, e) => (e % 9 ? !!eventDone(t, e - 1) : seasonOpen(t, seasonOf(e))),
  inEvent = () => !!(round && round.tour);

// ===== the field =====
const holeRel = (rnd, id, par, mu) => {
  const g = (rnd() + rnd() + rnd() - 1.5) * 2;
  return clamp(Math.round(mu + ((id - 11) / 11) * 0.3 + 0.71 * g + (par == 5 ? -0.15 : 0)), par == 3 ? -1 : -2, 3);
};
// every golfer's three scores against par, and how far ahead of you or behind you they are playing
function fieldFor(t, e, seed) {
  const r = seededRandom(seed * 131 + t * 17 + e),
    ev = TOUR.events[e],
    mu = TOUR.tiers[t].mu + (ev.hard || 0);
  r();
  return TOUR.field.map((n, id) => ({
    id,
    s: ev.h.map(h => holeRel(r, id, W.HOLES[h].par, mu + courseMu(h))),
    lag: ((r() * 3) | 0) - 1,
  }));
}
// the farm plays harder than its par, and the short par 4s at home play easier
const foeNames = L => (L.length > 3 ? `${L.length} others` : names(L.map(golfer)));
const courseMu = h => (h > 62 ? -0.3 : h > 17 && h < 27 ? 0.12 : 0);
const sumOf = a => a.reduce((x, y) => x + y, 0);
// the board once you have finished some holes. Places are shared, as they are on a real one
function boardAt(t, e, seed, mine) {
  const j = mine.length,
    all = j >= 3,
    R = fieldFor(t, e, seed).map(g => {
      const thru = all ? 3 : clamp(j + g.lag, 0, 3);
      return { id: g.id, thru, tot: sumOf(g.s.slice(0, thru)) };
    });
  R.push({ id: ME, thru: Math.min(3, j), tot: sumOf(mine) });
  R.sort((a, b) => a.tot - b.tot || b.thru - a.thru || a.id - b.id);
  for (const r of R) r.p = 1 + R.filter(q => q.tot < r.tot).length;
  return R;
}
const myScores = () => round.sc.slice(0, 3).map((n, i) => n - W.HOLES[round.list[i]].par),
  myRow = B => B.find(r => r.id == ME);
// "3rd, 2 behind Nora Vance"
function standing(B) {
  const me = myRow(B),
    tied = B.filter(r => r.tot == me.tot).length > 1,
    lead = B.find(r => r.id != ME),
    gap = me.tot - lead.tot;
  if (gap < 0) return `You lead by ${-gap}`;
  if (gap == 0) return `Tied for the lead with ${golfer(lead.id)}`;
  return `${tied ? 'Tied for ' : ''}${ordinal(me.p)}, ${gap} behind ${golfer(lead.id)}`;
}
// the rows worth showing: the leaders, and the golfers either side of you
function boardRows(B, top, near) {
  const m = B.indexOf(myRow(B)),
    keep = new Set();
  for (let i = 0; i < Math.min(top, B.length); i++) keep.add(i);
  for (let i = Math.max(0, m - near); i <= Math.min(B.length - 1, m + near); i++) keep.add(i);
  return [...keep].sort((a, b) => a - b);
}
function boardHTML(B, top = 4, near = 1) {
  let last = -1,
    g = round && round.tour ? guestRow(round.tour.t, round.tour.e, myRow(B).thru) : null;
  // a friend slots in by score, above the first row they are ahead of
  const slot = r => {
    if (!g || (r && r.tot <= g.v)) return '';
    const h = g.html;
    g = null;
    return h;
  };
  return `<div class="bd">${boardRows(B, top, near)
    .map(i => {
      const r = B[i],
        cut = i > last + 1;
      last = i;
      return `${slot(r)}<div data-id="${r.id}" class="${r.id == ME ? 'me' : ''}${cut ? ' cut' : ''}"><i>${r.p}</i><b>${golfer(r.id)}</b><small>${r.thru >= 3 ? 'Done' : r.thru ? `After ${r.thru}` : 'Yet to start'}</small><em class="${r.tot < 0 ? 'rd' : ''}">${parText(r.tot)}</em></div>`;
    })
    .join('')}${slot()}</div>`;
}
// rows slide from where they were one hole ago
function boardMove(el, was, now) {
  if (lessMotion.matches || !was) return;
  const at = B => new Map(B.map((r, i) => [r.id, i])),
    a = at(was),
    b = at(now);
  [...el.querySelectorAll('.bd>div')].forEach((d, i) => {
    const id = +d.dataset.id,
      up = clamp(a.get(id) - b.get(id), -5, 5);
    if (up) {
      d.animate(
        [
          { transform: `translateY(${up * 38}px)`, opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 620,
          delay: 250 + i * 45,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'backwards',
        },
      );
      if (id == ME) d.classList.add(up > 0 ? 'up' : 'dn');
    }
  });
}

// ===== the points race =====
const pointsFor = (p, e) => (TOUR.points[p - 1] || 0) * (TOUR.events[e].final ? 2 : 1);
function raceFor(t, s) {
  const P = new Map([ME, ...TOUR.field.keys()].map(i => [i, 0]));
  let n = 0;
  TOUR.events.forEach((ev, e) => {
    const r = seasonOf(e) == s && eventDone(t, e);
    if (!r) return;
    n++;
    P.set(ME, P.get(ME) + pointsFor(r.p, e));
    for (const g of fieldFor(t, e, r.sd)) {
      const tot = sumOf(g.s);
      P.set(g.id, P.get(g.id) + pointsFor(1 + placesAbove(t, e, r, tot), e));
    }
  });
  const R = [...P].map(([id, pts]) => ({ id, pts })).sort((a, b) => b.pts - a.pts || a.id - b.id);
  for (const r of R) r.p = 1 + R.filter(q => q.pts > r.pts).length;
  return { R, n };
}
const fieldTotals = {};
function placesAbove(t, e, r, tot) {
  const k = [t, e, r.sd].join(),
    F = fieldTotals[k] || (fieldTotals[k] = fieldFor(t, e, r.sd).map(g => sumOf(g.s)));
  return F.filter(x => x < tot).length + (r.s < tot || (r.s == tot && r.p == 1) ? 1 : 0);
}

// ===== playing an event =====
function startEvent(t, e) {
  $('balS').hidden = true;
  const sd = ((Math.random() * 1e6) | 0) + 1;
  round = {
    tour: { t, e, sd, po: null },
    list: [...TOUR.events[e].h],
    sc: [],
    at: [],
    bk: (save.sl[save.bk] | 0) > 0 ? save.bk : 'std',
  };
  pendingWins = [];
  eventHole(0);
}
function eventHole(j, k) {
  const { t, e, sd } = round.tour,
    ev = TOUR.events[e],
    r = seededRandom(sd * 7 + j * 101);
  r();
  W.load(round.list[j]);
  newHole({
    sky: ev.rain ? 4 : 0,
    pi: (r() * W.PINS.length) | 0,
    wa: r() * 6.283,
    ws: ev.ws * (0.75 + 0.35 * r()) * [0.6, 0.85, 1][t],
  });
  if (ev.fast) hole.fast = ev.fast;
  sizeCup();
  if (!k) return intro();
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
  if (k.in) backInCup();
}
function resumeEvent() {
  const q = save.trn;
  round = { ...JSON.parse(JSON.stringify(q.RD)), at: [] };
  pendingWins = [];
  eventHole(round.sc.length, q.next != null ? null : q);
}
const saveEvent = o => {
  const RD = JSON.parse(JSON.stringify(round));
  save.trn = { next: round.sc.length, RD, ...o };
};
const eventIntro = () => {
  const j = round.sc.length;
  return `${TOUR.events[round.tour.e].n}${round.tour.po ? ', playoff' : j ? `. ${standing(boardAt(round.tour.t, round.tour.e, round.tour.sd, myScores()))}` : `, hole 1 of 3`}`;
};
// the pause sheet
const eventPlace = () =>
  round.sc.length ? ordinal(myRow(boardAt(round.tour.t, round.tour.e, round.tour.sd, myScores())).p) : '-';
const eventBrief = () => {
  const { t, e, sd, po } = round.tour,
    ev = TOUR.events[e];
  return `<div class="brief"><b>${ev.n}</b><p>${po ? `Playoff against ${foeNames(po.foes)}. Lowest score wins.` : ev.d}</p></div>${po ? '' : boardHTML(boardAt(t, e, sd, myScores()), 3, 0)}`;
};

// a hole of an event is finished: move the board, then the next hole, a playoff or the prize giving
function eventStep() {
  const T = round.tour,
    { t, e, sd } = T,
    n = hole.n,
    par = W.par,
    d = n - par,
    before = round.sc.length ? boardAt(t, e, sd, myScores()) : null;
  round.sc.push(n);
  save.holes++;
  holeCounts(n, d, ball.st != 'in');
  if (T.po) return playoffStep(n, d);
  const mine = myScores(),
    B = boardAt(t, e, sd, mine),
    me = myRow(B),
    more = mine.length < 3;
  if (!more) {
    const foes = B.filter(r => r.id != ME && r.tot == me.tot).map(r => r.id);
    if (me.p > 1) return finishEvent(me.p, B, before);
    if (!foes.length) return finishEvent(1, B, before);
    T.po = { foes, n: 0 };
    round.list.push(round.list[2]);
  }
  saveEvent();
  saveGame();
  W.prep(round.list[round.sc.length]);
  eventPanel(
    more ? (n == 1 ? 'Ace!' : ball.st != 'in' ? 'Picked up' : scoreName(d)) : 'Playoff!',
    more ? `${standing(B)}.` : `You and ${foeNames(T.po.foes)} finished level. Lowest score on ${W.def.name} wins it.`,
    boardHTML(B),
    more ? `On to ${W.HOLES[round.list[round.sc.length]].name}` : 'Play it off',
    d < 0 || !more,
  );
  boardMove($('eL'), before, B);
  SND.coin();
}
function playoffStep(n, d) {
  const { t, e, sd, po } = round.tour,
    r = seededRandom(sd * 13 + ++po.n * 977);
  r();
  const L = po.foes.map(id => ({ id, d: holeRel(r, id, W.par, TOUR.tiers[t].mu + courseMu(W.n)) })),
    best = Math.min(d, ...L.map(q => q.d)),
    B = boardAt(t, e, sd, myScores());
  if (d > best)
    return finishEvent(
      2,
      B,
      null,
      `${golfer(L.find(q => q.d == best).id)} won the playoff with a ${scoreName(best).toLowerCase()}.`,
    );
  po.foes = L.filter(q => q.d == best).map(q => q.id);
  if (!po.foes.length) return finishEvent(1, B, null, `You won the playoff with a ${scoreName(d).toLowerCase()}.`);
  round.list.push(round.list[2]);
  saveEvent();
  saveGame();
  eventPanel(
    'Still level',
    `You and ${foeNames(po.foes)} both made ${scoreName(d).toLowerCase()}. Go again.`,
    '',
    'Play it again',
    false,
  );
}
function eventPanel(title, sub, body, next, red) {
  mode = 'end';
  show('end');
  $('eT').className = red ? 'red' : '';
  $('eT').textContent = title;
  $('eS').textContent = sub;
  $('eL').innerHTML = body + gainRows();
  $('eL').scrollTop = $('end').scrollTop = 0;
  $('eC').classList.remove('coin');
  $('eC').textContent = TOUR.events[round.tour.e].n + ', ' + TOUR.tiers[round.tour.t].n;
  $('eM').innerHTML = '';
  $('again').textContent = next;
  $('eSl').textContent = 'Tour';
  // on a short screen your own row has to be the one you see
  const L = $('eL'),
    me = L.querySelector('.bd .me');
  if (me && !L.querySelector('.tro')) L.scrollTop = me.offsetTop + me.offsetHeight + 40 - L.offsetTop - L.clientHeight;
}
function finishEvent(p, B, before, note) {
  const { t, e, sd } = round.tour,
    T = TOUR.tiers[t],
    ev = TOUR.events[e],
    k = tourKey(t, e),
    was = save.tour[k],
    s = sumOf(myScores()),
    first = p == 1 && !(was && was.w),
    better = !was || p < was.p || (p == was.p && s < was.s),
    coins_ = Math.round((T.purse * (ev.final ? 2 : 1) * (TOUR.share[p - 1] || 0.1)) / 5) * 5;
  save.tour = { ...save.tour, [k]: { ...(better ? { p, s, sd } : was), w: p == 1 || (was && was.w) ? 1 : 0 } };
  save.trn = null;
  save.coins += coins_;
  const won = first ? eventPrize(t, e) : null;
  if (won) winPrize(won);
  addXp(p == 1 ? 250 : p < 4 ? 170 : 110);
  tally('tour');
  const sn = seasonOf(e),
    race = raceFor(t, sn),
    title = race.n == 9 && race.R.find(r => r.id == ME).p == 1 && !save.title[titleKey(t, sn)];
  if (title) {
    save.title = { ...save.title, [titleKey(t, sn)]: 1 };
    save.coins += T.purse * 3;
  }
  const goals = [...pendingWins, ...checkGoals()],
    G_ = guestAt(t, e);
  pendingWins = [];
  if (G_) noteResult(G_.nm, `e${t}.${e}.${G_.sd}`, s, sumOf(G_.s));
  saveGame();
  round.over = 1;
  const nx = e < TOUR.events.length - 1 && eventOpen(t, e + 1) ? e + 1 : null;
  eventPanel(
    p == 1 ? 'You win!' : ordinal(p),
    `${note ? note + ' ' : ''}${parText(s) == 'E' ? 'Even par' : `${Math.abs(s)} ${s < 0 ? 'under' : 'over'} par`}${p > 1 && !note ? `. ${golfer(B[0].id == ME ? B[1].id : B[0].id)} won at ${parText(B.find(r => r.id != ME).tot)}` : ''}. Worth ${pointsFor(p, e)} points.${guestLine(t, e, s)}`,
    (title
      ? `<div class="tro big"><img src="${TROPHY.pic(renderer, 9, t)}" alt=""><b>${seasonName(sn)} champion on ${T.n}</b><small>${(T.purse * 3).toLocaleString('en-US')} coins on top</small></div>`
      : '') +
      (first
        ? `<div class="tro"><img src="${TROPHY.pic(renderer, e % 9, t)}" alt=""><b>${ev.n} trophy</b><small>On your shelf</small></div>` +
          prizeRow(won) +
          (seasonOf(e) == 3 && won[0] != 'F' ? prizeRow(`F.${e % 9}`) : '')
        : '') +
      prizes(goals) +
      boardHTML(B),
    nx != null ? `Next: ${TOUR.events[nx].n}` : 'Back to the tour',
    p == 1,
  );
  round.nx = nx;
  friendButton();
  $('eC').classList.add('coin');
  $('eC').textContent = `${coins_.toLocaleString('en-US')} coins earned. ${spinText()}`;
  $('eM').innerHTML = save.spins ? spinMeter() : '';
  if (p == 1) {
    SND.win(3);
    buzz(40);
    if (!lessMotion.matches) for (let i = 0; i < 14; i++) fireworks.push(0.2 + i * 0.35);
  } else {
    SND.coin();
    boardMove($('eL'), before, B);
  }
}

// ===== prizes =====
const TOUR_LOOKS = {
  copper: { ball: 'copper', cover: 'badger', bag: 'copper', trail: 'copper' },
  silver: { ball: 'silver', cover: 'wolf', bag: 'silver', trail: 'silver' },
  goldcrest: { ball: 'champ', cover: 'raven', bag: 'champ', trail: 'champ' },
  cider: { ball: 'cider', cover: 'hedgehog', bag: 'cider', trail: 'cider' },
  moonlit: { ball: 'moonlit', cover: 'snowy', bag: 'moonlit', trail: 'moonlit' },
  hallow: { ball: 'hallow', cover: 'wraith', bag: 'hallow', trail: 'hallow' },
};
const SEASON2 = ['cider', 'moonlit', 'hallow'],
  SEASON4 = ['cabin', 'aurora', 'glacier'],
  // the last five events of season 4 win the set, club by club
  SEASON4_CLUBS = ['putter', 'wedge', 'iron', 'wood', 'driver'],
  // season 3 pays in coins, with a look for the third, sixth and last events
  SEASON3 = [
    { 2: 'ball.brick', 5: 'P.g.brick', 8: 'P.b.brick' },
    { 2: 'ball.steel', 5: 'P.s.steel', 8: 'P.b.steel' },
    { 2: 'ball.crown', 5: 'P.h.crown', 8: 'P.b.crown' },
  ];
// the home season does the same
const HOME_LOOKS = [
  { 2: 'P.g.acorn', 5: 'P.c.bluebird', 8: 'P.b.picnic' },
  { 2: 'P.s.redwood', 5: 'P.c.turkey', 8: 'P.b.dusk' },
  { 2: 'P.h.sundown', 5: 'P.c.bobcat', 8: 'P.b.member' },
];
const seasonName = s => (s == 4 ? 'Home season' : `Season ${s + 1}`);
// a prize as text: "C.putter.copper", "P.c.wolf", "ball.silver"
function eventPrize(t, e) {
  const s = seasonOf(e);
  if (s == 3) return e % 9 < 4 ? `F.${e % 9}` : `C.${SEASON4_CLUBS[(e % 9) - 4]}.${SEASON4[t]}`;
  if (s == 2 || s == 4) return (s == 4 ? HOME_LOOKS : SEASON3)[t][e % 9] || `coins.${TOUR.tiers[t].purse * 2}`;
  const l = s ? SEASON2[t] : TOUR.tiers[t].line,
    k = TOUR.prizes[e % 9];
  return SLOTS[k] ? `C.${k}.${l}` : k == 'cover' || k == 'bag' ? `P.${k[0]}.${TOUR_LOOKS[l][k]}` : `${k}.${TOUR_LOOKS[l][k]}`;
}
function winPrize(p) {
  const [a, b, c] = p.split('.');
  if (a == 'F') return; // the win itself opens the holes
  if (a == 'coins') save.coins += +b;
  else if (a == 'C') save.own = { ...save.own, [b + '.' + c]: { lv: 1, n: 0 } };
  else save.pt = { ...save.pt, [a == 'P' ? b + '.' + c : p]: 1 };
}
const hasPrize = p => {
  const [a, b, c] = p.split('.');
  if (a == 'coins' || a == 'F') return false;
  return a == 'C' ? !!save.own[b + '.' + c] : a != 'P' ? owned(a, b) : !!save.pt[b + '.' + c];
};
function prizeText(p) {
  const [a, b, c] = p.split('.');
  if (a == 'F')
    return {
      n: 'Three Flip Side holes',
      pic: `<img class="holep" src="img/h${picOf(FLIP_SETS[b][0] + 36)}.webp" alt="">`,
      sub: FLIP_SETS[b].map(h => W.HOLES[h + 36].name).join(', '),
    };
  if (a == 'coins')
    return {
      n: `${(+b).toLocaleString('en-US')} coins`,
      pic: '<span class="coin purse"></span>',
      sub: "A winner's purse on top of the prize money",
    };
  if (a == 'C') return { n: `${LINES[c].n} ${SLOTS[b].toLowerCase()}`, pic: clubPic(b, c), sub: statText(b, c, 1) };
  if (a == 'P')
    return { n: `${PARTS[b][c].n} ${PARTS.KIND[b]}`, pic: `<img src="${prizePic(b, c)}" alt="">`, sub: 'For your bag' };
  return {
    n: `${(a == 'ball' ? BALLS : TRAILS)[b][0]} ${LOOK_WORD[a]}`,
    pic: swatch(a, b),
    sub: a == 'ball' ? 'A new look for your ball' : 'A new streak behind your ball',
  };
}
const prizeRow = p => {
  const q = prizeText(p),
    a = p[0];
  return `<div class="ln win">${q.pic}<span><b>${q.n}</b><br>${a == 'c' ? "Winner's purse" : a == 'F' ? `${q.sub}. Play them any time from Round setup` : 'Only on the tour'}</span>${a == 'c' || a == 'F' ? '' : winButtons(p)}</div>`;
};
// where a tour part comes from, for the workshop
const tourFrom = p => {
  for (let t = 0; t < 3; t++)
    for (let e = 0; e < TOUR.events.length; e++)
      if (eventPrize(t, e) == 'P.' + p || eventPrize(t, e) == p)
        return `Tour on ${TOUR.tiers[t].n}<br>${seasonName(seasonOf(e)).toLowerCase()}, event ${(e % 9) + 1}`;
  return '';
};

// ===== the tour screen: events, standings and the trophy shelf =====
let tourTier = null,
  tourSeason = null,
  tourView = 'events',
  openEvent = 0;
const nextEvent = t => TOUR.events.findIndex((ev, e) => eventOpen(t, e) && !eventDone(t, e));
function tourScreen(t, view) {
  if (t != null) tourTier = t;
  if (tourTier == null) tourTier = save.trn ? save.trn.RD.tour.t : ['casual', 'club', 'tour'].indexOf(save.dif);
  if (view) tourView = view;
  t = tourTier;
  if (tourSeason == null) {
    const e = save.trn ? save.trn.RD.tour.e : nextEvent(t);
    tourSeason = e < 0 ? 0 : seasonOf(e);
  }
  show('tour');
  mode = 'tour';
  round = null;
  bagFrom = null;
  $('tuS').hidden = true;
  choices('tuT', Object.fromEntries(TOUR.tiers.map((q, i) => [i, q.n])), t, k => tourScreen(+k));
  choices('tuY', Object.fromEntries(TOUR.seasons.map((n, i) => [i, n])), tourSeason, k => {
    tourSeason = +k;
    tourScreen();
  });
  choices('tuV', { events: 'Events', race: 'Standings', shelf: 'Trophies' }, tourView, k => tourScreen(null, k));
  $('tuL').innerHTML = { events: tourEvents, race: tourRace, shelf: tourShelf }[tourView](t);
}
const wonCount = (t, s) => TOUR.events.filter((ev, e) => seasonOf(e) == s && eventDone(t, e)?.w).length;
function tourEvents(t) {
  const T = TOUR.tiers[t],
    s = tourSeason,
    { R, n } = raceFor(t, s),
    me = R.find(r => r.id == ME),
    nx = nextEvent(t);
  return (
    `<p class="tuN"><b>${n ? `${ordinal(me.p)} in the season, ${me.pts} points` : seasonOpen(t, s) ? 'New season' : 'Not open yet'}</b>${seasonOpen(t, s) ? T.d : seasonShut(s) + '.'}</p>` +
    TOUR.events
      .map((ev, e) => {
        if (seasonOf(e) != s) return '';
        const r = eventDone(t, e),
          op = eventOpen(t, e),
          on = save.trn && save.trn.RD.tour.t == t && save.trn.RD.tour.e == e;
        return `<button class="frame evt${op ? '' : ' shut'}${e == nx || on ? ' nx' : ''}" data-e="${e}" style="background-image:url(img/h${picOf(ev.h[0])}.webp)"${op ? '' : ' disabled'}><i>${ev.final ? 'F' : (e % 9) + 1}</i><span><b>${ev.n}</b>${on ? 'Playing now' : op ? (r ? `${ordinal(r.p)} at ${parText(r.s)}` : ev.h.map(h => W.HOLES[h].name).join(', ')) : e % 9 ? `Finish ${TOUR.events[e - 1].n} first` : seasonShut(s)}</span>${r && r.w ? `<img src="${TROPHY.pic(renderer, e % 9, t)}" alt="Won">` : ''}</button>`;
      })
      .join('')
  );
}
function tourRace(t) {
  const s = tourSeason,
    { R, n } = raceFor(t, s),
    m = R.findIndex(r => r.id == ME);
  if (!n)
    return `<p class="tuN"><b>No points yet</b>Finish an event to join the race. Win the season and there's one more trophy.</p>`;
  return (
    `<p class="tuN"><b>${n == 9 ? 'Season finished' : `${n} of 9 events played`}</b>${n == 9 ? (save.title[titleKey(t, s)] ? 'You are the champion.' : 'Replay any event to win back points.') : 'Your best finish in each event counts. The final pays double.'}</p><div class="bd race">` +
    R.map((r, i) =>
      i < 10 || Math.abs(i - m) < 2
        ? `<div class="${r.id == ME ? 'me' : ''}${i > 10 && i == m - 1 ? ' cut' : ''}"><i>${r.p}</i><b>${golfer(r.id)}</b><em>${r.pts}</em></div>`
        : '',
    ).join('') +
    '</div>'
  );
}
function tourShelf(t) {
  const s = tourSeason,
    cell = (e, w, n) =>
      `<div class="${w ? '' : 'no'}"><img src="${TROPHY.pic(renderer, e % 10, t)}" alt=""><span>${n}</span></div>`;
  let h = `<p class="tuN"><b>${wonCount(t, s)} of 9 trophies</b>${save.title[titleKey(t, s)] ? `Season champion on ${TOUR.tiers[t].n}.` : 'Win the points race for the big one.'}</p><div class="shelf one">${cell(9, save.title[titleKey(t, s)], 'Season champion')}</div>`;
  for (let r = 0; r < 3; r++)
    h += `<div class="shelf">${[0, 1, 2].map(i => cell(r * 3 + i, eventDone(t, s * 9 + r * 3 + i)?.w, TOUR.events[s * 9 + r * 3 + i].n)).join('')}</div>`;
  return h;
}
function eventCard(e) {
  const t = tourTier,
    T = TOUR.tiers[t],
    ev = TOUR.events[e],
    r = eventDone(t, e),
    p = eventPrize(t, e),
    q = prizeText(p),
    got = r && r.w,
    c = i => Math.round((T.purse * (ev.final ? 2 : 1) * TOUR.share[i]) / 5) * 5,
    on = save.trn && save.trn.RD.tour.t == t && save.trn.RD.tour.e == e;
  openEvent = e;
  $('tuC').innerHTML =
    `<div class="frame" style="background-image:url(img/h${picOf(ev.h[1])}.webp)"><b>${ev.n}</b><button id="tuX" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 4l15 16M20 5L4 19" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></button></div>` +
    `<p>${ev.d}</p><p class="sm">${ev.h.map(h => W.HOLES[h].name).join(', ')}. Par ${parOf(ev.h)}, ${TEE[T.tee].n.toLowerCase()} tees.${r ? ` Your best is ${ordinal(r.p)}.` : ''}${guestAt(t, e) ? ` ${guestAt(t, e).nm} is playing too, and finished at ${parText(sumOf(guestAt(t, e).s))}.` : ''}</p>` +
    `<div class="fw${got ? ' got' : ''}"><img class="cup" src="${TROPHY.pic(renderer, e % 9, t)}" alt="">${q.pic}<div><small>${got ? 'You won these' : 'First win'}</small><b>${q.n}</b><small>${seasonOf(e) == 3 && p[0] != 'F' ? 'the holes and the trophy' : 'and the trophy'}</small></div></div>` +
    `<div class="pay">${[0, 1, 2].map(i => `<div><b class="coin">${c(i).toLocaleString('en-US')}</b><span>${ordinal(i + 1)}</span></div>`).join('')}</div>` +
    (save.trn && !on ? `<p class="sm">Starting this ends your round at the ${TOUR.events[save.trn.RD.tour.e].n}.</p>` : '');
  $('tuG').textContent = on ? 'Resume' : 'Tee off';
  $('tuR').hidden = !on;
  $('tuS').hidden = false;
  $('tuX').onclick = () => {
    $('tuS').hidden = true;
  };
}
// your ball comes with you
function enterEvent() {
  const t = tourTier,
    e = openEvent,
    f = () => startEvent(t, e);
  if (stock().length < 2 || save.holes < 3) return wipeTo(f);
  ballPicker(f);
}
$('tuL').onclick = ev => {
  const b = ev.target.closest('[data-e]');
  if (b && !b.disabled) eventCard(+b.dataset.e);
};
$('tuS').onclick = e => {
  if (e.target == $('tuS')) $('tuS').hidden = true;
};
$('tuG').onclick = () => {
  getAudio();
  SND.tick();
  const q = save.trn && save.trn.RD.tour;
  if (q && q.t == tourTier && q.e == openEvent) wipeTo(resumeEvent);
  else enterEvent();
};
$('tuR').onclick = () => {
  getAudio();
  enterEvent();
};
// the button on an event's result
function eventNext() {
  if (!round.over) return wipeTo(() => eventHole(round.sc.length));
  const { t } = round.tour,
    nx = round.nx;
  wipeTo(() => {
    if (nx != null) tourSeason = seasonOf(nx);
    tourScreen(t, 'events');
    if (nx != null) eventCard(nx);
  }, true);
}
