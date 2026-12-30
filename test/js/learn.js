// Driftwood: learning the game. A practice lesson on a real hole, then a look round the modes on the real screens.
// None of it counts: no strokes, no coins, no records.
'use strict';

const LESSON = {
    n: 'Practice',
    d: 'Nothing here counts. Take as many tries as you like.',
    h: 0,
    from: [66, 279], // 116 yards out, flat, with nothing in the way
  },
  STEPS = [
    {
      k: 'aim',
      t: 'Aim',
      p: 'You are pointing left of the flag. Hold the right side of the screen until the flag is in the middle.',
      ok: 'Lined up',
    },
    {
      k: 'look',
      t: 'Look ahead',
      p: 'Tap the binoculars to see where the ball should land. Tap Back when you have looked.',
      ok: 'Now you know',
    },
    {
      k: 'swing',
      t: 'Swing',
      p: 'Pull straight down, then swipe up through the ball. One smooth motion, no stopping at the bottom.',
      ok: 'Nice swing',
    },
    {
      k: 'spin',
      t: 'Add spin',
      p: 'Swing again. While the ball is in the air, swipe down to make it stop fast, or up to make it run.',
      ok: 'That is spin',
    },
    {
      k: 'putt',
      t: 'Putt',
      p: 'Pull back and let go. A longer pull rolls farther. The dots run downhill, so aim a little uphill.',
      ok: 'In the cup',
    },
  ];
const inLesson = () => !!(round && round.learn);
function startLesson() {
  $('lrnS').hidden = true;
  $('walk').hidden = true;
  round = {
    learn: { s: 0, tries: 0, seen: false, done: false, why: '' },
    ch: { ...LESSON, k: 'shots', t: 'learn', balls: 99, tee: 'white' },
    ci: null,
    list: [LESSON.h],
    sc: [],
    at: [],
    wa: 0,
  };
  pendingWins = [];
  W.load(LESSON.h);
  newHole({ sky: 0, pi: 0, wa: 0, ws: 0 });
  sizeCup();
  lessonStep(0);
}
function lessonStep(i, why) {
  const q = round.learn,
    st = STEPS[i];
  if (q.s != i) q.tries = 0;
  q.s = i;
  q.why = why || '';
  q.done = q.seen = false;
  round.ch.k = st.k == 'putt' ? 'putts' : 'shots';
  hole.n = hole.putts = 0;
  if (st.k == 'putt') {
    ball.p.set(hole.pin.x, 0, hole.pin.z + 3.4);
    ball.lie = 'green';
  } else {
    ball.p.set(LESSON.from[0], 0, -LESSON.from[1]);
    ball.lie = 'fairway';
  }
  ball.p.y = W.hAt(ball.p.x, ball.p.z) + BALL_R;
  setup();
  if (st.k == 'aim') {
    aim -= 0.2;
    hud();
    snapCamera = true;
  }
}
// what the card says, drawn whenever a shot is set up
function lessonCard() {
  const on = inLesson() && (mode == 'aim' || mode == 'swing' || mode == 'fly');
  $('lsn').hidden = !on;
  $('coach').className = '';
  if (!on) return;
  const q = round.learn,
    st = STEPS[q.s];
  $('lsT').textContent = st.t;
  $('lsN').textContent = `${q.s + 1} of ${STEPS.length}`;
  $('lsP').textContent = q.why ? `${q.why} ${st.k == 'putt' ? 'Try again.' : ''}` : st.p;
  $('airB').classList.toggle('show', st.k == 'look' && !overhead);
  if (mode == 'aim' && !q.done) $('coach').className = st.k == 'swing' || st.k == 'spin' ? 'swing' : st.k == 'putt' ? 'putt' : '';
}
function lessonPass() {
  const q = round.learn,
    R = round;
  if (q.done) return;
  q.done = true;
  $('coach').className = '';
  msg(STEPS[q.s].ok, 1200);
  SND.win(0);
  setTimeout(() => {
    if (round !== R) return;
    if (q.s + 1 < STEPS.length) lessonStep(q.s + 1);
    else lessonEnd();
  }, 1300);
}
// aiming and looking are finished by doing them, not by a shot
setInterval(() => {
  if (!inLesson() || mode != 'aim' || round.learn.done) return;
  const q = round.learn,
    k = STEPS[q.s].k;
  if (k == 'aim' && !press) {
    const want = Math.atan2(hole.pin.x - ball.p.x, -(hole.pin.z - ball.p.z));
    if (Math.abs(aim - want) < 0.06) lessonPass();
  }
  if (k == 'look') {
    if (overhead) q.seen = true;
    else if (q.seen) lessonPass();
  }
}, 150);
// one plain reason, the biggest one
function lessonWhy() {
  const s = shot,
    f = Math.hypot(s.from.x - hole.pin.x, s.from.z - hole.pin.z),
    dx = ball.p.x - s.from.x,
    dz = ball.p.z - s.from.z,
    ux = (hole.pin.x - s.from.x) / f,
    uz = (hole.pin.z - s.from.z) / f,
    on = dx * ux + dz * uz,
    side = dx * -uz + dz * ux;
  if (on < f * 0.72) return 'That came up short. Pull down farther, then swipe up faster.';
  if (Math.abs(side) > f * 0.14) return `That went ${side > 0 ? 'right' : 'left'}. Swipe straight up, without leaning.`;
  return '';
}
// every shot of the lesson lands here instead of on a card
function lessonShot() {
  const q = round.learn,
    st = STEPS[q.s],
    last = ++q.tries > 2;
  if (st.k == 'putt') {
    if (ball.st == 'in') return lessonPass();
    const past =
      Math.hypot(ball.p.x - shot.from.x, ball.p.z - shot.from.z) > Math.hypot(hole.pin.x - shot.from.x, hole.pin.z - shot.from.z);
    if (q.tries > 3) return lessonPass0('Close enough');
    return lessonStep(q.s, past ? 'A little hard. Pull back less.' : 'A little soft. Pull back more.');
  }
  if (st.k == 'spin') {
    if (shot.spin || last) return shot.spin ? lessonPass() : lessonPass0('You can try it any time');
    return lessonStep(q.s, 'No spin that time. Swipe the screen down or up while the ball is flying.');
  }
  if (st.k == 'swing') {
    const w = lessonWhy();
    if (!w) return lessonPass();
    return last ? lessonPass0('It comes with practice') : lessonStep(q.s, w);
  }
  // swung early: put the ball back and carry on with the step
  lessonStep(q.s);
}
function lessonPass0(t) {
  const st = STEPS[round.learn.s],
    ok = st.ok;
  st.ok = t;
  lessonPass();
  st.ok = ok;
}
function lessonEnd() {
  save.lrn = 2;
  saveGame();
  homeScreen();
  learnSheet('done');
}
const lessonQuit = () => {
  homeScreen();
};
$('lsK').onclick = () => {
  if (!inLesson()) return;
  SND.tick();
  wipeTo(lessonQuit);
};

// ===== the sheet: the first hello, the end of the lesson, and the help behind the question mark =====
const HOW = [
  ['Aim', 'Touch the left or right side of the screen.'],
  ['Swing', 'Pull down, then swipe up through the ball.'],
  ['Putt', 'Pull back and let go. Dots run downhill.'],
  ['Spin', 'Swipe down or up while the ball is flying.'],
  ['Speed up', 'Hold the screen while the ball is moving.'],
  ['Hole map', 'Press pause.'],
];
function learnSheet(k) {
  const go = (id, t, f) => {
    $(id).textContent = t;
    $(id).onclick = () => {
      getAudio();
      SND.tick();
      $('lrnS').hidden = true;
      f();
    };
  };
  $('lrX').hidden = k != 'help';
  $('lrL').innerHTML =
    k == 'help'
      ? HOW.map(([a, b]) => `<div class="how"><b>${a}</b><span>${b}</span></div>`).join('')
      : k == 'done'
        ? '<p>That is the whole game. Hold the screen while the ball is moving to speed things up, and press pause for a map of the hole.</p>'
        : '<p>New here? Two minutes of practice teaches you to aim, swing, spin and putt. Nothing you hit counts.</p>';
  $('lrH').textContent = k == 'help' ? 'How to play' : k == 'done' ? 'You are ready' : 'Welcome to Driftwood';
  if (k == 'done') {
    go('lrG', 'Show me around', () => walkTo(0));
    go('lrB', 'Play my first hole', () => $('play').click());
  } else {
    go('lrG', k == 'help' ? 'Practice lesson' : 'Teach me', () => wipeTo(startLesson));
    go('lrB', k == 'help' ? 'Show me the modes' : 'I know how to play', () => k == 'help' && walkTo(0));
  }
  $('lrnS').hidden = false;
}
$('lrX').onclick = () => {
  SND.tick();
  $('lrnS').hidden = true;
};
$('hlpB').onclick = () => {
  getAudio();
  SND.tick();
  learnSheet('help');
};
// said once, to someone who has never played, and only when nothing else is on the screen
function welcome() {
  if (save.holes || save.lrn || save.run || mode != 'home' || document.querySelector('.over:not([hidden]),#apS:not([hidden])'))
    return;
  save.lrn = 1;
  saveGame();
  learnSheet('hi');
}

// ===== a look round: each mode pointed at on its own screen =====
const WALK = [
  [
    () => homeScreen(),
    '#pickB:not([hidden]),#newB:not([hidden])',
    'Round setup',
    'Choose the course, the holes, how far back you start, and how hard it is. Easy has light wind and a bigger cup.',
  ],
  [() => hubScreen('modes'), '#dayB', 'The daily', 'One quick challenge, new every day. It takes a minute and pays coins.'],
  [
    null,
    '#trailB',
    'The trail',
    'A map of short challenges. Win up to three stars on each, and new looks for your clubs and bag.',
  ],
  [
    null,
    '#tourB',
    'The tour',
    'Three holes against 23 computer golfers, with a live leaderboard. Win trophies, and clubs you can only get here.',
  ],
  [
    null,
    '#frB',
    'Play a friend',
    'Play a round, then send your score as a code. Your friend gets the same holes and the same wind.',
  ],
  [
    () => {
      bagSeek = shopLook = bagFrom = bagT = null;
      bagScreen();
    },
    '#bagL .rw',
    'Your bag',
    'Change your clubs and ball here. You can also change how everything looks.',
  ],
  [() => hubScreen('rewards'), '#lvB', 'Levels', 'Every hole you play counts toward the next level, and each level has a prize.'],
  [
    null,
    '#slotB',
    'Club slots',
    'Spend the coins you win on a pull. Every pull is a club, and spare copies make that club stronger.',
  ],
];
let walkAt = 0;
function walkTo(i) {
  if (i >= WALK.length) return walkEnd(true);
  walkAt = i;
  const [go, , t, p] = WALK[i];
  if (go) go();
  $('wkT').textContent = t;
  $('wkP').textContent = p;
  $('wkN').textContent = `${i + 1} of ${WALK.length}`;
  $('wkG').textContent = i == WALK.length - 1 ? (save.spins ? 'Done' : 'Take my free pull') : 'Next';
  $('walk').hidden = false;
  const el = document.querySelector(WALK[i][1]);
  if (el && el.scrollIntoView && i > 0 && i < 7) el.scrollIntoView({ block: 'nearest' });
  if (i == 7) el.scrollIntoView({ block: 'center' });
  walkPlace();
}
// the light falls on the thing being explained, and the card sits on whichever side has room
function walkPlace() {
  if ($('walk').hidden) return;
  const el = document.querySelector(WALK[walkAt][1]);
  if (!el) return walkEnd();
  const r = el.getBoundingClientRect(),
    H = $('walk').offsetHeight,
    tabs = $('tabs').hidden ? H : $('tabs').getBoundingClientRect().top,
    a = Math.max(6, r.top - 6),
    b = Math.min(tabs - 4, r.bottom + 6),
    c = $('wkC').offsetHeight,
    s = $('wkS').style;
  s.left = `${Math.max(4, r.left - 6)}px`;
  s.width = `${Math.min(r.width + 12, innerWidth - 8)}px`;
  s.top = `${a}px`;
  s.height = `${Math.max(40, b - a)}px`;
  const below = H - b,
    y = below > c + 24 ? b + 12 : a > c + 60 ? a - c - 12 : H - c - 16;
  $('wkC').style.top = `${y}px`;
}
function walkEnd(done) {
  $('walk').hidden = true;
  if (done && !save.spins) {
    slotBack = false;
    $('won').innerHTML = '';
    return wipeTo(slotScreen, true);
  }
  homeScreen();
}
$('wkG').onclick = () => {
  SND.tick();
  walkTo(walkAt + 1);
};
$('wkX').onclick = () => {
  SND.tick();
  walkEnd();
};
addEventListener('resize', walkPlace);
setInterval(walkPlace, 300);
