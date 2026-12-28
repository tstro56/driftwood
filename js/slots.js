// Driftwood: the club slots, the show when a club levels up, and the sparks both of them throw.
'use strict';

// ===== sparks: a flat canvas over everything, awake only while something is flying =====
const SPARKS = { c: null, L: [], on: false };
function sparkAt(x, y, n, o = {}) {
  if (lessMotion.matches) return;
  if (!SPARKS.c) {
    SPARKS.c = document.createElement('canvas');
    SPARKS.c.id = 'spk';
    SPARKS.c.setAttribute('aria-hidden', 'true');
    document.body.append(SPARKS.c);
  }
  const cols = o.cols || ['#fff3b0', '#f2bf4a', '#ff8a4d'];
  for (let i = 0; i < n; i++) {
    const a = (o.a ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.wide ?? 6.283),
      v = (o.v || 420) * (0.25 + 0.75 * Math.random());
    SPARKS.L.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      t: 0,
      l: (o.l || 0.8) * (0.5 + Math.random() * 0.7),
      w: 1.5 + Math.random() * 2.5,
      c: pick(cols),
      g: o.g ?? 900,
    });
  }
  if (SPARKS.on) return;
  SPARKS.on = true;
  const R = Math.min(2, devicePixelRatio || 1),
    x2 = SPARKS.c.getContext('2d');
  let last = 0;
  const frame = now => {
    const dt = Math.min(0.04, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (SPARKS.c.width != VW * R || SPARKS.c.height != VH * R) ((SPARKS.c.width = VW * R), (SPARKS.c.height = VH * R));
    x2.setTransform(R, 0, 0, R, 0, 0);
    x2.clearRect(0, 0, VW, VH);
    x2.lineCap = 'round';
    SPARKS.L = SPARKS.L.filter(p => (p.t += dt) < p.l);
    for (const p of SPARKS.L) {
      p.vy += p.g * dt;
      p.vx *= 1 - dt * 1.4;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      x2.globalAlpha = Math.min(1, (1 - p.t / p.l) * 2);
      x2.strokeStyle = p.c;
      x2.lineWidth = p.w;
      x2.beginPath();
      x2.moveTo(p.x, p.y);
      x2.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      x2.stroke();
    }
    if (SPARKS.L.length) requestAnimationFrame(frame);
    else {
      SPARKS.on = false;
      x2.clearRect(0, 0, VW, VH);
    }
  };
  requestAnimationFrame(frame);
}
const midOf = el => {
  const b = el.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2, b];
};
const RARE_COLS = [null, ['#fff3b0', '#f2bf4a'], ['#9ff0e4', '#35b0b4', '#fff8e2'], ['#ff8a4d', '#d5432a', '#ffd451', '#fff8e2']];

// ===== the machine: three reels pick the club, the line and how many copies =====
const reels = [...document.querySelectorAll('.reel>div')],
  SLOT_KEYS = Object.keys(SLOTS),
  PITY = 3,
  CELL = 156;
const cellK = k => `<div class="cell">${clubPic(k, 'starter')}${SLOTS[k]}</div>`,
  cellL = (l, k = 'iron') =>
    `<div class="cell r${LINES[l].r}">${clubPic(k, l)}${LINES[l].n}<small>${RARITY[LINES[l].r]}</small></div>`,
  cellN = n => `<div class="cell"><em>x${n}</em>${n == 1 ? 'copy' : 'copies'}</div>`;
function rollPrize(rnd = Math.random, dry = save.dry) {
  const q = rnd(),
    r = dry >= PITY - 1 ? (q < 0.22 ? 3 : 2) : q < 0.07 ? 3 : q < 0.32 ? 2 : 1,
    l = r == 3 ? 'storm' : r == 2 ? 'basalt' : rnd() < 0.5 ? 'timber' : 'moss';
  return {
    k: SLOT_KEYS[(rnd() * 5) | 0],
    l,
    n: r == 3 ? 1 + ((rnd() * 2) | 0) : r == 2 ? 2 + ((rnd() * 2) | 0) : 2 + ((rnd() * 3) | 0),
    r,
  };
}
let spinning = false,
  spinJob = null; // the pull on screen: its timers, and what to do when it ends
// how many pulls the coins cover, up to a hundred at a time
const canPull = () => (save.spins ? Math.min(100, Math.floor(save.coins / SPIN)) : 0);
// a run of bulbs round the sign, each a beat behind the last
$('bulbs').innerHTML = Array.from({ length: 24 }, (_, i) => {
  // eight along the top and bottom, four down each side
  const [x, y] =
    i < 8
      ? [(i + 0.5) * 12.5, 0]
      : i < 12
        ? [100, (i - 7.5) * 25]
        : i < 20
          ? [100 - (i - 11.5) * 12.5, 100]
          : [0, 100 - (i - 19.5) * 25];
  return `<i style="--i:${i};left:${x}%;top:${y}%"></i>`;
}).join('');
const machine = c => ($('mach').className = c);
function slotScreen() {
  show('slots');
  mode = 'slots';
  const go = save.coins >= price(),
    left = PITY - save.dry;
  $('sC').textContent = coins();
  $('sM').innerHTML = save.spins ? spinMeter() : '';
  $('spin').textContent = !save.spins
    ? 'First pull is free'
    : go
      ? `Pull for ${SPIN} coins`
      : `${(SPIN - save.coins).toLocaleString('en-US')} more coins to pull`;
  $('spin').disabled = !go || spinning;
  $('lever').disabled = !go || spinning;
  if (!spinning) machine(go ? 'ready' : '');
  {
    const n = canPull(),
      B = [...(n > 10 ? [10] : []), ...(n > 1 ? [n] : [])];
    $('spinS').hidden = spinning || !B.length;
    $('spinS').innerHTML = B.map(
      k => `<button class="set2" data-n="${k}">${k == n && n > 1 ? `Pull all ${k}` : `Pull ${k}`}</button>`,
    ).join('');
    $('skipT').hidden = !spinning;
  }
  // not while the reels turn: the guarantee would give the prize away
  if (!spinning)
    $('odds').innerHTML =
      `Every pull wins a club. Extra copies upgrade it.<br>Common 68%, Rare 25%, Epic 7%. Rare or better ${left <= 1 ? 'on your next pull' : `within ${left} pulls`}.`;
  if (!reels[0].innerHTML) {
    reels[0].innerHTML = cellK('driver');
    reels[1].innerHTML = cellL('basalt');
    reels[2].innerHTML = cellN(3);
  }
}
// the lever follows your finger. Past two thirds of the way it catches and the reels go
const LEVER = { id: null, y: 0, q: 0, n: 0, full: 96 };
const leverTo = q => {
  LEVER.q = q;
  $('arm').style.transform = `translateY(${q * LEVER.full}px) scaleY(${1 - q * 0.12})`;
  $('stem').style.transform = `scaleY(${1 - q * 1.7})`;
};
function leverBack() {
  const from = LEVER.q,
    t0 = performance.now(),
    go = now => {
      const u = Math.min(1, (now - t0) / 420);
      leverTo(from * Math.cos(u * 5.5) * Math.pow(1 - u, 1.6));
      if (u < 1 && LEVER.id == null) requestAnimationFrame(go);
      else if (LEVER.id == null) leverTo(0);
    };
  requestAnimationFrame(go);
}
$('lever').addEventListener('pointerdown', e => {
  if ($('lever').disabled) return;
  LEVER.id = e.pointerId;
  LEVER.y = e.clientY;
  LEVER.n = 0;
  LEVER.moved = false;
  try {
    $('lever').setPointerCapture(e.pointerId);
  } catch (_) {}
});
$('lever').addEventListener('pointermove', e => {
  if (e.pointerId !== LEVER.id) return;
  const q = clamp((e.clientY - LEVER.y) / LEVER.full, 0, 1),
    n = Math.floor(q * 7);
  if (q > 0.06) LEVER.moved = true;
  leverTo(q);
  if (n > LEVER.n) {
    LEVER.n = n;
    SND.ratchet(q);
    buzz(5);
  }
  if (q > 0.68) {
    LEVER.id = null;
    pullLever();
  }
});
for (const t of ['pointerup', 'pointercancel'])
  $('lever').addEventListener(t, e => {
    if (e.pointerId !== LEVER.id) return;
    LEVER.id = null;
    if (LEVER.moved) leverBack();
  });
$('lever').onclick = () => {
  if (!LEVER.moved) tapLever();
  LEVER.moved = false;
};
// a tap, or the big button, pulls it for you
function tapLever() {
  if (spinning || save.coins < price()) return;
  if (lessMotion.matches || window.__stop) return pullLever();
  const t0 = performance.now(),
    go = now => {
      const u = Math.min(1, (now - t0) / 200);
      leverTo(u * u);
      if (u < 1) requestAnimationFrame(go);
      else pullLever();
    };
  requestAnimationFrame(go);
}
$('spin').onclick = tapLever;
// one pull: the coins go, the club is yours, before anything moves on screen
function winClub() {
  const w = rollPrize(),
    id = w.k + '.' + w.l;
  w.nw = !save.own[id];
  save.coins -= price();
  save.spins++;
  save.dry = w.r > 1 ? 0 : save.dry + 1;
  if (w.nw) save.own[id] = { lv: 1, n: w.n - 1 };
  else save.own[id].n += w.n;
  return w;
}
$('spinS').onclick = e => {
  const n = +e.target.closest('button')?.dataset.n;
  if (n && !spinning) pullLever(Math.min(n, canPull()));
};
// a tap anywhere while the reels turn goes straight to what you won
$('slots').addEventListener('click', e => {
  if (!spinJob || performance.now() - spinJob.t0 < 250 || e.target.closest('.hd')) return;
  const j = spinJob;
  j.timers.forEach(clearTimeout);
  for (const r of reels) {
    r.getAnimations().forEach(a => a.finish());
    r.parentElement.classList.add('hit');
  }
  reels.forEach((r, i) => (r.innerHTML = j.last[i]));
  SND.slam(2);
  buzz(18);
  j.end();
});
// several pulls at once: what you won, best first, the same club added up
function haul(W) {
  const M = new Map();
  for (const w of W) {
    const id = w.k + '.' + w.l,
      q = M.get(id) || { ...w, id, n: 0, nw: false };
    q.n += w.n;
    q.nw = q.nw || w.nw;
    M.set(id, q);
  }
  const L = [...M.values()].sort((a, b) => b.r - a.r || b.nw - a.nw || b.n - a.n),
    up = L.filter(q => canUpgrade(q.k, q.l)).length;
  return `<b>${W.length} pulls</b>${up ? `${up} club${up == 1 ? '' : 's'} ready to upgrade` : 'Copies added to your bag'}<div class="haul">${L.map(
    q =>
      `<button data-go="C.${q.id}" class="r${q.r}">${clubPic(q.k, q.l)}<span>${LINES[q.l].n} ${SLOTS[q.k].toLowerCase()}</span><em>x${q.n}</em>${q.nw ? '<i class="nw">New</i>' : canUpgrade(q.k, q.l) ? '<i class="nw">Upgrade</i>' : ''}</button>`,
  ).join('')}</div>`;
}
$('won').addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b && !spinning) openBag(b.dataset.go);
});
function pullLever(many = 1) {
  if (spinning || save.coins < price()) return leverBack();
  spinning = true;
  const W = [];
  for (let i = 0; i < many && save.coins >= price(); i++) W.push(winClub());
  // the reels land on the best of them
  const w = W.reduce((a, b) => (b.r > a.r || (b.r == a.r && b.nw && !a.nw) ? b : a)),
    id = w.k + '.' + w.l,
    nw = w.nw;
  saveGame();
  slotScreen();
  $('won').innerHTML = '';
  $('slX').disabled = true;
  getAudio();
  SND.clunk();
  buzz(18);
  leverBack();
  machine('run');
  const quick = lessMotion.matches,
    next = [
      () => cellK(pick(SLOT_KEYS)),
      () => cellL(pick(['timber', 'moss', 'basalt', 'storm'])),
      () => cellN((1 + Math.random() * 4) | 0),
    ],
    last = [cellK(w.k), cellL(w.l, w.k), cellN(w.n)],
    // a good line makes you wait for the last reel
    D = quick ? [10, 10, 10] : W.length > 1 ? [700, 1150, 1700] : [1000, 1750, w.r > 2 ? 4100 : w.r > 1 ? 3400 : 2500];
  const job = (spinJob = { t0: performance.now(), timers: [], last }),
    later = (f, t) => job.timers.push(setTimeout(f, t));
  reels.forEach((r, i) => {
    const n = Math.round(D[i] / 62),
      cur = r.lastElementChild?.outerHTML || '';
    r.innerHTML = last[i] + Array.from({ length: Math.min(44, n) }, next[i]).join('') + cur;
    const top = -(Math.min(44, n) + 1) * CELL;
    r.parentElement.classList.remove('hit');
    // full speed until it hits the stop, then a hard bounce
    r.animate(
      [
        { transform: `translateY(${top}px)`, easing: 'cubic-bezier(.3,.12,.62,.92)' },
        { transform: 'translateY(30px)', offset: 1 - 260 / Math.max(300, D[i]), easing: 'cubic-bezier(.2,.8,.3,1)' },
        { transform: 'translateY(-9px)', offset: 1 - 120 / Math.max(300, D[i]) },
        { transform: 'translateY(0)' },
      ],
      { duration: D[i] },
    );
    later(
      () => {
        SND.slam(i);
        buzz(14 + i * 6);
        r.parentElement.classList.add('hit');
        if (quick) return;
        const [x, , b] = midOf(r.parentElement);
        $('mach').animate(
          [
            { transform: 'none' },
            { transform: `translate(${i - 1}px,${4 + i * 2}px)` },
            { transform: `translate(${1 - i}px,-2px)` },
            { transform: 'none' },
          ],
          { duration: 170 },
        );
        sparkAt(x, b.bottom - 4, 16 + i * 8, { a: -Math.PI / 2, wide: 2.6, v: 360 + i * 80 });
        if (i == 1 && w.r > 1) {
          machine('run hot r' + w.r);
          SND.rise((D[2] - D[1]) / 1000, w.r);
        }
      },
      quick ? 10 : D[i] - 260,
    );
    later(() => {
      r.innerHTML = last[i];
    }, D[i]);
  });
  const t0 = performance.now(),
    tick = quick ? 0 : setInterval(() => performance.now() - t0 < D[2] - 300 && SND.reel(), 88);
  job.end = () => {
    spinJob = null;
    clearInterval(tick);
    spinning = false;
    $('slX').disabled = false;
    const o = save.own[id],
      c = COST[w.r][o.lv - 1];
    $('won').innerHTML =
      W.length > 1
        ? haul(W)
        : `<div class="prize r${w.r}"><u></u>${clubPic(w.k, w.l)}</div><b>${LINES[w.l].n} ${SLOTS[w.k].toLowerCase()} x${w.n}</b>${nw ? 'New club unlocked. ' : ''}${c ? (o.n >= c ? 'Upgrade ready in your bag.' : `${o.n} of ${c} copies for level ${o.lv + 1}.`) : 'Already maxed. Trade spares for coins in your bag.'}${winButtons(`C.${w.k}.${w.l}`)}`;
    if (mode != 'slots') return;
    slotScreen();
    machine('win r' + w.r);
    $('slots').scrollTo({ top: $('mach').offsetTop - 8, behavior: quick ? 'auto' : 'smooth' });
    SND.jackpot(w.r);
    buzz([0, 20, 40, 70][w.r]);
    if (quick) return;
    const cols = RARE_COLS[w.r];
    for (let k = 0; k < [0, 1, 3, 7][w.r]; k++)
      setTimeout(() => {
        const [x, y, b] = midOf($('mach'));
        sparkAt(k ? b.left + Math.random() * b.width : x, k ? b.top + Math.random() * b.height * 0.7 : y, 46, {
          v: 520,
          cols,
          l: 1.1,
        });
        if (k) SND.pop();
      }, k * 210);
  };
  later(job.end, quick ? 60 : D[2] + 120);
}

// ===== a club levels up =====
function levelUp(k, l, from) {
  const to = from + 1,
    max = !COST[LINES[l].r][to - 1],
    A = Object.fromEntries(statPairs(k, l, from)),
    B = statPairs(k, l, to),
    F = $('forge'),
    quick = lessMotion.matches;
  $('foN').textContent = `${LINES[l].n} ${SLOTS[k].toLowerCase()}`;
  $('foP').innerHTML =
    `<u></u>${CLUBS.fullPic ? `<img src="${CLUBS.fullPic(renderer, k, l, fitOf(k))}" alt="">` : clubPic(k, l)}`;
  $('foV').textContent = `Level ${from}`;
  $('foS').innerHTML = B.map(([n, v]) => {
    const a = A[n] || 0;
    return `<div><span>${n}</span><b>${signed(a)}</b><i></i><b class="${v > a ? 'gain' : ''}">${signed(v)}</b></div>`;
  }).join('');
  F.className = 'over';
  F.hidden = false;
  $('foG').focus({ preventScroll: true });
  const hit = () => {
    F.classList.add('lit');
    $('foV').textContent = max ? 'Maxed out' : `Level ${to}`;
    SND.forge(max);
    buzz(max ? 60 : 36);
    const [x, y] = midOf($('foP'));
    sparkAt(x, y, max ? 160 : 90, { v: max ? 760 : 600, l: 1.1, cols: RARE_COLS[Math.min(3, LINES[l].r + (max ? 1 : 0))] });
    if (max && !quick)
      for (let i = 1; i < 6; i++)
        setTimeout(
          () => !F.hidden && (sparkAt(Math.random() * VW, VH * (0.12 + Math.random() * 0.4), 44, { v: 420, l: 1 }), SND.pop()),
          260 * i,
        );
  };
  if (quick) return hit();
  // the copies fly in and are hammered into the club
  const [cx, cy] = midOf($('foP')),
    n = Math.min(6, COST[LINES[l].r][from - 1]);
  for (let i = 0; i < n; i++) {
    const im = new Image(),
      a = (i / n) * 6.283 + 0.5;
    im.src = CLUBS.pic(renderer, k, l);
    im.className = 'fly';
    im.alt = '';
    F.append(im);
    im.animate(
      [
        {
          transform: `translate(${cx - 45 + Math.cos(a) * VW * 0.62}px,${cy - 45 + Math.sin(a) * VW * 0.62}px) rotate(${a * 60}deg)`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.25 },
        { transform: `translate(${cx - 45}px,${cy - 45}px) scale(.35)`, opacity: 0.9 },
      ],
      { duration: 460, delay: 120 + i * 105, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' },
    ).onfinish = () => {
      im.remove();
      if (F.hidden) return;
      SND.ratchet(i / n);
      buzz(6);
      sparkAt(cx, cy, 9, { v: 260, l: 0.5 });
    };
  }
  SND.rise((580 + n * 105) / 1000, 1);
  setTimeout(() => !F.hidden && hit(), 640 + n * 105);
}
$('foG').onclick = () => {
  $('forge').hidden = true;
  if (mode == 'bag') {
    const y = $('bag').scrollTop;
    bagScreen();
    $('bag').scrollTop = y;
  }
};
