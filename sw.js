// keeps the whole game on the phone. A new version is fetched in the background and used the next time the game opens
const V = 'driftwood-53be37afea',
  FILES = ["./", "fonts/j5.woff2", "fonts/j6.woff2", "fonts/j7.woff2", "fonts/ls4.woff2", "fonts/ls9.woff2", "img/bar.webp", "img/blot-lake.webp", "img/blot-maize.webp", "img/blot-pale.webp", "img/dab-lake.webp", "img/dab-maize.webp", "img/dab-night.webp", "img/dab-pale.webp", "img/dab-red.webp", "img/edge.webp", "img/h1.webp", "img/h10.webp", "img/h11.webp", "img/h12.webp", "img/h13.webp", "img/h14.webp", "img/h15.webp", "img/h16.webp", "img/h17.webp", "img/h18.webp", "img/h19.webp", "img/h2.webp", "img/h20.webp", "img/h21.webp", "img/h22.webp", "img/h23.webp", "img/h24.webp", "img/h25.webp", "img/h26.webp", "img/h27.webp", "img/h28.webp", "img/h29.webp", "img/h3.webp", "img/h30.webp", "img/h31.webp", "img/h32.webp", "img/h33.webp", "img/h34.webp", "img/h35.webp", "img/h36.webp", "img/h4.webp", "img/h5.webp", "img/h6.webp", "img/h64.webp", "img/h65.webp", "img/h66.webp", "img/h67.webp", "img/h68.webp", "img/h69.webp", "img/h7.webp", "img/h70.webp", "img/h71.webp", "img/h72.webp", "img/h8.webp", "img/h9.webp", "img/line-maize.webp", "img/line-red.webp", "img/paper.webp", "img/spot-maize.webp", "img/spot-pale.webp", "img/spot-red.webp", "img/stroke-maize.webp", "img/stroke-night.webp", "img/stroke-red.webp", "img/sweep-night.webp", "img/sweep-red.webp", "js/app.js", "js/bag.js", "js/ball.js", "js/camera.js", "js/celebrate.js", "js/challenges.js", "js/club-models.js", "js/club-parts.js", "js/effects.js", "js/evergreen.js", "js/flip.js", "js/friends.js", "js/frost.js", "js/goals.js", "js/harvest.js", "js/hole.js", "js/hubs.js", "js/input.js", "js/learn.js", "js/levels.js", "js/main.js", "js/red-rock.js", "js/rounds.js", "js/save.js", "js/scene.js", "js/screens.js", "js/settings.js", "js/slots.js", "js/sound.js", "js/swing.js", "js/three.min.js", "js/tour.js", "js/trail.js", "js/trophies.js", "js/world.js", "js/yosemite-data.js", "js/yosemite.js", "lake-180.png", "lake-192.png", "manifest.webmanifest", "style.css"];
addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(V)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => skipWaiting()),
  ),
);
addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(n => n != V && n.startsWith('driftwood-')).map(n => caches.delete(n))))
      .then(() => clients.claim()),
  ),
);
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // the test copy lives in its own folder and looks after itself
  if ('driftwood-' == 'driftwood-' && u.pathname.startsWith('/driftwood/test/')) return;
  // the video asks for pieces of the file, which the cache cannot give, so it comes from the network
  if (e.request.method != 'GET' || u.origin != location.origin || u.pathname.endsWith('.mp4')) return;
  e.respondWith(
    caches
      .open(V)
      .then(c => c.match(e.request.mode == 'navigate' ? './' : e.request, { ignoreSearch: true }))
      .then(r => r || fetch(e.request)),
  );
});
