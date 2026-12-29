// Driftwood: Touch: aim, swing, swipe for spin, hold for double speed.
'use strict';

// ===== input: upper half aims left or right, lower half swings, holding while the ball flies runs at double speed =====
let press = null,
  aimHold = null,
  fastForward = false,
  overhead = false;
const nudgeAim = (dir, q) => {
  aim += (dir * q) / DEG;
  hud();
};
canvas.addEventListener('pointerdown', e => {
  getAudio();
  if (mode == 'replay') {
    if (replayNow && replayNow.h == null) {
      replayNow.h = e.pointerId;
      replayNow.at = performance.now();
    }
    return;
  }
  if (mode == 'intro') {
    if (e.timeStamp - flyover.at > 350) teeUp();
    return;
  }
  if (mode == 'fly' && !press) {
    airTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), mv: 0 };
    return;
  }
  if (press || mode != 'aim') return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, m: null, h: [] };
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (overhead || e.clientY < VH * 0.5) {
    press.m = 'a';
    const dir = e.clientX > VW / 2 ? 1 : -1;
    aimHold = { dir, t: 0 };
    $(dir > 0 ? 'aR' : 'aL').classList.add('on');
    nudgeAim(dir, clubIdx == 10 ? 0.25 : 0.4);
    SND.tick();
  }
});
// one swipe per shot sets how the ball lands: down bites, up runs, sideways kicks
let airTouch = null;
function addSpin(dx, dy) {
  const L = Math.hypot(dx, dy);
  shot.spin = { x: dx / L, y: -dy / L, k: clamp(0.72 + clubStats(shot.k).s * 0.075, 0.6, 1.35) * shot.bk.sw };
  save.spun++;
  tip('');
  const a = Math.abs(dx) > Math.abs(dy);
  msg(a ? (dx > 0 ? 'Kick right' : 'Kick left') : dy > 0 ? 'Backspin' : 'Topspin', 900);
  SND.spin();
  buzz(8);
  whirl = 1;
}
canvas.addEventListener('pointermove', e => {
  if (airTouch && e.pointerId == airTouch.id && mode == 'fly' && fastForward === false) {
    const dx = e.clientX - airTouch.x,
      dy = e.clientY - airTouch.y,
      m = Math.hypot(dx, dy);
    airTouch.mv = Math.max(airTouch.mv, m);
    if (m > 34 && !shot.spin && ball.st == 'air' && !shot.b && shot.k != 'putter' && shot.want > 18 && shot.t > 0.25) {
      addSpin(dx, dy);
      airTouch = null;
    }
  }
  if (!press || e.pointerId != press.id || press.m == 'a') return;
  const ev = e.getCoalescedEvents?.() || [],
    L = ev.length ? ev : [e];
  for (const q of L) {
    const dx = q.clientX - press.x,
      dy = q.clientY - press.y;
    if (!press.m) {
      if (dy > 5 && dy > Math.abs(dx) * 0.7) {
        press.m = 's';
        press.x = q.clientX;
        press.y = q.clientY;
        start(q.clientY);
      }
      continue;
    }
    if (swing && swing.on) {
      swing.f = clamp((q.clientY - press.y) / swing.hs, -1.15, wildSwing() ? 1.27 : 1.12);
      swing.fx = (q.clientX - press.x) / swing.hs;
      if (swing.put) swing.f = Math.min(1.1, (q.clientY - press.y) / swing.hs);
      press.h.push([q.timeStamp, swing.f, swing.fx]);
      if (press.h.length > 12) press.h.shift();
    }
  }
});
const release = e => {
  if (replayNow && replayNow.h === e.pointerId) {
    replayNow.h = null;
    if (performance.now() - replayNow.at < 190 && e.type == 'pointerup') endReplay();
    return;
  }
  if (fastForward === e.pointerId) fastForward = false;
  if (airTouch && airTouch.id == e.pointerId) airTouch = null;
  if (!press || e.pointerId != press.id) return;
  aimHold = null;
  $('aL').classList.remove('on');
  $('aR').classList.remove('on');
  if (press.m == 'a' && $('coach').className == 'aim') {
    coachStep = 1;
    setTimeout(() => {
      if (mode == 'aim') coach();
    }, 500);
  }
  if (press.m == 's' && swing && swing.put) {
    if (swing.on) {
      if (e.type == 'pointercancel' || swing.s < 0.07) cancel('');
      else {
        swing.on = false;
        swing.v = 0;
      }
    }
  } else if (press.m == 's' && swing) {
    const was = swing.on;
    swing.on = false;
    if (!swing.hit && was) {
      const h = press.h,
        b = h[h.length - 1],
        a = h.find(q => b[0] - q[0] < 70) || b,
        df = b ? a[1] - b[1] : 0,
        v = b && b[0] > a[0] ? df / ((b[0] - a[0]) / 1000) : 0;
      if (e.type != 'pointercancel' && swing.pk > 0.05 && (v > 0.5 || swing.f <= 0)) {
        if (!swing.down) {
          swing.down = true;
          swing.s0 = Math.max(0.12, swing.s);
          swing.tv = swing.dm = Math.max(v, swing.tv, 4);
        }
      } else cancel('');
    }
  }
  press = null;
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
addEventListener('pointerdown', e => {
  const b = e.target.closest?.('button');
  if (b && !b.disabled) {
    getAudio();
    SND.tick();
  }
});
addEventListener(
  'click',
  e => {
    const b = e.target.closest?.('button');
    if (b && e.isTrusted && !b.disabled) buzz(7);
  },
  true,
);
// painted pieces are fetched up front so no button ever pops in late
for (const f of [
  'stroke-red',
  'stroke-night',
  'dab-pale',
  'dab-maize',
  'dab-red',
  'spot-pale',
  'spot-maize',
  'spot-red',
  'blot-pale',
  'blot-lake',
  'blot-maize',
  'line-red',
  'line-maize',
  'bar',
  'edge',
  'paper',
  'sweep-night',
  'sweep-red',
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => 'h' + i),
]) {
  const i = new Image();
  i.src = `img/${f}.webp`;
  (window.__im = window.__im || []).push(i);
}
setTimeout(() => {
  for (let n = 10; n < 37; n++) {
    const i = new Image();
    i.src = `img/h${n}.webp`;
    window.__im.push(i);
  }
}, 3500);
// ===== taps: the finger itself presses the button. iOS often never sends a click on the folding iPhone, or when a thumb rolls a little =====
// the yellow focus outline is for keyboards only
addEventListener('touchstart', () => document.documentElement.classList.add('fing'), { passive: true });
addEventListener('keydown', () => document.documentElement.classList.remove('fing'));
let tap = null,
  scrolledAt = -1e9;
addEventListener('scroll', () => (scrolledAt = performance.now()), { capture: true, passive: true });
addEventListener(
  'touchstart',
  e => {
    const q = e.changedTouches[0],
      t = e.target;
    tap = null;
    // typing, video and the course handle their own touches, and a touch that stops a moving list is not a press
    if (!t.closest || t.closest('input,textarea,video,a,canvas') || performance.now() - scrolledAt < 120) return;
    const b = t.closest('button'),
      p = t.closest('.panel,.over .sheet'),
      rolls = p && p.scrollHeight > p.clientHeight + 1;
    tap = { id: q.identifier, t, b, x: q.clientX, y: q.clientY, far: b ? (rolls ? 14 : 30) : 10 };
  },
  { passive: true },
);
const tapMoved = e => {
  if (!tap) return;
  for (const q of e.changedTouches)
    if (q.identifier == tap.id && Math.hypot(q.clientX - tap.x, q.clientY - tap.y) > tap.far) return (tap = null);
};
addEventListener('touchcancel', () => (tap = null), { passive: true });
addEventListener(
  'touchend',
  e => {
    tapMoved(e);
    const w = tap,
      q = w && [...e.changedTouches].find(c => c.identifier == w.id);
    if (!q) return;
    tap = null;
    if (!e.cancelable || !w.t.isConnected || scrolledAt > performance.now() - 60) return;
    e.preventDefault(); // so a click of its own never follows
    if (w.b && w.b.disabled) return;
    const f = document.activeElement;
    if (f && f.matches('input,textarea')) f.blur();
    if (w.b) buzz(7);
    w.t.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window,
        detail: 1,
        clientX: q.clientX,
        clientY: q.clientY,
      }),
    );
  },
  { passive: false },
);
addEventListener(
  'touchmove',
  e => {
    tapMoved(e);
    if (!e.target.closest?.('.panel,.over')) e.preventDefault();
  },
  { passive: false },
);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('gesturestart', e => e.preventDefault());
const changeClub = d => {
  if (mode != 'aim') return;
  do clubIdx = (clubIdx + d + CLUB_LIST.length) % CLUB_LIST.length;
  while (bagLimit() && !bagLimit().includes(clubIdx));
  shotType = 0;
  SND.tick();
  hud();
};
$('cL').onclick = () => changeClub(-1);
$('cS').onclick = () => changeClub(1);
$('typeB').onclick = () => {
  if (mode != 'aim') return;
  if (clubIdx > 6 && clubIdx < 10) shotType = (shotType + 1) % 3;
  else return;
  SND.tick();
  hud();
};

// ===== landing view: fly over to where the shot should come down, and keep aiming from there =====
$('airB').onclick = () => {
  if (mode != 'aim') return;
  overhead = !overhead;
  SND.tick();
  hud();
};
