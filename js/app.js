// Driftwood as an app: works offline, updates itself, and shows how to put it on the Home Screen
'use strict';
const dwApp = (window.dwApp = {
  installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true,
  apple: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  prompt: null,
  // With the picture running under the clock, iOS says a Home Screen app is shorter than it is, by the height of that strip.
  // When the missing part is just that strip, use the true height
  height() {
    const h = innerHeight,
      gap = screen.height - h,
      top = parseFloat(getComputedStyle(document.getElementById('apI')).height) || 0;
    // the folding iPhone keeps reporting its outer screen when open, so the widths have to agree too
    return dwApp.installed &&
      dwApp.apple &&
      innerWidth < h &&
      Math.abs(innerWidth - screen.width) < 2 &&
      top > 0 &&
      gap > 0 &&
      gap < 100
      ? screen.height
      : h;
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
  lastW = 0;
const fitApp = () => {
  const f = document.activeElement;
  if (f && f.matches('input,textarea')) return; // the keyboard is up
  const h = dwApp.height(),
    r = document.documentElement,
    i = getComputedStyle(document.getElementById('apI')),
    L = parseFloat(i.paddingLeft) || 0,
    R = parseFloat(i.paddingRight) || 0;
  r.classList.toggle('side', L + R > 0);
  if (dwApp.installed && dwApp.apple) {
    r.classList.toggle('tall', h > innerHeight);
    r.style.setProperty('--full', h + 'px');
  }
  if (h == lastH && innerWidth == lastW) return;
  lastH = h;
  lastW = innerWidth;
  dispatchEvent(new Event('resize'));
};
fitApp();
for (const e of ['resize', 'pageshow', 'orientationchange', 'focus']) addEventListener(e, fitApp);
document.addEventListener('visibilitychange', fitApp);
if (window.visualViewport) visualViewport.addEventListener('resize', fitApp);
setInterval(fitApp, 400);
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
