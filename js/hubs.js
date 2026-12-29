// Driftwood: the four tabs. Play is the home screen; this file draws the tab bar, More ways to play, Rewards, and the round set-up sheet.
'use strict';

const HUB_OF = { trail: 'modes', tour: 'modes', slots: 'rewards', goals: 'rewards', prog: 'rewards' };
let hubNow = 'modes',
  tabDown = false; // a finger still down from the last screen must not press a tab when it lifts
// the bar shows on the four top screens only. Everything deeper has a Back button instead
function drawTabs(on) {
  const at = on == 'home' ? 'home' : on == 'hub' ? hubNow : on == 'bag' && !bagT ? 'bag' : null;
  $('tabs').hidden = !at;
  tabDown = false;
  if (!at) return;
  const up = Object.keys(SLOTS).some(k => Object.keys(LINES).some(l => canUpgrade(k, l)));
  for (const b of $('tabs').children) {
    const k = b.dataset.tab;
    b.classList.toggle('on', k == at);
    b.setAttribute('aria-current', k == at ? 'page' : 'false');
    b.classList.toggle('new', (k == 'rewards' && !!save.fresh) || (k == 'bag' && up));
  }
}
$('tabs').addEventListener('pointerdown', () => (tabDown = true));
$('tabs').onclick = e => {
  const k = e.target.closest('button')?.dataset.tab;
  if (!k || wiping || (e.detail && !tabDown)) return;
  SND.tick();
  if (k == 'home') return mode == 'home' ? null : homeScreen();
  if (k == 'bag') {
    bagSeek = shopLook = bagFrom = bagT = null;
    return bagScreen();
  }
  hubScreen(k);
};
const rowHTML = (id, pic, title, sub, extra = '') =>
  `<button class="rw" id="${id}"><span class="rp">${pic}</span><span class="rt"><b>${title}</b><small>${sub}</small>${extra}</span></button>`;
function hubScreen(k) {
  hubNow = k;
  mode = 'hub';
  show('hub');
  $('hbT').textContent = k == 'modes' ? 'Challenges' : 'Rewards';
  $('hbC').hidden = k == 'modes';
  $('hbC').textContent = save.coins.toLocaleString('en-US');
  $('hbL').innerHTML = k == 'modes' ? modesView() : rewardsView();
  $('hub').scrollTop = 0;
  const go = (id, f) => {
    if ($(id))
      $(id).onclick = () => {
        getAudio();
        SND.tick();
        f();
      };
  };
  go('dayB', () => wipeTo(() => startDaily()));
  go('trailB', () => wipeTo(trailScreen, true));
  go('tourB', () => {
    tourSeason = null;
    wipeTo(tourScreen, true);
  });
  go('frB', () => friendsSheet());
  go('mvB', moveSheet);
  go('apB', () => window.dwApp.guide(true));
  go('lvB', () => wipeTo(() => progScreen('levels'), true));
  go('wkB', () => wipeTo(() => progScreen('week'), true));
  go('recB', () => wipeTo(() => progScreen('rec'), true));
  go('goalB', () => wipeTo(goalsScreen, true));
  go('slotB', () => {
    slotBack = false;
    $('won').innerHTML = '';
    wipeTo(slotScreen, true);
  });
}
function modesView() {
  const p = dailyPlan(),
    o = save.day && save.day.d == p.D && save.day.best != null ? save.day : null,
    on = save.trn && save.trn.RD.tour,
    t = on ? on.t : ['casual', 'club', 'tour'].indexOf(save.dif),
    e = on ? on.e : nextEvent(t),
    E = TOUR.events[e < 0 ? 8 : e],
    card = (id, h, title, sub, foot) =>
      `<button id="${id}" class="frame md" style="background-image:url(img/h${h}.webp)"><b>${title}</b><span>${sub}</span><em>${foot}</em></button>`;
  return (
    card(
      'dayB',
      p.h + 1,
      'Daily',
      'One quick challenge, new every day.',
      o ? `Today: ${dailyText(p, o.best).toLowerCase()}. Play again` : `Today: ${p.n.toLowerCase()}<i class="coin">75</i>`,
    ) +
    card(
      'trailB',
      17,
      'The trail',
      'Short challenges that win new looks.',
      starTotal() ? `${starTotal()} of ${CHALLENGES.length * 3} stars` : `Start with ${CHALLENGES[0].n}`,
    ) +
    card(
      'tourB',
      picOf(E.h[0]),
      'The tour',
      'Three holes against 23 computer golfers.',
      on
        ? `Playing ${E.n}`
        : e < 0
          ? TOUR.events.every((v, i) => eventDone(t, i))
            ? 'You have finished every event'
            : 'More events to open'
          : `Next: ${E.n}`,
    ) +
    card('frB', 1, 'Play a friend', 'Same holes, same wind, lowest score wins.', 'Send a round or enter a code')
  );
}
function rewardsView() {
  const q = levelAt(save.xp),
    nx = q.n < LEVELS.top ? prizeText(LEVELS.prize[q.n - 1]) : null,
    P = weekPlan(),
    w = prizeText(P.prize),
    n = weekDone(),
    done = GOALS.filter(g => save.got[g.id]).length,
    can = save.coins >= price();
  return (
    rowHTML('lvB', nx ? nx.pic : ballPicTag(), `Level ${q.n}`, nx ? `Next prize: ${nx.n}` : 'Top level', xpMeter(q)) +
    rowHTML(
      'wkB',
      w.pic,
      'This week',
      n == 5 ? 'All five tasks done' : `${n} of 5 tasks done, ${daysLeft() == 1 ? 'ends tonight' : `${daysLeft()} days left`}`,
    ) +
    rowHTML(
      'goalB',
      swatch('ball', 'gold'),
      `Goals${save.fresh ? `<i class="nw">${save.fresh} new</i>` : ''}`,
      `${done} of ${GOALS.length} done. Each wins a new look for your ball`,
    ) +
    rowHTML(
      'recB',
      `<img src="${TROPHY.pic(renderer, 9, 2)}" alt="">`,
      'My records',
      'Lowest rounds, longest shots, and how you stand against friends',
    ) +
    rowHTML(
      'slotB',
      clubPic('driver', 'storm'),
      'Club slots',
      !save.spins
        ? 'Your first pull is free'
        : can
          ? 'You can afford a pull'
          : `${(price() - save.coins).toLocaleString('en-US')} more coins for a pull`,
      save.spins ? spinMeter() : '',
    ) +
    `<div class="row"><button class="lnk" id="mvB">Move my progress to another phone</button>${window.dwApp && !window.dwApp.installed ? '<button class="lnk" id="apB">Add to your Home Screen</button>' : ''}</div>`
  );
}
const ballPicTag = () => swatch('ball', save.ball);

// ===== setting up a round: course, holes, tees and difficulty, each with its name on it =====
function openSetup() {
  drawSetup();
  $('setS').hidden = false;
  $('setS').querySelector('.sheet').scrollTop = 0;
}
function pickRound(f) {
  f();
  saveGame();
  homeScreen();
  drawSetup();
  $('setS').hidden = false;
}
function drawSetup() {
  const C_ = courseOf(save.pick),
    L = LOOPS[save.pick],
    H_ = L ? L.h : [+save.pick],
    bt = k => save.bt[`${k}.${save.tee}.${save.dif}`];
  choices(
    'crs',
    Object.fromEntries(COURSE.map((n, i) => [i, `<b>${n}</b>${courseOpen(i) ? '' : `<span>${shutText(i)}</span>`}`])),
    C_,
    k => {
      const p = save.pick;
      pickRound(() => {
        const at = LOOPS[p] ? LOOP_KEYS[C_].indexOf(p) : -1;
        save.pick =
          k == 4
            ? 'F' +
              Math.max(
                0,
                FLIP_SETS.findIndex((h, i) => flipOpen(i)),
              )
            : LOOPS[p] || C_ == 4
              ? LOOP_KEYS[k][C_ == 4 || at < 0 ? 0 : at]
              : (+p % 9) + courseBase(k);
      });
    },
  );
  [...$('crs').children].forEach((b, i) => {
    b.className = 'frame' + (i == C_ ? ' on' : '') + (courseOpen(i) ? '' : ' shut');
    b.style.backgroundImage = `url(img/h${[4, 13, 21, 36, 18, 67][i]}.webp)`;
  });
  const flip = C_ == 4;
  $('holeS').classList.toggle('flip', flip);
  $('numS').hidden = flip;
  choices(
    'holeS',
    Object.fromEntries(
      LOOP_KEYS[C_].map((k, i) => [
        k,
        flip
          ? `<b>${FLIP_NAMES[i]}</b><small>${flipOpen(i) ? LOOPS[k].h.map(h => W.HOLES[h].name).join(', ') : `Win season 4, event ${i + 1}`}</small>`
          : ['1 to 3', '4 to 6', '7 to 9', 'All 9'][i],
      ]),
    ),
    save.pick,
    k => pickRound(() => (save.pick = k)),
  );
  if (flip) [...$('holeS').children].forEach((b, i) => (b.disabled = !flipOpen(i)));
  else {
    choices(
      'numS',
      Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ['h' + (i + courseBase(C_)), `${i + 1}`])),
      L ? '' : 'h' + save.pick,
      k => pickRound(() => (save.pick = +k.slice(1))),
    );
    [...$('numS').children].forEach((b, i) => {
      i += courseBase(C_);
      const a = bt(i) ?? save.bests[i];
      b.setAttribute('aria-label', `Only hole ${holeNum(i)}, ${W.HOLES[i].name}${a ? `, your best is ${a}` : ''}`);
    });
  }
  $('oneT').textContent = flip ? '' : L ? 'Or just one hole' : `Only hole ${holeNum(save.pick)}, ${W.HOLES[save.pick].name}`;
  choices(
    'teeS',
    Object.fromEntries(
      Object.keys(TEE).map(k => [
        k,
        `<b>${TEE[k].n}</b><small>${H_.reduce((a, i) => a + holeLen(k, i), 0).toLocaleString('en-US')} yds</small>`,
      ]),
    ),
    save.tee,
    k => pickRound(() => (save.tee = k)),
  );
  choices('difS', Object.fromEntries(Object.entries(DIFF).map(([k, v]) => [k, v.n])), save.dif, k =>
    pickRound(() => (save.dif = k)),
  );
  $('difT').textContent = DIFF[save.dif].d;
  const ok = pickOpen(save.pick);
  $('go2').disabled = !ok;
  $('go2').textContent = ok ? 'Tee off' : shutText(C_);
}
const shutText = c =>
  c == 4
    ? 'Tour season 4'
    : c == 3
      ? `Reach level ${LEVELS.frost}`
      : c == 2
        ? `Reach level ${LEVELS.farm}`
        : `Win ${TRAIL.gate[2]} trail stars`;
$('pickB').onclick = $('newB').onclick = () => {
  SND.tick();
  openSetup();
};
$('setX').onclick = () => {
  $('setS').hidden = true;
};
$('setS').onclick = e => {
  if (e.target == $('setS')) $('setS').hidden = true;
};
$('go2').onclick = () => {
  getAudio();
  SND.tick();
  teeOff();
};
