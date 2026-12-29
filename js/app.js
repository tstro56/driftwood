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
    return dwApp.installed && dwApp.apple && innerWidth < h && top > 0 && Math.abs(gap - top) <= 8 ? screen.height : h;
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
// the page takes its height from here, and everything pinned to the screen is pinned to the page
let lastH = 0;
const fitApp = () => {
  if (!dwApp.installed || !dwApp.apple) return;
  const h = dwApp.height(),
    full = h > innerHeight;
  document.documentElement.classList.toggle('tall', full);
  document.documentElement.style.setProperty('--full', h + 'px');
  if (h == lastH) return;
  lastH = h;
  dispatchEvent(new Event('resize'));
};
fitApp();
for (const e of ['resize', 'pageshow', 'orientationchange']) addEventListener(e, fitApp);
for (const t of [100, 500, 1500]) setTimeout(fitApp, t);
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
