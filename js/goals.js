// Driftwood: Goals and the balls and trails they unlock.
'use strict';

// ===== goals: each one unlocks a ball or a trail =====
const onceGoal = k => s => [Math.min(s.k[k] | 0, 1), 1],
  parCount = s => W.HOLES.filter((h, i) => s.bests[i] && s.bests[i] <= h.par).length,
  birdieCount = s => W.HOLES.filter((h, i) => i < 9 && s.bests[i] && s.bests[i] < h.par).length;
const GOALS = [
  ['bird', 'First birdie', 'Make a birdie on any hole', s => [Math.min(1, (s.k.bird | 0) + birdieCount(s)), 1], 'ball', 'maize'],
  ['pars', 'Steady hands', 'Make par or better on 5 different holes', s => [Math.min(5, parCount(s)), 5], 'trail', 'lake'],
  ['fw', 'Fairway finder', 'Hit 10 fairways off the tee', s => [Math.min(10, s.k.fw | 0), 10], 'ball', 'stripe'],
  ['long', 'From downtown', 'Hole a putt of 30 feet or more', onceGoal('long'), 'trail', 'glacier'],
  ['stick', 'Dart', 'From 100 yards or more, stop it within 5 feet', onceGoal('stick'), 'ball', 'poppy'],
  ['far', 'Big stick', 'Hit a drive of 300 yards', s => [Math.min(300, s.k.far | 0), 300], 'trail', 'poppy'],
  ['one', 'Hot putter', 'One-putt 3 holes in a row', s => [Math.min(3, s.k.oneB | 0), 3], 'trail', 'dash'],
  ['L0', 'Holes 1 to 3 tamed', 'Finish holes 1 to 3 at Evergreen at par or better', onceGoal('L0'), 'ball', 'moss'],
  ['L1', 'Holes 4 to 6 tamed', 'Finish holes 4 to 6 at Evergreen at par or better', onceGoal('L1'), 'trail', 'moss'],
  ['L2', 'Holes 7 to 9 tamed', 'Finish holes 7 to 9 at Evergreen at par or better', onceGoal('L2'), 'ball', 'dusk'],
  ['nine', 'The long walk', 'Finish all 9 holes', onceGoal('nine'), 'trail', 'dusk'],
  ['drive4', 'All in', 'Drive the green on Gamble', onceGoal('drive4'), 'trail', 'gold'],
  ['sand', 'Sandy par', 'Save par after hitting out of a bunker', onceGoal('sand'), 'ball', 'sand'],
  ['chip', 'Who needs a putter', 'Hole a shot from off the green', onceGoal('chip'), 'ball', 'twotone'],
  ['d3', 'Regular', 'Finish 3 daily challenges', s => [Math.min(3, s.k.days | 0), 3], 'ball', 'checker'],
  ['d7', 'Seven straight', 'Finish the daily 7 days in a row', s => [Math.min(7, s.k.strB | 0), 7], 'trail', 'rainbow'],
  ['gorge', 'Over the edge', 'Birdie the Gorge from the long tees', onceGoal('gorge'), 'ball', 'granite'],
  ['eagle', 'Eagle', 'Finish a hole in two under par', onceGoal('eagle'), 'trail', 'fire'],
  ['all', 'Nine for nine', 'Birdie every hole at Evergreen', s => [birdieCount(s), 9], 'ball', 'marble'],
  ['under', 'Red number', 'Finish all 9 holes under par', onceGoal('under'), 'ball', 'gold'],
  ['arch', 'Threading it', 'Fly a ball through The Arch', onceGoal('arch'), 'trail', 'dust'],
  ['rock', 'Friendly bounce', 'Hit the rock at Red Rock and still make par', onceGoal('rock'), 'ball', 'glyph'],
  ['D0', 'Red Rock, holes 1 to 3', 'Finish holes 1 to 3 at Red Rock at par or better', onceGoal('D0'), 'ball', 'terra'],
  ['D1', 'Red Rock, holes 4 to 6', 'Finish holes 4 to 6 at Red Rock at par or better', onceGoal('D1'), 'trail', 'turq'],
  ['D2', 'Red Rock, holes 7 to 9', 'Finish holes 7 to 9 at Red Rock at par or better', onceGoal('D2'), 'trail', 'ember'],
  ['dn', 'Desert crossing', 'Finish all 9 holes at Red Rock', onceGoal('dn'), 'ball', 'turq'],
  [
    'dall',
    'Desert birdwatcher',
    'Birdie every hole at Red Rock',
    s => [W.HOLES.filter((h, i) => i > 8 && i < 18 && s.bests[i] && s.bests[i] < h.par).length, 9],
    'trail',
    'moon',
  ],
  ['du', 'Under the stars', 'Finish all 9 holes at Red Rock under par', onceGoal('du'), 'ball', 'night'],
  ['tour', 'Tour card', 'Any 3 or 9 holes at par or better, on Hard from the long tees', onceGoal('tour'), 'trail', 'comet'],
  ['bridge', 'Drive-through', 'Hit a ball through the covered bridge', onceGoal('bridge'), 'ball', 'barn'],
  ['cornp', 'Out of the maze', 'Hit from the corn and still make par', onceGoal('cornp'), 'trail', 'straw'],
  ['H0', 'Harvest, holes 1 to 3', 'Finish holes 1 to 3 at Harvest at par or better', onceGoal('H0'), 'ball', 'candycorn'],
  ['H1', 'Harvest, holes 4 to 6', 'Finish holes 4 to 6 at Harvest at par or better', onceGoal('H1'), 'trail', 'leaves'],
  ['H2', 'Harvest, holes 7 to 9', 'Finish holes 7 to 9 at Harvest at par or better', onceGoal('H2'), 'ball', 'pumpkin'],
  [
    'hall',
    'Trick or treat',
    'Birdie every hole at Harvest',
    s => [W.HOLES.filter((h, i) => i > 17 && i < 27 && s.bests[i] && s.bests[i] < h.par).length, 9],
    'ball',
    'eyeball',
  ],
  ['hu', 'Nothing to fear', 'Finish all 9 holes at Harvest under par', onceGoal('hu'), 'trail', 'ghost'],
  ['schuss', 'Runaway train', 'Hit a drive of 480 yards on Runaway', onceGoal('schuss'), 'trail', 'avalanche'],
  ['skate', 'On thin ice', 'Hit from the ice and still make par', onceGoal('skate'), 'ball', 'ice'],
  ['S0', 'Frostline, holes 1 to 3', 'Finish holes 1 to 3 at Frostline at par or better', onceGoal('S0'), 'ball', 'flake'],
  ['S1', 'Frostline, holes 4 to 6', 'Finish holes 4 to 6 at Frostline at par or better', onceGoal('S1'), 'trail', 'powder'],
  ['S2', 'Frostline, holes 7 to 9', 'Finish holes 7 to 9 at Frostline at par or better', onceGoal('S2'), 'ball', 'sweater'],
  [
    'sall',
    'King of the mountain',
    'Birdie every hole at Frostline',
    s => [W.HOLES.filter((h, i) => i > 26 && i < 36 && s.bests[i] && s.bests[i] < h.par).length, 9],
    'ball',
    'borealis',
  ],
  ['su', 'Snow day', 'Finish all 9 holes at Frostline under par', onceGoal('su'), 'trail', 'borealis'],
  ['yn', 'Home course', 'Finish all 9 holes at Yosemite Lakes', onceGoal('yn'), 'ball', 'homelake'],
  ['ylake', 'Dry feet', 'Par or better on The Peninsula from the long tees', onceGoal('ylake'), 'trail', 'drygrass'],
  ['yu', 'Club champion', 'Finish all 9 holes at Yosemite Lakes under par', onceGoal('yu'), 'trail', 'homelight'],
  [
    'yall',
    'Local knowledge',
    'Birdie every hole at Yosemite Lakes',
    s => [W.HOLES.filter((h, i) => i > 62 && s.bests[i] && s.bests[i] < h.par).length, 9],
    'ball',
    'foothill',
  ],
  ['ace', 'Hole in one', 'Hole a tee shot', onceGoal('ace'), 'ball', 'ace'],
].map(a => ({ id: a[0], n: a[1], d: a[2], p: a[3], t: a[4], v: a[5] }));
const LOOK_WORD = { ball: 'ball', trail: 'streak' };
const prizeN = g => `${(g.t == 'ball' ? BALLS : TRAILS)[g.v][0]} ${LOOK_WORD[g.t]}`,
  owned = (t, v) =>
    v == 'white' || v == 'cream' || !!save.pt[t + '.' + v] || GOALS.some(g => g.t == t && g.v == v && save.got[g.id]);
function checkGoals() {
  const w = GOALS.filter(g => {
    if (save.got[g.id]) return false;
    const [a, b] = g.p(save);
    return a >= b;
  });
  if (w.length) {
    save.got = { ...save.got };
    for (const g of w) save.got[g.id] = 1;
    save.fresh = (save.fresh | 0) + w.length;
  }
  return w;
}
const swatch = (t, v) =>
  t == 'ball' ? `<img src="${ballPic(v)}" alt="">` : `<i class="trl" style="background:${trailCss(v)}"></i>`;
const prizes = w =>
  w
    .map(
      g =>
        `<div class="ln win">${swatch(g.t, g.v)}<span><b>${g.n}</b><br>You won the ${prizeN(g)}</span>${winButtons(g.t + '.' + g.v)}</div>`,
    )
    .join('');
// something worth a goal happened mid-hole: keep it and say so, the prize waits on the result screen
let toastTimer;
function toast(pic, title, text) {
  $('toast').innerHTML = `${pic}<span><b>${title}</b><br>${text}</span>`;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    $('toast').hidden = true;
  }, 3600);
}
// a moment later, because redrawing a screen clears any message
const setToast = l => setTimeout(() => toast(clubPic('driver', l), `${LINES[l].n} set complete`, `${SETS[l].d}.`), 60);
function feat(k, v = 1) {
  if (v === 1 && save.k[k]) return;
  save.k[k] = Math.max(save.k[k] | 0, v);
  const w = checkGoals();
  if (!w.length) return;
  pendingWins = [...pendingWins, ...w];
  saveGame();
  const g = w[0];
  $('toast').innerHTML = `${swatch(g.t, g.v)}<span><b>${g.n}</b><br>You won the ${prizeN(g)}</span>`;
  $('toast').hidden = false;
  SND.win(2);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    $('toast').hidden = true;
  }, 3600);
}
let pendingWins = [];
function goalsScreen() {
  show('goals');
  mode = 'goals';
  save.fresh = 0;
  saveGame();
  const n = GOALS.filter(g => save.got[g.id]).length,
    part = g => {
      const [a, b] = g.p(save);
      return a / b;
    };
  $('gL').innerHTML =
    `<p class="tuN"><b>${n} of ${GOALS.length} done</b>Each one wins a new ball design or a new streak behind your ball.</p>` +
    [...GOALS]
      .sort((a, b) => (save.got[a.id] | 0) - (save.got[b.id] | 0) || part(b) - part(a))
      .map(g => {
        const ok = save.got[g.id],
          [a, b] = g.p(save);
        return `<div class="goal${ok ? ' ok' : ''}">${swatch(g.t, g.v)}<div><b>${g.n}</b><small>${g.d}</small>${ok ? `<em>Done. ${prizeN(g)}</em>` : b > 1 ? `<u><i style="width:${(a / b) * 100}%"></i></u><em>${a} of ${b}</em>` : ''}</div>${ok ? `<button class="use" data-bag="${g.t}.${g.v}">See it</button>` : ''}</div>`;
      })
      .join('');
}
$('gL').onclick = e => {
  const b = e.target.closest('[data-bag]');
  if (b) openBag(b.dataset.bag);
};
