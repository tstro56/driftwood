// Driftwood as an app: works offline, updates itself, and shows how to put it on the Home Screen
'use strict';
const dwApp = (window.dwApp = {
  installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true,
  apple: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  prompt: null,
  // With the picture running under the clock, iOS makes a Home Screen app's page too short by the height of that strip.
  // Stretching the page fills it, and iOS then reports the full height. So never decide this from innerHeight: that undoes itself
  // and flips on every frame. It is decided from the phone's own fixed size, and stays decided until the width changes.
  tallAt: 0,
  height() {
    const w = innerWidth;
    if (dwApp.tallAt != w) {
      dwApp.tallAt = 0;
      const top = parseFloat(getComputedStyle(document.getElementById('apI')).height) || 0;
      // the folding iPhone keeps reporting its outer screen when open, so the widths have to agree
      if (dwApp.installed && dwApp.apple && top > 0 && screen.height > screen.width && Math.abs(w - screen.width) < 2)
        dwApp.tallAt = w;
    }
    return dwApp.tallAt ? screen.height : innerHeight;
  },
  guide(asked) {
    let seen = null;
    try {
      seen = localStorage.getItem('dwGuide');
    } catch (e) {}
    if (dwApp.installed || (!asked && (seen || !matchMedia('(pointer: coarse)').matches))) return;
    const s = document.getElementById('apS'),
      v = document.getElementById('apV'),
      go = document.getElementById('apG');
    document.getElementById('apT').textContent = dwApp.apple
      ? 'It plays full screen from there, and that is where your progress is kept. So add it before you start.'
      : dwApp.prompt
        ? 'It plays full screen from there, with its own icon.'
        : 'Open your browser menu and choose Add to Home screen or Install app.';
    v.hidden = !dwApp.apple;
    if (dwApp.apple) {
      v.preload = 'auto';
      v.play().catch(() => (v.controls = true));
    }
    go.hidden = !dwApp.prompt;
    s.hidden = false;
  },
  close() {
    document.getElementById('apS').hidden = true;
    document.getElementById('apV').pause();
    try {
      localStorage.setItem('dwGuide', '1');
    } catch (e) {}
    setTimeout(welcome, 400);
  },
});
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  dwApp.prompt = e;
  if (!document.getElementById('apS').hidden) dwApp.guide(true);
});
document.getElementById('apG').onclick = async () => {
  const p = dwApp.prompt;
  dwApp.prompt = null;
  dwApp.close();
  if (p) await p.prompt();
};
document.getElementById('apX').onclick = dwApp.close;
// the page takes its height from here, and everything pinned to the screen is pinned to the page.
// iOS changes the size after launch, after a fold and after a trip to another app, often without saying so, so this keeps looking
let lastH = 0,
  lastW = 0,
  changes = [];
const fitApp = () => {
  const f = document.activeElement;
  if (f && f.matches('input,textarea')) return; // the keyboard is up
  const h = dwApp.height();
  if (h == lastH && innerWidth == lastW) return;
  // a real phone changes size a few times at most; anything faster is a loop, so hold still
  const now = performance.now();
  changes = changes.filter(t => now - t < 3000);
  if (changes.length > 5) return;
  changes.push(now);
  lastH = h;
  lastW = innerWidth;
  const r = document.documentElement;
  r.classList.toggle('tall', !!dwApp.tallAt);
  if (dwApp.tallAt) r.style.setProperty('--full', h + 'px');
  dispatchEvent(new Event('resize'));
};
const fitSides = () => {
  const i = getComputedStyle(document.getElementById('apI'));
  document.documentElement.classList.toggle('side', (parseFloat(i.paddingLeft) || 0) + (parseFloat(i.paddingRight) || 0) > 0);
};
fitApp();
fitSides();
for (const e of ['resize', 'pageshow', 'orientationchange', 'focus'])
  addEventListener(e, () => {
    fitApp();
    fitSides();
  });
document.addEventListener('visibilitychange', fitApp);
setInterval(() => {
  fitApp();
  fitSides();
}, 500);
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker,
    had = !!sw.controller;
  sw.register('sw.js').catch(() => {});
  // a new version has arrived: start it now if you are only looking at the front screen, otherwise next time
  sw.addEventListener('controllerchange', () => {
    if (had && typeof mode != 'undefined' && mode == 'home' && !document.querySelector('.over:not([hidden])')) location.reload();
  });
}
try {
  navigator.storage && navigator.storage.persist && navigator.storage.persist();
} catch (e) {}
