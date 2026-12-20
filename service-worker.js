// Offline support: caches every file the game needs on install and serves them cache-first.
// To release an update, bump CACHE_VERSION so phones and tablets fetch the new files.

const CACHE_VERSION = 'dragon-watch-v24';

// Keep in step with the project files: tests/offline.test.js fails if one is missing.
const APP_FILES = [
  './',
  './index.html',
  './style.css',
  './dialog.css',
  './menu.css',
  './map.css',
  './menu-panels.css',
  './manifest.webmanifest',
  './fonts/fredoka-latin.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/main.js',
  './src/page-events.js',
  './src/storage.js',
  './src/ui.js',
  './src/updates.js',
  './src/version.js',
  './src/splash.js',
  './src/sound/feedback.js',
  './src/sound/haptics.js',
  './src/sound/music-score.js',
  './src/sound/music.js',
  './src/sound/sound.js',
  './src/sound/sounds.js',
  './src/sound/synth.js',
  './src/level-dialogs.js',
  './src/level-flow.js',
  './src/loop.js',
  './src/menu/countdown.js',
  './src/menu/dom.js',
  './src/menu/home-view.js',
  './src/menu/map-view.js',
  './src/menu/menu.js',
  './src/menu/rewards-view.js',
  './src/menu/settings-view.js',
  './src/menu/shop-view.js',
  './src/menu/spin-view.js',
  './src/game/board.js',
  './src/game/boosters.js',
  './src/game/chests.js',
  './src/game/combat.js',
  './src/game/crate-route.js',
  './src/game/config.js',
  './src/game/dragon.js',
  './src/game/events.js',
  './src/game/game.js',
  './src/game/hints.js',
  './src/game/level.js',
  './src/game/meta.js',
  './src/game/mystery.js',
  './src/game/outcome.js',
  './src/game/path.js',
  './src/game/pile.js',
  './src/game/plaza.js',
  './src/game/random-events.js',
  './src/game/rewards.js',
  './src/game/save-data.js',
  './src/game/speech.js',
  './src/game/snapshot.js',
  './src/game/tips.js',
  './src/game/util.js',
  './src/render/board-grid.js',
  './src/render/board-view.js',
  './src/render/cannon-art.js',
  './src/render/crate-art.js',
  './src/render/dragon-art.js',
  './src/render/dragon-head.js',
  './src/render/boosters-view.js',
  './src/render/effects.js',
  './src/render/ground.js',
  './src/render/hud.js',
  './src/render/juice.js',
  './src/render/layout.js',
  './src/render/panel.js',
  './src/render/princess-art.js',
  './src/render/renderer.js',
  './src/render/scene.js',
  './src/render/shapes.js',
  './src/render/splash-art.js',
  './src/render/symbols.js',
  './src/render/tunnel-art.js',
  './src/render/warnings.js',
];

self.addEventListener('install', (event) => {
  // 'reload' skips the browser's HTTP cache, so a new version never stores stale files.
  const requests = APP_FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(requests))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_VERSION).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches
      .match(event.request, { ignoreSearch: true })
      .then((cached) => cached ?? fetch(event.request)),
  );
});
