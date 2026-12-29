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
function matchCode(m) {
  const B = [MATCH_KEYS.indexOf(m.key), MATCH_TEES.indexOf(m.tee) * 3 + MATCH_DIF.indexOf(m.dif)];
  B.push((m.sd >> 16) & 255, (m.sd >> 8) & 255, m.sd & 255);
  const s = m.s.map(v => Math.min(15, v));
  for (let i = 0; i < s.length; i += 2) B.push(s[i] * 16 + (s[i + 1] || 0));
  B.push(checkByte(B));
  let bits = '',
    o = '';
  for (const b of B) bits += b.toString(2).padStart(8, '0');
  while (bits.length % 5) bits += '0';
  for (let i = 0; i < bits.length; i += 5) o += MATCH_AB[parseInt(bits.slice(i, i + 5), 2)];
  const n = cleanName(m.nm).replace(/ /g, '-').toUpperCase();
  return o + (n ? '-' + n : '');
}
// a whole message can be pasted in: the code is found inside it
function readMatch(text) {
  const t = String(text || '').toUpperCase(),
    at = t.match(/#M=([0-9A-Z-]+)/) || t.match(/\b([0-9A-HJKMNP-TV-Z]{13,18}(?:-[0-9A-Z-]+)?)\b/);
  if (!at) return null;
  const [c, ...n] = at[1].split('-');
  let bits = '';
  for (const q of c) {
    const v = MATCH_AB.indexOf(q);
    if (v < 0) return null;
    bits += v.toString(2).padStart(5, '0');
  }
  const B = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) B.push(parseInt(bits.slice(i, i + 8), 2));
  const key = MATCH_KEYS[B[0]],
    L = key && LOOPS[key];
  if (!L || B[1] > 8) return null;
  const N = L.h.length,
    len = 5 + Math.ceil(N / 2);
  if (B.length < len + 1 || checkByte(B.slice(0, len)) != B[len]) return null;
  const s = [];
  for (let i = 0; i < N; i++) s.push(i % 2 ? B[5 + (i >> 1)] & 15 : B[5 + (i >> 1)] >> 4);
  if (s.some(v => v < 1)) return null;
  const nm = cleanName(n.join(' ').toLowerCase()).replace(/(^| )[a-z]/g, a => a.toUpperCase());
  return {
    key,
    sd: B[2] * 65536 + B[3] * 256 + B[4],
    tee: MATCH_TEES[(B[1] / 3) | 0],
    dif: MATCH_DIF[B[1] % 3],
    s,
    nm: nm || 'Your friend',
  };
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
function startMatch(m) {
  const bk = (save.sl[save.bk] | 0) > 0 ? save.bk : 'std';
  round = { all: true, key: m.key, list: LOOPS[m.key].h, sc: [], bk, sd: m.sd, dif: m.dif, tee: m.tee, mt: { nm: m.nm, s: m.s } };
  teeHole(round.list[0]);
}
// under the scorecard while you play a friend: how you stand after each hole
function matchLine() {
  const m = round && round.mt,
    n = round ? round.sc.length : 0;
  if (!m) return '';
  const d = sumTo(round.sc, n) - sumTo(m.s, n),
    gap = Math.abs(d),
    by = `${gap} shot${gap == 1 ? '' : 's'}`,
    last = n == round.list.length,
    text = !n
      ? `${m.nm} shot ${sumTo(m.s, 99)} here`
      : last
        ? `You ${sumTo(round.sc, n)}, ${m.nm} ${sumTo(m.s, 99)}`
        : `${m.nm} made ${m.s[n - 1]} here. ${d ? `You are ${by} ${d < 0 ? 'ahead' : 'behind'}` : 'You are level'}`;
  return `<p class="mtl">${text}</p>`;
}
const matchTitle = () => {
  const d = sumTo(round.sc, 99) - sumTo(round.mt.s, 99);
  return d < 0 ? [`You beat ${round.mt.nm}!`, 1] : d ? [`${round.mt.nm} wins`, 0] : ['All square', 0];
};

// ===== sending =====
const myMatch = () => ({ key: round.key, sd: round.sd, tee: round.tee, dif: round.dif, s: round.sc, nm: save.nick });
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
    H.textContent = round.mt ? 'Send it back' : 'Challenge a friend';
    L.innerHTML = `<p>They play the same holes with the same wind, and see if they can beat your ${sumTo(round.sc, 99)}.</p><label class="fld"><span>Your name</span><input id="frN" maxlength="12" autocomplete="off" autocapitalize="words" enterkeyhint="done"></label><p class="cdw">Code <b id="frK"></b></p>`;
    const n = $('frN');
    n.value = save.nick || '';
    const code = () => ($('frK').textContent = matchCode({ ...myMatch(), nm: n.value }));
    n.oninput = code;
    code();
    G.textContent = 'Send';
    G.onclick = () => {
      save.nick = cleanName(n.value);
      saveGame();
      const c = matchCode(myMatch()),
        t = sumTo(round.sc, 99);
      sendText(
        `${round.mt ? `I shot ${t} in our Driftwood match. Your turn.` : `I shot ${t} at ${whichHoles(round.key)} in Driftwood. Beat that.`} Code: ${c}`,
        APP_URL + '#m=' + c,
        s => ($('frE').textContent = s),
      );
    };
  } else if (view == 'match') {
    H.textContent = `Play ${m.nm}`;
    L.innerHTML = `<div class="frame mtf" style="background-image:url(img/h${picOf(LOOPS[m.key].h[0])}.webp)"><b>${COURSE[courseOf(m.key)]}</b><span>${LOOPS[m.key].n}</span></div><p><b>${m.nm} shot ${sumTo(m.s, 99)}, ${vsPar(sumTo(m.s, 99) - parOf(LOOPS[m.key].h))}.</b> ${TEE[m.tee].n} tees, ${DIFF[m.dif].n}. You get the same pins and the same wind.</p>`;
    G.textContent = 'Tee off';
    G.onclick = () => {
      if (roundGoing() && G.textContent != 'End it and tee off') {
        $('frE').textContent = 'You have a round going. This ends it.';
        G.textContent = 'End it and tee off';
        return;
      }
      SND.tick();
      closeFriends();
      wipeTo(() => startMatch(m));
    };
  } else {
    H.textContent = 'Play a friend';
    L.innerHTML = `<p><b>Got a code?</b> Type it or paste the whole message.</p><label class="fld"><span>Code</span><input id="frC" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"></label><button class="set2" id="frO">Open it</button><p class="or"><b>Want to start one?</b> Play 3 or 9 holes. At the end, tap Challenge a friend to send your score.</p>`;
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
  const m = /^#m=/i.test(location.hash) && readMatch(location.hash);
  if (!m) return false;
  try {
    history.replaceState(null, '', location.pathname);
  } catch (e) {}
  friendsSheet('match', m);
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
