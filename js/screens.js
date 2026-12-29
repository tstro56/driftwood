// Driftwood: Home, bag, workshop, ball picker and club slots.
'use strict';

// ===== screens =====
const fadeMore = () => {
  const e = $('eL');
  e.classList.toggle('more', e.scrollHeight - e.scrollTop - e.clientHeight > 6);
};
$('eL').onscroll = fadeMore;
new MutationObserver(() => requestAnimationFrame(fadeMore)).observe($('end'), { attributes: true, attributeFilter: ['hidden'] });
const show = i => {
    $('balS').hidden = $('keepS').hidden = $('setS').hidden = $('frS').hidden = $('eFr').hidden = true;
    drawTabs(i);
    $('eSl').textContent = 'Slots';
    if (i != 'pause') ((hoop = null), (hoopMesh.visible = targetRing.visible = false));
    for (const p of ['home', 'hub', 'bag', 'slots', 'goals', 'trail', 'tour', 'prog', 'end', 'intro', 'pause', 'cheer', 'toast'])
      $(p).hidden = p != i;
    $('hud').hidden = true;
    overhead = false;
    fastForward = false;
    airTouch = null;
    WHOOSH.set(0, 0);
    if (i != 'end' && i != 'intro') {
      WATERFALL.off();
      AMBIENCE.set(false);
    }
  },
  coins = () => `${save.coins.toLocaleString('en-US')} coins`;
function choices(el, o, cur, f) {
  $(el).innerHTML = Object.entries(o)
    .map(([k, v]) => `<button data-k="${k}" class="${k == cur ? 'on' : ''}" aria-pressed="${k == cur}">${v}</button>`)
    .join('');
  $(el).onclick = e => {
    const k = e.target.closest('button')?.dataset.k;
    if (k) {
      SND.tick();
      f(k);
    }
  };
}
// Play: one picture, what you are about to play, and one big button
function homeScreen() {
  mode = 'home';
  swing = null;
  shot = null;
  round = null;
  W.U.uZone.value.w = 0;
  tracePath = [];
  show('home');
  checkGoals();
  syncLevels();
  const L = LOOPS[save.pick],
    C_ = courseOf(save.pick),
    open_ = pickOpen(save.pick),
    r = save.run,
    best = save.bt[`${save.pick}.${save.tee}.${save.dif}`],
    H_ = L ? L.h : [+save.pick];
  if (r) fixRound(r.RD);
  const at = r ? (r.next != null ? r.RD.list[r.next] : r.hole) : null;
  // a round you left waits here before anything else
  $('hN').textContent = COURSE[r ? courseOf(at) : C_];
  $('hD').textContent = r
    ? `Hole ${holeNum(at)}, ${W.HOLES[at].name}${r.next == null && r.H.n ? `, shot ${r.H.n + 1}` : ''}`
    : `${L ? L.n : `Hole ${holeNum(save.pick)}, ${W.HOLES[save.pick].name}`}, par ${parOf(H_)}${best ? `. Your best is ${best}` : ''}`;
  $('pickB').hidden = !!r;
  $('newB').hidden = !r;
  $('pkT').textContent = `${TEE[save.tee].n} tees, ${DIFF[save.dif].n}`;
  $('play').disabled = !r && !open_;
  $('play').textContent = r ? 'Resume' : open_ ? 'Tee off' : shutText(C_);
  $('sndB').classList.toggle('off', !save.snd);
  $('sndB').setAttribute('aria-label', save.snd ? 'Sound is on' : 'Sound is off');
  homeDrift();
  // a friend's link that came in during a round opens now
  if (window.oxbow && /^#m=/i.test(location.hash)) openLink();
}
const stock = () => Object.keys(KIND).filter(k => k == 'std' || (save.sl[k] | 0) > 0),
  leftText = k => (k == 'std' ? 'Never runs out' : save.sl[k] ? `${save.sl[k]} left` : 'None left');
// no special balls, no question
const roundGoing = () => {
  const r = save.run;
  return r && r.RD.all && (r.RD.sc.length || (r.H && r.H.n)) ? r : null;
};
function teeOff(ok) {
  if (!pickOpen(save.pick)) return wipeTo(homeScreen);
  const r = roundGoing();
  if (r && ok !== 1) {
    const n = r.RD.sc.length;
    $('keepT').textContent =
      `${COURSE[courseOf(r.RD.key)]}, ${LOOPS[r.RD.key].n.toLowerCase()}: ${n ? `${n} hole${n == 1 ? '' : 's'} done` : 'you are on the first hole'}. Teeing off now ends that round.`;
    $('keepS').hidden = false;
    return;
  }
  if (stock().length < 2 || save.holes < 3) {
    save.bk = 'std';
    return wipeTo(startRound);
  }
  ballPicker(null);
}
let afterBall = null; // where Tee off leads, if not a normal round
function ballPicker(then) {
  if (then !== undefined) afterBall = then;
  const L = stock();
  if (!L.includes(save.bk)) save.bk = 'std';
  $('balL').innerHTML = L.map(
    k =>
      `<button data-b="${k}" class="bl${k == save.bk ? ' on' : ''}" aria-pressed="${k == save.bk}"><img src="${sleeve(k)}" alt=""><span><b>${KIND[k].n}</b> <em>${leftText(k)}</em><small>${KIND[k].d}</small></span></button>`,
  ).join('');
  $('balS').hidden = false;
}
$('balL').onclick = e => {
  const b = e.target.closest('[data-b]');
  if (!b) return;
  save.bk = b.dataset.b;
  SND.tick();
  const y = $('balL').scrollTop;
  ballPicker();
  $('balL').scrollTop = y;
};
$('balG').onclick = () => {
  getAudio();
  SND.tick();
  saveGame();
  wipeTo(afterBall || startRound);
};
$('balM').onclick = () => {
  $('balS').hidden = true;
  bagT = 'balls';
  bagFrom = null;
  wipeTo(bagScreen, true);
};
$('balS').onclick = e => {
  if (e.target == $('balS')) $('balS').hidden = true;
};
$('play').onclick = () => {
  getAudio();
  SND.tick();
  if (save.run) return wipeTo(resumeRound);
  teeOff();
};
$('balX').onclick = () => {
  $('balS').hidden = true;
};
{
  const O = ['balS', 'keepS', 'setS'];
  new MutationObserver(() => {
    const o = O.find(i => !$(i).hidden);
    for (const i of ['home', 'end', 'tour']) $(i).inert = !!o;
    if (o) $(o).querySelector('.go').focus({ preventScroll: true });
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('keydown', e => {
    if (e.key != 'Escape') return;
    const o = [...O, 'chS'].find(i => !$(i).hidden);
    if (o) $(o).hidden = true;
    else if (mode == 'pause') unpause();
  });
}
$('keepG').onclick = () => {
  $('keepS').hidden = true;
  getAudio();
  SND.tick();
  wipeTo(resumeRound);
};
$('keepN').onclick = () => {
  $('keepS').hidden = true;
  SND.tick();
  teeOff(1);
};
$('keepS').onclick = e => {
  if (e.target == $('keepS')) $('keepS').hidden = true;
};
$('again').onclick = () => {
  getAudio();
  SND.tick();
  if (inEvent()) return eventNext();
  if (round && round.mt && round.sc.length >= round.list.length) {
    const m = { key: round.key, sd: round.sd, tee: round.tee, dif: round.dif, p: foesOf(round.mt) };
    return wipeTo(() => startMatch(m));
  }
  if (!eventKind() && !(round && round.all && round.sc.length < round.list.length)) {
    if (round) save.pick = round.all ? round.key : round.list[0];
    return teeOff();
  }
  wipeTo(() => {
    if (round && round.ch && round.nx != null) {
      // a new challenge is always explained before it starts
      const next = round.nx;
      trailScreen(next);
      challengeCard(next);
    } else if (round && round.ch) startChallenge(round.ci);
    else if (round && round.day) startDaily(round.D);
    else if (round && round.all && round.sc.length < round.list.length) teeHole(round.list[round.sc.length]);
    else {
      if (round) save.pick = round.all ? round.key : round.list[0];
      startRound();
    }
  });
};
$('menuB').onclick = () => pause();
let slotBack = false;
$('eSl').onclick = () => {
  slotBack = false;
  if (inEvent()) return wipeTo(tourScreen, true);
  if (round && round.day) return wipeTo(() => hubScreen('modes'), true);
  const i = round && round.ch ? round.ci : null;
  wipeTo(i != null ? () => trailScreen(i) : slotScreen, true);
};
$('sndB').onclick = () => {
  save.snd = !save.snd;
  saveGame();
  homeScreen();
  SND.tick();
};
document.querySelectorAll('[data-home]').forEach(b => {
  b.onclick = () => {
    // slots opened from a club goes back to that club
    if (mode == 'slots' && slotBack) {
      slotBack = false;
      return wipeTo(bagScreen, true);
    }
    const h = HUB_OF[mode];
    wipeTo(h ? () => hubScreen(h) : homeScreen, mode != 'end');
  };
});
const clubPic = (k, l, s) => `<img class="${s || ''}" src="${CLUBS.pic(renderer, k, l)}" alt="">`;
const signed = v => (v > 0 ? '+' : '') + Math.round(v * 10) / 10,
  statPairs = (k, l, lv) => {
    const s = stats(l, lv, k == 'putter');
    return [
      ['Distance', s.p],
      ['Spin', s.s],
      ['Forgiveness', s.f],
    ].filter(a => a[1] && !(k == 'putter' && a[0] != 'Forgiveness'));
  },
  statText = (k, l, lv) =>
    statPairs(k, l, lv)
      .map(a => `${a[0]} ${signed(a[1])}`)
      .join(', ') || 'No bonuses, no drawbacks';
