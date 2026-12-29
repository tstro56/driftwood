// Driftwood: playing a friend, and carrying your progress to another phone. Nothing here needs a server.
// A finished round fits in a short code: the holes, the wind and pins (one seed), and what you made on each hole
'use strict';

// add new loops at the end only, or old codes would point at the wrong holes
const MATCH_KEYS = [
    ...['L0', 'L1', 'L2', 'full', 'D0', 'D1', 'D2', 'dfull', 'H0', 'H1', 'H2', 'hfull', 'S0', 'S1', 'S2', 'sfull'],
    ...['F0', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'],
    ...['Y0', 'Y1', 'Y2', 'yfull'],
  ],
  MATCH_AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', // no I, L, O or U, so nothing looks like a number
  MATCH_TEES = ['white', 'blue', 'black'],
  MATCH_DIF = ['casual', 'club', 'tour'],
  APP_URL = 'https://tstro56.github.io/driftwood/';
const cleanName = s =>
  String(s || '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
const checkByte = B => B.reduce((a, b) => (a * 31 + b + 7) & 255, 83);
const MATCH_MAX = 5, // you and four friends on one code
  packBits = B => {
    let bits = '',
      o = '';
    for (const b of B) bits += b.toString(2).padStart(8, '0');
    while (bits.length % 5) bits += '0';
    for (let i = 0; i < bits.length; i += 5) o += MATCH_AB[parseInt(bits.slice(i, i + 5), 2)];
    return o;
  },
  packHalf = (B, s) => {
    for (let i = 0; i < s.length; i += 2) B.push(s[i] * 16 + (s[i + 1] || 0));
    B.push(checkByte(B));
    return packBits(B);
  },
  codeName = n => cleanName(n).replace(/ /g, '-').toUpperCase(),
  plainName = n =>
    cleanName(String(n).replace(/-/g, ' ').toLowerCase()).replace(/(^| )[a-z]/g, a => a.toUpperCase()) || 'Your friend',
  seedBytes = sd => [(sd >> 16) & 255, (sd >> 8) & 255, sd & 255];
// m.p is everyone who has played: a name and what they made on each hole. One player keeps the short code from before
function matchCode(m) {
  const P = m.p,
    td = MATCH_TEES.indexOf(m.tee) * 3 + MATCH_DIF.indexOf(m.dif),
    k = MATCH_KEYS.indexOf(m.key),
    cap = s => s.map(v => clamp(v, 1, 15));
  if (P.length < 2) {
    const n = codeName(P[0].nm);
    return packHalf([k, td, ...seedBytes(m.sd)], cap(P[0].s)) + (n ? '-' + n : '');
  }
  return (
    packHalf(
      [64 + k, td, ...seedBytes(m.sd), P.length],
      P.flatMap(q => cap(q.s)),
    ) +
    '-' +
    P.map(q => codeName(q.nm)).join('.')
  );
}
// a tour score to put on a friend's leaderboard: the event, and three holes against par
const eventCode = g =>
  packHalf([128, g.t * 45 + g.e, ...seedBytes(g.sd)], [...g.s.map(v => clamp(v, -7, 7) + 8), 0]) +
  (codeName(g.nm) ? '-' + codeName(g.nm) : '');
function openCodeText(text) {
  const [c, ...n] = text.replace(/[.-]+$/, '').split('-'),
    name = n.join('-');
  let bits = '';
  for (const q of c) {
    const v = MATCH_AB.indexOf(q);
    if (v < 0) return null;
    bits += v.toString(2).padStart(5, '0');
  }
  const B = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) B.push(parseInt(bits.slice(i, i + 8), 2));
  const half = (at, n) => Array.from({ length: n }, (_, i) => (i % 2 ? B[at + (i >> 1)] & 15 : B[at + (i >> 1)] >> 4)),
    good = len => B.length > len && checkByte(B.slice(0, len)) == B[len],
    sd = B[2] * 65536 + B[3] * 256 + B[4];
  if (B[0] == 128) {
    if (!good(7) || !(B[1] < 135)) return null;
    const e = B[1] % 45;
    return TOUR.events[e] ? { event: 1, t: (B[1] / 45) | 0, e, sd, s: half(5, 3).map(v => v - 8), nm: plainName(name) } : null;
  }
  const group = B[0] > 63,
    key = MATCH_KEYS[B[0] & 63],
    L = key && LOOPS[key];
  if (!L || B[1] > 8) return null;
  const N = L.h.length,
    n_ = group ? B[5] : 1,
    at = group ? 6 : 5;
  if (group && !(n_ > 1 && n_ <= MATCH_MAX)) return null;
  if (!good(at + Math.ceil((N * n_) / 2))) return null;
  const s = half(at, N * n_);
  if (s.some(v => v < 1)) return null;
  const names = group ? name.split('.') : [name];
  return {
    key,
    sd,
    tee: MATCH_TEES[(B[1] / 3) | 0],
    dif: MATCH_DIF[B[1] % 3],
    p: Array.from({ length: n_ }, (_, i) => ({ nm: plainName(names[i] || ''), s: s.slice(i * N, i * N + N) })),
  };
}
// a whole message can be pasted in: the code is found inside it
function readMatch(text) {
  const t = String(text || '').toUpperCase();
  for (const re of [/#M=([0-9A-Z.-]+)/g, /\b([0-9A-HJKMNP-TV-Z]{13,60}(?:-[0-9A-Z.-]+)?)/g])
    for (const m of t.matchAll(re)) {
      const q = openCodeText(m[1]);
      if (q) return q;
    }
  return null;
}
// the same seed always gives the same pins and wind
function matchHole(sd, j) {
  const r = seededRandom(sd * 7 + j * 131 + 5);
  r();
  return {
    sky: r() < 0.3 && W.n == 1 ? 4 : 0,
    pi: (r() * W.PINS.length) | 0,
    wa: r() * 6.283,
    ws: Math.pow(r(), 1.2) * DIFF[levelNow()].wind + (W.def.windy || (W.def.swirl ? 3 : 1)),
  };
}
const newSeed = () => (Math.random() * 16777215) | 0,
  whichHoles = key => `${COURSE[courseOf(key)]}, ${LOOPS[key].n.toLowerCase()}`,
  sumTo = (s, n) => s.slice(0, n).reduce((a, b) => a + b, 0);
// everyone else in a match. A round saved before groups had one friend
const foesOf = m => (m ? m.p || [{ nm: m.nm, s: m.s }] : []),
  total = q => sumTo(q.s, 99),
  names = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0]),
  matchId = m => `${MATCH_KEYS.indexOf(m.key)}.${m.sd}`,
  shots = n => `${n} shot${n == 1 ? '' : 's'}`;
// two friends can share a name: the second one goes on the code as Sam 2
const baseName = s => cleanName(s).replace(/ \d$/, '');
function startMatch(m) {
  const bk = (save.sl[save.bk] | 0) > 0 ? save.bk : 'std';
  round = { all: true, key: m.key, list: LOOPS[m.key].h, sc: [], bk, sd: m.sd, dif: m.dif, tee: m.tee };
  if (foesOf(m).length) round.mt = { p: foesOf(m) };
  teeHole(round.list[0]);
}

// ===== who has won what. The first finish of each match is the one that counts =====
function noteResult(nm, id, mine, theirs) {
  const k = `${nm}|${id}`;
  if (nm == 'Your friend' || save.rec[k]) return;
  save.rec = Object.fromEntries([...Object.entries(save.rec), [k, mine < theirs ? 1 : mine > theirs ? 2 : 3]].slice(-600));
}
// my own total, so a code that comes back with my name on it is known to be mine
const noteMine = (id, v) => {
  if (save.rec['*|' + id] == null) save.rec = { ...save.rec, ['*|' + id]: v };
};
function friendRecords() {
  const o = {};
  for (const k in save.rec) {
    const n = k.split('|')[0];
    if (n != '*') (o[n] ||= [0, 0, 0])[save.rec[k] - 1]++;
  }
  return Object.entries(o).sort((a, b) => sumTo(b[1], 3) - sumTo(a[1], 3) || (a[0] < b[0] ? -1 : 1));
}
const recordText = ([w, l, t]) => `${w} won, ${l} lost${t ? `, ${t} tied` : ''}`,
  headToHead = nm => {
    const r = friendRecords().find(q => q[0] == nm);
    if (!r) return '';
    const [w, l] = r[1];
    return w == l
      ? `You and ${nm} are level at ${w} each.`
      : w > l
        ? `You lead ${nm} ${w} to ${l}.`
        : `${nm} leads you ${l} to ${w}.`;
  };
// called as the last hole of any 3 or 9 goes in
function matchDone() {
  if (!round || !round.all || !round.sd || round.sc.length < round.list.length) return;
  const id = matchId(round),
    me = sumTo(round.sc, 99);
  noteMine(id, me);
  if (round.mt) for (const q of foesOf(round.mt)) noteResult(q.nm, id, me, total(q));
  saveGame();
}
// everyone in the match in order, after so many holes
function matchBoard(P, n, h) {
  const par = parOf(h.slice(0, n)),
    R = P.map(q => ({ ...q, v: sumTo(q.s, n) - par })).sort((a, b) => a.v - b.v || (a.me ? -1 : b.me ? 1 : 0));
  return `<div class="bd">${R.map(
    q =>
      `<div class="${q.me ? 'me' : ''}"><i>${1 + R.filter(x => x.v < q.v).length}</i><b>${q.me ? 'You' : q.nm}</b><small>${n < h.length ? `After ${n}` : total(q)}</small><em class="${q.v < 0 ? 'rd' : ''}">${parText(q.v)}</em></div>`,
  ).join('')}</div>`;
}
// under the scorecard while you play a friend: how you stand after each hole
function matchLine() {
  if (!round || !round.mt) return '';
  const F = foesOf(round.mt),
    n = round.sc.length,
    last = n == round.list.length;
  if (F.length > 1)
    return n
      ? matchBoard([{ me: 1, s: round.sc }, ...F], n, round.list)
      : `<p class="mtl">Best so far: ${Math.min(...F.map(total))} by ${F.reduce((a, b) => (total(b) < total(a) ? b : a)).nm}</p>`;
  const m = F[0],
    d = sumTo(round.sc, n) - sumTo(m.s, n);
  return `<p class="mtl">${
    !n
      ? `${m.nm} shot ${total(m)} here`
      : last
        ? `You ${sumTo(round.sc, n)}, ${m.nm} ${total(m)}`
        : `${m.nm} made ${m.s[n - 1]} here. ${d ? `You are ${shots(Math.abs(d))} ${d < 0 ? 'ahead' : 'behind'}` : 'You are level'}`
  }${last && headToHead(m.nm) ? `<small>${headToHead(m.nm)}</small>` : ''}</p>`;
}
const matchTitle = () => {
  const F = foesOf(round.mt),
    me = sumTo(round.sc, 99),
    top = Math.min(...F.map(total)),
    W_ = F.filter(q => total(q) == top);
  if (me < top) return [F.length > 1 ? 'You beat them all!' : `You beat ${F[0].nm}!`, 1];
  if (me > top) return [W_.length > 1 ? 'Beaten this time' : `${W_[0].nm} wins`, 0];
  return [F.length > 1 ? 'Tied for first' : 'All square', 0];
};

// ===== a friend on your tour leaderboard: a guest, who never takes a place or a prize from you =====
const guestAt = (t, e) => save.guest[tourKey(t, e)];
function guestRow(t, e, thru) {
  const g = guestAt(t, e);
  if (!g) return null;
  const v = g.s.slice(0, thru).reduce((a, b) => a + b, 0);
  return {
    v,
    html: `<div class="gst"><i></i><b>${g.nm}</b><small>${thru > 2 ? 'Friend, done' : thru ? `Friend, after ${thru}` : 'Friend'}</small><em class="${v < 0 ? 'rd' : ''}">${parText(v)}</em></div>`,
  };
}
const guestLine = (t, e, mine) => {
  const g = guestAt(t, e);
  if (!g) return '';
  const d = mine - g.s.reduce((a, b) => a + b, 0);
  return d ? (d < 0 ? ` You beat ${g.nm} by ${-d}.` : ` ${g.nm} beat you by ${d}.`) : ` You tied ${g.nm}.`;
};

// ===== sending =====
// the last screen of a round or an event offers to send it
function friendButton() {
  const ev = round && round.tour && round.over,
    ok = ev || (round && round.all && round.sd && round.sc.length >= round.list.length);
  $('eFr').hidden = !ok;
  $('eFr').textContent = ev ? 'Send my score to a friend' : round && round.mt ? 'Send it back' : 'Challenge a friend';
}
const sameName = (a, b) => cleanName(a).toLowerCase() == cleanName(b).toLowerCase(),
  myMatch = (nm = save.nick) => {
    // a full code drops its highest score to make room
    const F = [...foesOf(round.mt)].sort((a, b) => total(a) - total(b)).slice(0, MATCH_MAX - 1);
    return {
      key: round.key,
      sd: round.sd,
      tee: round.tee,
      dif: round.dif,
      p: [...F, { nm: F.some(q => sameName(q.nm, nm)) ? cleanName(nm).slice(0, 10) + ' 2' : nm, s: round.sc }],
    };
  },
  myEvent = (nm = save.nick) => ({ ...round.tour, s: myScores(), nm });
async function sendText(text, url, done) {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text, url });
      return done('');
    }
  } catch (e) {
    if (e && e.name == 'AbortError') return;
  }
  done((await copyText(url ? `${text} ${url}` : text)) ? 'Copied. Paste it into a message' : '');
}
async function copyText(t) {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch (e) {}
  const a = document.createElement('textarea');
  a.value = t;
  a.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.appendChild(a);
  a.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (e) {}
  a.remove();
  return ok;
}
let sheetMatch = null; // the match a code has opened
const closeFriends = () => {
  $('frS').hidden = true;
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
};
function friendsSheet(view, m) {
  sheetMatch = m || null;
  const L = $('frL'),
    H = $('frH'),
    G = $('frG');
  $('frE').textContent = '';
  if (view == 'send') {
    const ev = !!round.tour,
      F = foesOf(round.mt),
      T = ev ? parText(sumOf(myScores())) : sumTo(round.sc, 99),
      E = ev && TOUR.events[round.tour.e];
    H.textContent = ev ? 'Send my score' : F.length ? 'Send it back' : 'Challenge a friend';
    L.innerHTML = `<p>${
      ev
        ? `You finished ${E.n} at ${T}. Your friend can put you on their leaderboard for it.`
        : F.length
          ? `Your ${T} goes on the same code as ${names(F.map(q => q.nm))}. Up to five can play, so send it to everyone, or on to someone new.`
          : `They play the same holes with the same wind, and see if they can beat your ${T}. Up to four friends can join the same code.`
    }</p><label class="fld"><span>Your name</span><input id="frN" maxlength="12" autocomplete="off" autocapitalize="words" enterkeyhint="done"></label><p class="cdw">Code <b id="frK"></b></p>`;
    const n = $('frN'),
      make = nm => (ev ? eventCode(myEvent(nm)) : matchCode(myMatch(nm)));
    n.value = save.nick || '';
    const code = () => ($('frK').textContent = make(n.value));
    n.oninput = code;
    code();
    G.textContent = 'Send';
    G.onclick = () => {
      save.nick = cleanName(n.value);
      saveGame();
      const c = make(save.nick);
      sendText(
        `${
          ev
            ? `I finished ${E.n} at ${T} on the Driftwood tour. Put me on your leaderboard.`
            : F.length
              ? `I shot ${T} in our Driftwood match. Your turn.`
              : `I shot ${T} at ${whichHoles(round.key)} in Driftwood. Beat that.`
        } Code: ${c}`,
        APP_URL + '#m=' + c,
        s => ($('frE').textContent = s),
      );
    };
  } else if (view == 'match' && m.event) {
    const ev = TOUR.events[m.e],
      op = eventOpen(m.t, m.e);
    H.textContent = `${m.nm} on tour`;
    L.innerHTML = `<div class="frame mtf" style="background-image:url(img/h${picOf(ev.h[0])}.webp)"><b>${ev.n}</b><span>The tour, ${TOUR.tiers[m.t].n}</span></div><p><b>${m.nm} finished at ${parText(sumOf(m.s))}.</b> Add them and they play alongside you on the leaderboard for this event. They never take your place or your prize.${op ? '' : ' You have not opened this event yet, so they will be waiting there.'}</p>`;
    G.textContent = 'Add to my leaderboard';
    G.onclick = () => {
      save.guest = { ...save.guest, [tourKey(m.t, m.e)]: { nm: m.nm, s: m.s, sd: m.sd } };
      saveGame();
      SND.tick();
      closeFriends();
      wipeTo(() => {
        tourSeason = seasonOf(m.e);
        tourScreen(m.t, 'events');
        if (op) eventCard(m.e);
      }, true);
    };
  } else if (view == 'match') {
    const id = matchId(m),
      h = LOOPS[m.key].h,
      rec = save.rec['*|' + id],
      like = q => rec != null && sameName(baseName(q.nm), baseName(save.nick) || 'Your friend'),
      own = m.p.length == 1 && like(m.p[0]) && total(m.p[0]) == rec, // the code you sent yourself
      exact = m.p.findIndex(q => like(q) && total(q) == rec),
      my = m.p.length < 2 ? -1 : exact >= 0 ? exact : m.p.findIndex(like),
      F = m.p.filter((q, i) => i != my),
      best = Math.min(...F.map(total));
    // it has come back with new scores on it: settle up, and keep the scores that count
    if (my >= 0) {
      const mine = m.p[my],
        lead = total(mine) < best;
      for (const q of F) noteResult(q.nm, id, total(mine), total(q));
      saveGame();
      H.textContent = lead
        ? F.length > 1
          ? 'You are winning'
          : `You beat ${F[0].nm}`
        : total(mine) == best
          ? 'All square'
          : `${F.find(q => total(q) == best).nm} beat you`;
      L.innerHTML = `<p><b>${whichHoles(m.key)}.</b> ${TEE[m.tee].n} tees, ${DIFF[m.dif].n}.</p>${matchBoard([{ me: 1, s: mine.s }, ...F], h.length, h)}<p>${F.map(q => headToHead(q.nm)).join(' ')}</p>`;
    } else if (own) {
      H.textContent = 'This is your own code';
      L.innerHTML = `<p><b>${whichHoles(m.key)}.</b> You shot ${rec}. Send it to a friend, and their score comes back to you on the same code.</p>`;
    } else {
      H.textContent = F.length > 1 ? `Play ${F.length} friends` : `Play ${F[0].nm}`;
      L.innerHTML =
        `<div class="frame mtf" style="background-image:url(img/h${picOf(h[0])}.webp)"><b>${COURSE[courseOf(m.key)]}</b><span>${LOOPS[m.key].n}</span></div>` +
        (F.length > 1 ? matchBoard(F, h.length, h) : `<p><b>${F[0].nm} shot ${best}, ${vsPar(best - parOf(h))}.</b></p>`) +
        `<p>${TEE[m.tee].n} tees, ${DIFF[m.dif].n}. You get the same pins and the same wind.</p>`;
    }
    G.textContent = my >= 0 || own ? 'Play it again' : 'Tee off';
    G.onclick = () => {
      if (roundGoing() && G.textContent != 'End it and tee off') {
        $('frE').textContent = 'You have a round going. This ends it.';
        G.textContent = 'End it and tee off';
        return;
      }
      SND.tick();
      closeFriends();
      wipeTo(() => startMatch({ ...m, p: own ? [] : F }));
    };
  } else {
    const R_ = friendRecords();
    H.textContent = 'Play a friend';
    L.innerHTML =
      `<p><b>Got a code?</b> Type it or paste the whole message.</p><label class="fld"><span>Code</span><input id="frC" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"></label><button class="set2" id="frO">Open it</button><p class="or"><b>Want to start one?</b> Play 3 or 9 holes. At the end, tap Challenge a friend to send your score.</p>` +
      (R_.length
        ? `<p class="or"><b>Against friends</b></p>${R_.slice(0, 5)
            .map(([n, r]) => `<div class="ln"><span>${n}</span><b>${recordText(r)}</b></div>`)
            .join('')}`
        : '');
    const open = () => {
      const q = readMatch($('frC').value);
      if (q) friendsSheet('match', q);
      else $('frE').textContent = 'That code does not work. Check for a missing letter.';
    };
    $('frO').onclick = open;
    $('frC').onkeydown = e => e.key == 'Enter' && open();
    G.textContent = 'Pick my holes';
    G.onclick = () => {
      closeFriends();
      wipeTo(() => {
        homeScreen();
        openSetup();
      });
    };
  }
  $('frS').hidden = false;
}
$('frX').onclick = closeFriends;
$('frS').onclick = e => e.target == $('frS') && closeFriends();
$('eFr').onclick = () => {
  SND.tick();
  friendsSheet('send');
};
// opened from a friend's link
function openLink() {
  if (!/^#m=/i.test(location.hash)) return false;
  const m = readMatch(location.hash);
  try {
    history.replaceState(null, '', location.pathname);
  } catch (e) {}
  if (m) friendsSheet('match', m);
  else {
    friendsSheet();
    $('frE').textContent = 'That link lost part of its code. Ask for it again, or paste the code here.';
  }
  return true;
}

// a link opened while the game is already up
addEventListener('hashchange', () => mode == 'home' && openLink());

// ===== moving your progress to another phone =====
const b64 = {
  to: u => {
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  from: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
};
async function squeeze(u, kind) {
  const q = new Blob([u]).stream().pipeThrough(kind);
  return new Uint8Array(await new Response(q).arrayBuffer());
}
async function progressCode() {
  const u = new TextEncoder().encode(JSON.stringify({ ...save, run: null, trn: null, tru: null }));
  try {
    return 'DW1.' + b64.to(await squeeze(u, new CompressionStream('deflate-raw')));
  } catch (e) {
    return 'DW0.' + b64.to(u);
  }
}
async function readProgress(text) {
  // as pasted first, in case other words follow it; then with the line breaks some mail apps add taken out
  const T = String(text || '');
  return (await openCode(T)) || (await openCode(T.replace(/\s+/g, '')));
}
async function openCode(text) {
  const m = text.match(/DW([01])\.([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    let u = b64.from(m[2]);
    if (m[1] == 1) u = await squeeze(u, new DecompressionStream('deflate-raw'));
    const o = JSON.parse(new TextDecoder().decode(u));
    return goodSave(o) ? o : null;
  } catch (e) {
    return null;
  }
}
function moveSheet() {
  const G = $('frG');
  $('frH').textContent = 'Move my progress';
  $('frE').textContent = '';
  $('frL').innerHTML =
    `<p><b>On the old one:</b> copy your code. It holds your clubs, coins, levels and trophies.</p><button class="set2" id="mvC">Copy my code</button><p class="or"><b>On the new one:</b> paste it here.</p><label class="fld"><span>Code</span><textarea id="mvT" rows="2" autocomplete="off" spellcheck="false"></textarea></label>`;
  let mine = '';
  progressCode().then(c => (mine = c));
  $('mvC').onclick = async () => {
    const ok = await copyText(mine || (mine = await progressCode()));
    if (!ok) {
      $('mvT').value = mine;
      $('mvT').select();
    }
    $('frE').textContent = ok
      ? 'Copied. Send it to yourself, then paste it on the new one.'
      : 'Hold on the code below and choose Copy.';
  };
  G.textContent = 'Bring it in';
  G.onclick = async () => {
    const o = await readProgress($('mvT').value);
    if (!o) return ($('frE').textContent = 'That is not a full progress code. Copy it again and paste all of it.');
    // a round waiting on this phone stays waiting
    const { run, trn, tru } = save;
    takeCloud(o, false);
    save.run ||= run;
    save.trn ||= trn;
    save.tru ||= tru;
    saveGame();
    closeFriends();
    hubScreen('rewards');
    setTimeout(
      () => toast(ballPicTag(), 'Welcome back', `Level ${levelAt(save.xp).n}, ${save.coins.toLocaleString('en-US')} coins`),
      60,
    );
  };
  $('frS').hidden = false;
}
