// Driftwood: the bag. Pick a kind of club and it fills the screen; the workshop works the same way.
'use strict';

let bagT = null, // which page: nothing is the front, then clubs, balls or shop
  bagSlot = 'driver', // the kind of club on show
  shopClub = 'all',
  shopPart = 'f',
  shopLook = null, // a part you are only looking at
  bagSeek = null, // a club to bring into view
  bagFrom = null; // the screen Done goes back to
const spare = (k, l) => {
  const o = save.own[k + '.' + l];
  return o && !COST[LINES[l].r][o.lv - 1] ? Math.max(0, o.n - (o.t | 0)) : 0;
};
// a sleeve of three, painted: the box in the type's colour with its mark on the front
const sleevePics = {};
function sleeve(k) {
  if (k == 'std') return ballPic(save.ball);
  if (sleevePics[k]) return sleevePics[k];
  const c = document.createElement('canvas');
  c.width = c.height = 168;
  const x = c.getContext('2d'),
    K = KIND[k];
  let r = 7;
  const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  x.translate(84, 84);
  x.rotate(-0.09);
  for (const X of [-44, 0, 44]) {
    const g = x.createRadialGradient(X - 9, -52, 3, X, -42, 27);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.6, '#ece9df');
    g.addColorStop(1, '#9fa8a4');
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, -42, 25, 0, 7);
    x.fill();
    x.fillStyle = '#0b232418';
    for (let i = 0; i < 16; i++) {
      x.beginPath();
      x.arc(X + ((i % 4) - 1.5) * 10, -58 + ((i / 4) | 0) * 9, 2, 0, 7);
      x.fill();
    }
  }
  x.save();
  x.beginPath();
  x.moveTo(-74, -32);
  x.lineTo(74, -35);
  x.lineTo(71, 62);
  x.lineTo(-72, 64);
  x.closePath();
  x.fillStyle = K.t;
  x.fill();
  x.clip();
  for (let i = 0; i < 70; i++) {
    x.fillStyle = R() < 0.5 ? '#ffffff1c' : '#0b232416';
    x.fillRect(-80 + R() * 30, -36 + R() * 100, 60 + R() * 110, 2 + R() * 4);
  }
  const g = x.createLinearGradient(-74, 0, 74, 0);
  g.addColorStop(0, '#ffffff30');
  g.addColorStop(0.5, '#ffffff00');
  g.addColorStop(1, '#0b232450');
  x.fillStyle = g;
  x.fillRect(-80, -40, 160, 110);
  x.restore();
  x.strokeStyle = x.fillStyle = '#fff8e2';
  x.lineWidth = 9;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  const L = P => {
    x.beginPath();
    P.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
    x.stroke();
  };
  if (k == 'dist')
    for (const X of [-26, 0, 26])
      L([
        [X - 10, -8],
        [X + 10, 15],
        [X - 10, 38],
      ]);
  if (k == 'tour') {
    x.beginPath();
    for (let a = 0; a < 15; a += 0.2) x.lineTo(Math.cos(a) * a * 2, 15 + Math.sin(a) * a * 2);
    x.lineWidth = 7;
    x.stroke();
  }
  if (k == 'soft') {
    x.beginPath();
    x.arc(0, 15, 27, 0, 7);
    x.stroke();
    x.beginPath();
    x.arc(0, 15, 11, 0, 7);
    x.fill();
  }
  if (k == 'wind')
    for (const Y of [-7, 15, 37]) {
      x.beginPath();
      x.moveTo(-42, Y);
      x.bezierCurveTo(-18, Y - 17, 10, Y + 17, 42, Y - 3);
      x.stroke();
    }
  return (sleevePics[k] = c.toDataURL());
}
function ballShop() {
  return (
    `<p class="coin bal">${coins()}</p>` +
    Object.keys(KIND)
      .filter(k => k != 'std')
      .map(k => {
        const K = KIND[k],
          can = save.coins >= K.c;
        return `<div class="card bs"><img src="${sleeve(k)}" alt=""><div><b>${K.n}</b> <small>${leftText(k)}</small></div><button class="eq" data-s="${k}" ${can ? '' : 'disabled'} aria-label="Buy three ${K.n} balls for ${K.c} coins">3 for<i class="coin">${K.c}</i></button><div class="st">${K.d}</div></div>`;
      })
      .join('') +
    `<p class="odds">You choose which kind to play when you tee off. A ball is only used up when you lose it in the water or out of bounds.</p>`
  );
}
const farFrom = p => {
  const i = LEVELS.prize.indexOf(p),
    j = WEEK_PRIZES.indexOf(p);
  return i >= 0 ? `Level ${i + 2}` : j >= 0 ? 'The weekly list' : '';
};
const prizeFrom = p => {
  if (farFrom('P.' + p)) return farFrom('P.' + p);
  const i = CHALLENGES.findIndex(c => c.a == p || c.b == p);
  if (i < 0) return tourFrom(p);
  return `Trail challenge<br>${trailPos(i) + 1}`;
};

const canUpgrade = (k, l) => {
    const o = save.own[k + '.' + l],
      c = o && COST[LINES[l].r][o.lv - 1];
    return !!c && o.n >= c;
  },
  tapDot = '<u class="dot"></u>';
const SHOP = {
  f: 'Stiffness',
  ball: 'Ball design',
  trail: 'Ball streaks',
  b: 'Bags',
  c: 'Headcovers',
  g: 'Grips',
  s: 'Shaft colors',
  h: 'Club heads',
};
function bagScreen() {
  mode = 'bag';
  show('bag');
  $('bagH').textContent = !bagT
    ? 'Your bag'
    : bagT == 'clubs'
      ? 'Clubs'
      : bagT == 'balls'
        ? 'Special balls'
        : bagT == 'kits'
          ? 'Saved setups'
          : 'gsh'.includes(shopPart)
            ? 'Club looks'
            : SHOP[shopPart];
  $('bgX').hidden = !bagT;
  $('bag').classList.toggle('front', !bagT);
  $('bagL').innerHTML = !bagT ? bagFront() : { clubs: clubBay, balls: ballShop, shop: workshop, kits: kitPage }[bagT]();
  if (bagSeek) {
    const r = bagT == 'clubs' && $('bagL').querySelector(`[data-row="${bagSeek}"]`);
    bagSeek = null;
    if (r) {
      r.classList.add('seek');
      $('bag').scrollTop = Math.max(0, r.getBoundingClientRect().top + $('bag').scrollTop - VH * 0.36);
    }
  }
}
// ===== clubs: five kinds along the top, and every club of the one you tap in a list with its numbers =====
const statNames = k => (k == 'putter' ? ['Forgiveness'] : ['Distance', 'Spin', 'Forgiveness']);
function statBars(k, l, lv) {
  const now = Object.fromEntries(statPairs(k, lineOf(k), save.own[k + '.' + lineOf(k)]?.lv || 1)),
    me = Object.fromEntries(statPairs(k, l, lv)),
    at = v => ((clamp(v, -5, 14) + 5) / 19) * 100;
  return `<div class="bars">${statNames(k)
    .map(n => {
      const v = me[n] || 0,
        d = Math.round((v - (now[n] || 0)) * 10) / 10,
        a = Math.min(at(0), at(v)),
        b = Math.max(at(0), at(v));
      return `<div><span>${n}</span><i><em class="${v < 0 ? 'neg' : ''}" style="left:${a}%;width:${Math.max(1.5, b - a)}%"></em></i><b>${v ? signed(v) : '0'}</b><small class="${d > 0 ? 'gain' : d < 0 ? 'loss' : ''}">${l == lineOf(k) || !d ? '' : signed(d)}</small></div>`;
    })
    .join('')}</div>`;
}
const lineTier = l => TOUR.tiers[TOUR.tiers.findIndex((t, i) => t.line == l || SEASON2[i] == l || SEASON4[i] == l)],
  lineSeason = l => (SEASON4.includes(l) ? 4 : SEASON2.includes(l) ? 2 : 1);
// what you have of a club, in a few words
function clubState(k, l) {
  const L = LINES[l],
    o = save.own[k + '.' + l],
    c = o && COST[L.r][o.lv - 1];
  return l == 'starter'
    ? 'Always yours'
    : !o
      ? L.r > 3
        ? `Win it on the tour on ${lineTier(l).n}, season ${lineSeason(l)}`
        : 'Win it in the slots'
      : L.r > 3
        ? 'Won on the tour'
        : c
          ? o.n >= c
            ? `Level ${o.lv}, ready for level ${o.lv + 1}`
            : `Level ${o.lv}, ${o.n} of ${c} copies for level ${o.lv + 1}`
          : `Level ${o.lv}, maxed out`;
}
function clubRow(k, l) {
  const L = LINES[l],
    cur = l == lineOf(k),
    o = l == 'starter' ? { lv: 1, n: 0 } : save.own[k + '.' + l],
    c = o && COST[L.r][o.lv - 1],
    sp = spare(k, l),
    up = canUpgrade(k, l),
    me = Object.fromEntries(statPairs(k, l, o ? o.lv : 1));
  return (
    `<div class="clb${cur ? ' on' : ''}${o ? '' : ' no'}" data-row="${l}"><div class="cp1">${clubPic(k, l)}${cur ? '<u class="tick"></u>' : ''}</div><div class="cn1"><b>${L.n}</b> <small>${RARITY[L.r]}</small>${CLUBS.shape(k, l) ? `<p class="shp">${CLUBS.shape(k, l)}</p>` : ''}<p>${clubState(k, l)}</p>${c ? `<u class="mt cp"><i style="width:${clamp((o.n / c) * 100, 0, 100)}%"></i></u>` : ''}</div>` +
    statBars(k, l, o ? o.lv : 1) +
    `<div class="act">${
      !o
        ? `<button class="eq2 yes" data-win="${L.r > 3 ? 'tour' : 'slots'}">${L.r > 3 ? 'Go to the tour' : 'Go to the slots'}</button>`
        : (cur ? '<b class="inb">In your bag</b>' : `<button class="eq2 yes" data-e="${k}.${l}">Equip</button>`) +
          (up ? `<button class="side up" data-u="${k}.${l}">Upgrade</button>` : '') +
          (sp
            ? `<button class="side" data-t="${k}.${l}" aria-label="Trade ${sp} spare ${sp == 1 ? 'copy' : 'copies'} for ${sp * TRADE[L.r]} coins">Trade ${sp}<i class="coin">${sp * TRADE[L.r]}</i></button>`
            : '')
    }</div></div>`
  );
}
// the club in your bag first, then what you own, best first, then what you could win
function clubBay() {
  const k = bagSlot,
    cur = lineOf(k),
    has = l => l == 'starter' || !!save.own[k + '.' + l],
    worth = l => sumOf(statPairs(k, l, save.own[k + '.' + l]?.lv || 1).map(q => q[1])),
    rank = l => (l == cur ? 1e4 : has(l) ? 1e3 : 0) + (has(l) ? worth(l) : -LINES[l].r * 10 - worth(l) / 100),
    all = Object.keys(LINES).sort((a, b) => rank(b) - rank(a)),
    own = all.filter(has),
    rest = all.filter(l => !has(l)),
    set = fullSet(),
    near = !set && Object.keys(SETS).find(l => Object.keys(SLOTS).filter(q => lineOf(q) == l).length > 2);
  return (
    `<div class="gen">${Object.keys(SLOTS)
      .map(
        q =>
          `<button data-g="${q}" class="${q == k ? 'on' : ''}" aria-pressed="${q == k}">${clubPic(q, lineOf(q))}<span>${SLOTS[q]}</span>${Object.keys(LINES).some(x => canUpgrade(q, x)) ? tapDot : ''}</button>`,
      )
      .join('')}</div>` +
    (set
      ? `<button class="setl on" data-sets="1"><b>Set bonus on</b>${LINES[set].n}: ${SETS[set].d.toLowerCase()}. <u>See all sets</u></button>`
      : near
        ? `<button class="setl" data-sets="1"><b>${LINES[near].n} set, ${Object.keys(SLOTS).filter(q => lineOf(q) == near).length} of 5</b> All five: ${SETS[near].d.toLowerCase()}. <u>See all sets</u></button>`
        : '') +
    `<div class="clbs">${own.map(l => clubRow(k, l)).join('')}${rest.length ? `<h3>Still to win</h3>${rest.map(l => clubRow(k, l)).join('')}` : ''}</div>`
  );
}
// ===== the front page: your bag, then what changes how you play, then what only changes how it looks =====
function bagFront() {
  const set = fullSet(),
    F = fitOf('driver'),
    kinds = stock().filter(k => k != 'std'),
    up = Object.keys(SLOTS).some(k => Object.keys(LINES).some(l => canUpgrade(k, l))),
    mixed = !['wood', 'iron', 'wedge'].every(k => fitOf(k).f == F.f),
    row = (page, pic, t, d) =>
      `<button class="rw" data-page="${page}"><span class="rp">${pic}</span><span class="rt"><b>${t}</b><small>${d}</small></span></button>`,
    tile = (q, pic, t) => `<button data-page="${q}">${pic}<span>${t}</span></button>`;
  return (
    `<img class="bgp" src="${CLUBS.bagPic(renderer, save.bagS, save.cover, wornBy())}" alt="">` +
    `<h3>How you play</h3>` +
    row(
      'clubs',
      clubPic('driver', lineOf('driver')),
      `Clubs${up ? '<i class="nw">Upgrade ready</i>' : ''}`,
      set ? `${LINES[set].n} set bonus on. ${SETS[set].d}` : 'Swap and upgrade your five clubs',
    ) +
    row(
      'balls',
      `<img src="${sleeve('dist')}" alt="">`,
      'Special balls',
      kinds.length
        ? `You have ${kinds.map(k => `${save.sl[k]} ${KIND[k].n}`).join(', ')}`
        : 'Buy balls that fly or roll differently',
    ) +
    row(
      'f',
      `<img src="${PARTS.rodPic('s', F.s)}" alt="">`,
      'Shaft stiffness',
      mixed ? 'Mixed' : `${flexOf('driver').n}. ${flexOf('driver').d.split('.')[0]}`,
    ) +
    row(
      'kits',
      '<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" aria-hidden="true"><path d="M15 14V8h21v24h-7"/><path d="M8 14h21v23H8z" fill="#f2bf4a"/><path d="M13 21h11M13 28h7" stroke-linecap="round"/></svg>',
      'Saved setups',
      Object.values(save.kits).length
        ? Object.values(save.kits)
            .map(q => q.n)
            .join(' and ')
        : 'Keep two bags and switch in one tap',
    ) +
    `<h3>Just for looks</h3><div class="lkg">` +
    tile('ball', swatch('ball', save.ball), 'Ball') +
    tile('trail', swatch('trail', save.trail), 'Streak') +
    tile('b', `<img src="${prizePic('b', save.bagS)}" alt="">`, 'Bag') +
    tile('c', `<img src="${prizePic('c', save.cover)}" alt="">`, 'Covers') +
    tile('g', `<img src="${prizePic('g', F.g)}" alt="">`, 'Club look') +
    '</div>'
  );
}
// ===== two saved setups: the clubs, shafts and looks you have on, kept under a name =====
const kitNow = () =>
    JSON.parse(
      JSON.stringify({ eq: save.eq, fit: save.fit, cover: save.cover, bagS: save.bagS, ball: save.ball, trail: save.trail }),
    ),
  kitOn = q =>
    JSON.stringify(kitNow()) ==
    JSON.stringify({ eq: q.eq, fit: q.fit, cover: q.cover, bagS: q.bagS, ball: q.ball, trail: q.trail });
let kitName = 0; // which one is being named
function kitPage() {
  return (
    `<p class="odds">Save the bag you have now, then switch back to it any time. Clubs, shafts and looks all come with it.</p>` +
    [1, 2]
      .map(i => {
        const q = save.kits[i];
        if (kitName == i || !q)
          return `<div class="kit new"><label class="fld"><span>Setup ${i}</span><input id="kn${i}" maxlength="12" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Name it" value="${q ? q.n : ''}"></label><button class="eq2 yes" data-k="save.${i}">Save my bag here</button>${q ? `<button class="side" data-k="stop.${i}">Cancel</button>` : ''}</div>`;
        const on = kitOn(q),
          l = k => (LINES[q.eq[k]] ? q.eq[k] : 'starter'),
          same = Object.keys(SLOTS).every(k => l(k) == l('driver'));
        return `<div class="kit${on ? ' on' : ''}"><img src="${CLUBS.bagPic(renderer, PARTS.b[q.bagS] ? q.bagS : 'std', PARTS.c[q.cover] ? q.cover : 'std', wornBy())}" alt=""><div><b>${q.n}</b><p>${same ? `Full ${LINES[l('driver')].n} set` : `${LINES[l('driver')].n} driver, ${LINES[l('iron')].n} irons, ${LINES[l('putter')].n} putter`}</p><div class="act">${on ? '<b class="inb">In use</b>' : `<button class="eq2 yes" data-k="use.${i}">Use it</button>`}<button class="side" data-k="name.${i}">Replace</button></div></div></div>`;
      })
      .join('')
  );
}
function kitTap(what, i) {
  if (what == 'save') {
    const e = $('kn' + i);
    save.kits = { ...save.kits, [i]: { n: cleanName(e.value) || `Setup ${i}`, ...kitNow() } };
    kitName = 0;
    SND.win(0);
    buzz(10);
  } else if (what == 'use') {
    const q = JSON.parse(JSON.stringify(save.kits[i]));
    // only what is still yours
    for (const k in SLOTS) {
      save.eq[k] = q.eq[k] == 'starter' || save.own[k + '.' + q.eq[k]] ? q.eq[k] : 'starter';
      const f = q.fit[k] || {},
        ok = p => (PARTS[p][f[p]] && (f[p] == 'std' || save.pt[p + '.' + f[p]]) ? f[p] : 'std');
      save.fit = { ...save.fit, [k]: { g: ok('g'), s: ok('s'), h: ok('h'), f: FLEX[f.f] ? f.f : 1 } };
    }
    if (q.cover == 'std' || save.pt['c.' + q.cover]) save.cover = q.cover;
    if (q.bagS == 'std' || save.pt['b.' + q.bagS]) save.bagS = q.bagS;
    if (owned('ball', q.ball)) save.ball = q.ball;
    if (owned('trail', q.trail)) save.trail = q.trail;
    applyLooks();
    SND.win(1);
    buzz(14);
  } else {
    kitName = what == 'name' ? i : 0;
    SND.tick();
  }
}
// ===== one kind of part. Tap one you own to use it, or one you don't to see how to win it =====
function workshop() {
  const all = shopClub == 'all',
    k0 = all ? 'driver' : shopClub,
    F = fitOf(k0),
    full = ['driver', 'wood', 'iron', 'wedge'];
  const q = shopPart,
    looks = q == 'ball' ? BALLS : q == 'trail' ? TRAILS : PARTS[q],
    has = i => (q == 'ball' || q == 'trail' ? owned(q, i) : i == 'std' || !!save.pt[q + '.' + i]),
    same = Object.keys(SLOTS).every(k => fitOf(k)[q] == F[q]),
    cur =
      q == 'c'
        ? save.cover
        : q == 'b'
          ? save.bagS
          : q == 'ball'
            ? save.ball
            : q == 'trail'
              ? save.trail
              : all && !same
                ? null
                : F[q],
    see = shopLook && looks && looks[shopLook] ? shopLook : cur,
    nameOf = i => (q == 'ball' || q == 'trail' ? looks[i][0] : looks[i].n),
    from = i => {
      if (q != 'ball' && q != 'trail') return prizeFrom(q + '.' + i).replace('<br>', ' ');
      const g = GOALS.find(x => x.t == q && x.v == i);
      return g ? `Goal: ${g.n}` : farFrom(q + '.' + i) || tourFrom(q + '.' + i).replace('<br>', ' ');
    };
  let pic, title, sub, grid;
  if (q == 'f') {
    const mixed = all && !full.every(k => fitOf(k).f == F.f);
    grid =
      `<p class="odds">${mixed ? 'Your clubs are set up differently. Pick one here to match them all.' : 'How much the shaft bends when you swing. If you are not sure, stay on Regular.'}</p>` +
      FLEX.map(
        (x, i) =>
          `<button class="rw fxr${!mixed && F.f == i ? ' on' : ''}" data-f="${i}" aria-pressed="${!mixed && F.f == i}"><span class="rt"><b>${x.n}</b><small>${x.d}</small></span></button>`,
      ).join('');
  } else {
    const i = see ?? 'std',
      f = { ...F, [q]: i };
    pic =
      q == 'ball'
        ? ballPic(i)
        : q == 'trail'
          ? null
          : q == 'c'
            ? CLUBS.bagPic(renderer, save.bagS, i, wornBy())
            : q == 'b'
              ? CLUBS.bagPic(renderer, i, save.cover, wornBy())
              : CLUBS.fullPic(renderer, k0, lineOf(k0), f);
    title = see == null ? 'Mixed' : nameOf(i);
    sub =
      see == null
        ? 'Each club has its own. Pick one to match them all.'
        : i == cur
          ? 'In use'
          : has(i)
            ? 'Yours'
            : `Win it: ${from(i)}`;
    const own = Object.keys(looks).filter(has),
      rest = Object.keys(looks).filter(i => !has(i)),
      tile = i =>
        `<button data-p="${q}.${i}" class="${i == see ? 'on' : ''}${has(i) ? '' : ' no'}" aria-pressed="${i == cur}" aria-label="${nameOf(i)}${has(i) ? '' : ', not won yet'}">${q == 'ball' || q == 'trail' ? swatch(q, i) : `<img src="${prizePic(q, i, k0)}" alt="">`}${i == cur ? '<u class="tick"></u>' : ''}</button>`;
    grid =
      `<h3>Yours</h3><div class="tiles">${own.map(tile).join('')}</div>` +
      (rest.length
        ? `<h3>Still to win</h3><p class="odds">Tap one to see how.</p><div class="tiles">${rest.map(tile).join('')}</div>`
        : '');
  }
  const who = 'sghf'.includes(q)
    ? `<div class="who">${Object.entries({ all: 'All', ...SLOTS })
        .filter(([k]) => !(q == 'f' && k == 'putter'))
        .map(
          ([k, v]) =>
            `<button data-who="${k}" class="${k == shopClub ? 'on' : ''}" aria-pressed="${k == shopClub}">${v}</button>`,
        )
        .join('')}</div>`
    : '';
  if (q == 'f') return who + grid;
  const parts = 'gsh'.includes(q)
    ? `<div class="pts" style="--n:3">${['g', 's', 'h'].map(t => `<button data-q="${t}" class="${t == q ? 'on' : ''}" aria-pressed="${t == q}">${{ g: 'Grip', s: 'Shaft', h: 'Head' }[t]}</button>`).join('')}</div>`
    : '';
  return (
    parts +
    `<div class="look big${q == 'ball' ? ' rnd' : 'sgh'.includes(q) ? ' cl' : ''}">${pic ? `<img src="${pic}" alt="">` : swatch('trail', see)}<div><b>${title}</b></div></div><p class="lst">${sub}</p>` +
    who +
    grid
  );
}
$('bagL').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const D = b.dataset,
    redo = () => {
      const y = $('bag').scrollTop;
      saveGame();
      bagScreen();
      $('bag').scrollTop = y;
    };
  if (D.k) {
    const [w, i] = D.k.split('.');
    kitTap(w, +i);
    return redo();
  }
  // what is on show
  if (D.sets) return wipeTo(() => progScreen('sets'), true);
  if (D.page) {
    SND.tick();
    if (SHOP[D.page]) ((bagT = 'shop'), (shopPart = D.page));
    else bagT = D.page;
    shopClub = 'all';
    shopLook = null;
    bagScreen();
    $('bag').scrollTop = 0;
    return;
  }
  if (D.g || D.who || D.q) {
    if (D.g) {
      bagSlot = D.g;
      SND.tick();
      bagScreen();
      $('bag').scrollTop = 0;
      return;
    }
    if (D.who) shopClub = D.who;
    if (D.q) shopPart = D.q;
    shopLook = null;
    SND.tick();
    return redo();
  }
  if (D.win) {
    slotBack = D.win == 'slots';
    $('won').innerHTML = '';
    return wipeTo(slotBack ? slotScreen : tourScreen, true);
  }
  if (D.s) {
    const K = KIND[D.s];
    if (save.coins < K.c) return SND.no();
    save.coins -= K.c;
    save.sl = { ...save.sl, [D.s]: (save.sl[D.s] | 0) + 3 };
    SND.coin();
    buzz(10);
    return redo();
  }
  if (D.p) {
    const [q, i] = D.p.split('.'),
      look = q == 'ball' || q == 'trail';
    if (look ? owned(q, i) : i == 'std' || save.pt[D.p]) {
      shopLook = null;
      if (look) {
        save[q] = i;
        applyLooks();
      } else wear(q, i, shopClub);
      SND.win(0);
      buzz(8);
    } else {
      shopLook = i;
      SND.tick();
    }
    return redo();
  }
  if (D.f) {
    const f = { ...save.fit };
    for (const q in SLOTS) if (q != 'putter' && (shopClub == 'all' || shopClub == q)) f[q] = { ...f[q], f: +D.f };
    save.fit = f;
    SND.tick();
    return redo();
  }
  if (D.t) {
    const [k, l] = D.t.split('.'),
      n = spare(k, l);
    if (!n) return;
    save.own[k + '.' + l].t = save.own[k + '.' + l].n;
    save.coins += n * TRADE[LINES[l].r];
    SND.coin();
    buzz(12);
    return redo();
  }
  const [k, l] = (D.u || D.e || '').split('.');
  if (D.u) {
    if (!canUpgrade(k, l)) return;
    const o = save.own[k + '.' + l];
    o.n -= COST[LINES[l].r][o.lv - 1];
    o.lv++;
    saveGame();
    return levelUp(k, l, o.lv - 1);
  }
  if (D.e) {
    equip(`C.${k}.${l}`);
    return redo();
  }
};

// ===== anything you win can go straight on, or take you to its place in the bag =====
// a prize is "C.driver.storm" for a club, "P.g.maize" for a part, "ball.gold" or "trail.fire"
const inUse = w => {
  const [a, b, c] = w.split('.');
  if (a == 'C') return lineOf(b) == c;
  if (a == 'P') return b == 'c' ? save.cover == c : b == 'b' ? save.bagS == c : Object.keys(SLOTS).every(k => fitOf(k)[b] == c);
  return save[a] == b;
};
function equip(w) {
  const [a, b, c] = w.split('.'),
    was = fullSet();
  if (a == 'P') wear(b, c);
  else {
    if (a == 'C') save.eq[b] = c;
    else save[a] = b;
    saveGame();
    applyLooks();
  }
  SND.win(0);
  buzz(10);
  if (fullSet() && fullSet() != was) setToast(fullSet());
}
// how a new club compares with the one you use, so nobody swaps down by accident
const versus = w => {
  const [a, k, l] = w.split('.');
  if (a != 'C' || inUse(w)) return '';
  const now = Object.fromEntries(statPairs(k, lineOf(k), save.own[k + '.' + lineOf(k)]?.lv || 1)),
    me = Object.fromEntries(statPairs(k, l, save.own[k + '.' + l]?.lv || 1)),
    d = statNames(k)
      .map(n => [n, Math.round(((me[n] || 0) - (now[n] || 0)) * 10) / 10])
      .filter(q => q[1])
      .map(q => `<i class="${q[1] > 0 ? 'gain' : 'loss'}">${q[0]} ${signed(q[1])}</i>`);
  return `<p class="vs">Against your ${LINES[lineOf(k)].n}: ${d.join(', ') || 'plays the same'}</p>`;
};
const winButtons = w =>
  `${versus(w)}<div class="wb"><button data-w="${w}"${inUse(w) ? ' disabled' : ''}>${inUse(w) ? 'Equipped' : 'Equip'}</button><button data-bag="${w}">Go to bag</button></div>`;
const freshWins = el =>
  el.querySelectorAll('.wb [data-w]').forEach(b => {
    b.disabled = inUse(b.dataset.w);
    b.textContent = b.disabled ? 'Equipped' : 'Equip';
  });
function winTap(e) {
  const b = e.target.closest('.wb button');
  if (!b || b.disabled) return;
  if (b.dataset.bag) return openBag(b.dataset.bag);
  equip(b.dataset.w);
  freshWins(e.currentTarget);
}
$('eL').onclick = $('won').onclick = winTap;
function openBag(w) {
  if (w) {
    const [a, b, c] = w.split('.');
    bagT = a == 'C' ? 'clubs' : 'shop';
    shopLook = null;
    if (a == 'C') ((bagSlot = b), (bagSeek = c));
    else ((shopClub = 'all'), (shopPart = a == 'P' ? b : a));
  }
  bagFrom =
    mode == 'goals'
      ? { m: 'goals' }
      : mode == 'prog'
        ? { m: 'prog', t: progTab }
        : mode == 'end'
          ? { m: 'end', t: $('eSl').textContent }
          : mode == 'slots' && !slotBack
            ? { m: 'slots' }
            : null;
  wipeTo(bagScreen, true);
}
// Done goes back to the result or the slots if that is where you came from
$('bgX').onclick = () => {
  const f = bagFrom;
  bagFrom = null;
  // from a page of the bag, back to its front
  if (!f) {
    SND.tick();
    bagT = shopLook = null;
    bagScreen();
    $('bag').scrollTop = 0;
    return;
  }
  wipeTo(() => {
    if (f.m == 'goals') return goalsScreen();
    if (f.m == 'prog') return progScreen(f.t);
    if (f.m == 'slots') {
      slotScreen();
      return freshWins($('won'));
    }
    show('end');
    mode = 'end';
    friendButton();
    $('eSl').textContent = f.t;
    freshWins($('eL'));
  }, true);
};
