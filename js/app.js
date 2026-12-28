// Driftwood as an app: works offline, updates itself, and shows how to put it on the Home Screen
'use strict';
const dwApp = (window.dwApp = {
  installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true,
  apple: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  prompt: null,
  guide(asked) {
    const seen = localStorage.getItem('dwGuide');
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
    localStorage.setItem('dwGuide', '1');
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
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
try {
  navigator.storage && navigator.storage.persist && navigator.storage.persist();
} catch (e) {}
