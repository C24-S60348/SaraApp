// App-shell service worker: the installed PWA opens immediately and works offline
// after the first visit. Pages still update from the network when online.
const CACHE = "saraapp-shell-v25";
const CORE = [
  "./",
  "./index.html",
  "./main.html",
  "./apps-settings.html",
  "./main-settings.html",
  "./planner.html",
  "./about.html",
  "./online.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./vendor/bootstrap.min.css",
  "./vendor/bootstrap.bundle.min.js",
  "./js/app.js",
  "./js/appimages-db.js",
  "./js/mainpage-db.js",
  "./js/main-settings.js",
  "./js/apps-settings.js",
  "./js/planner.js",
  "./data/todos.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/wordmark-saaf.png",
  "./apps/enpa/index.html",
  "./apps/enpa/html/index.html",
  "./apps/enpa/html/style.css",
  "./apps/enpa/html/content.js",
  "./apps/enpa/html/app.js",
  // Versioned URLs used by the ENPA launcher and HTML edition, so a stale
  // cache from an older build can never be served for these files.
  "./apps/enpa/html/index.html?v=16",
  "./apps/enpa/html/style.css?v=16",
  "./apps/enpa/html/content.js?v=16",
  "./apps/enpa/html/app.js?v=16",
  "./games/lari/index.html",
  "./games/lari/lari.css",
  "./games/lari/questions.js",
  "./games/lari/art.js",
  "./games/lari/lari.js",
  "./games/lari3d/index.html",
  "./games/lari3d/lari3d.css",
  "./games/lari3d/engine.js",
  "./games/lari3d/world.js",
  "./games/lari3d/game.js",
  "./games/chess/index.html",
  "./games/chess/chess.css",
  "./games/chess/engine.js",
  "./games/chess/data.js",
  "./games/chess/coach.js",
  "./games/slovo/index.html",
  "./games/slovo/manifest.webmanifest",
  "./games/slovo/slovo.css",
  "./games/slovo/data.js",
  "./games/slovo/art.js",
  "./games/slovo/slovo.js",
  "./apps/enpa/html/assets/bg-cream.png",
  "./apps/enpa/html/assets/bg-main.png",
  "./apps/enpa/html/assets/btn-arrow.png",
  "./apps/enpa/html/assets/btn-ebook.png",
  "./apps/enpa/html/assets/btn-exercise.png",
  "./apps/enpa/html/assets/btn-game.png",
  "./apps/enpa/html/assets/btn-quiz.png",
  "./apps/enpa/html/assets/check-answer.png",
  "./apps/enpa/html/assets/laptop-man.png",
  "./apps/enpa/html/assets/menu-strip.png",
  "./apps/enpa/html/assets/puzzle-piece.png",
  "./apps/enpa/html/assets/puzzle.png",
  "./apps/enpa/html/assets/question-big-info.png",
  "./apps/enpa/html/assets/question-big-receipt.png",
  "./apps/enpa/html/assets/question-info.png",
  "./apps/enpa/html/assets/question-receipt.png",
  "./apps/enpa/html/assets/table-income.png",
  "./apps/enpa/html/assets/table-position.png",
  "./apps/enpa/html/assets/table-subscription.png",
  "./apps/enpa/html/assets/table-trading.png",
  "./apps/enpa/html/assets/thanks-bg.png",
  "./apps/enpa/html/assets/thinking-man.png",
  "./apps/enpa/html/assets/title-dollar.png",
  "./apps/enpa/html/assets/audio/background_music.webm",
  "./apps/enpa/html/assets/audio/click.webm",
  "./apps/enpa/html/assets/audio/correct.webm",
  "./apps/enpa/html/assets/audio/drag_pickup.webm",
  "./apps/enpa/html/assets/audio/drop_snap.webm",
  "./apps/enpa/html/assets/audio/hover.webm",
  "./apps/enpa/html/assets/audio/popup_close.webm",
  "./apps/enpa/html/assets/audio/popup_open.webm",
  "./apps/enpa/html/assets/audio/typing-sound.webm",
  "./apps/enpa/html/assets/audio/wrong.webm",
  "./og-image.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      Promise.all(CORE.map(url => {
        const abs = new URL(url, self.registration.scope).href;
        // cache: "reload" bypasses the HTTP cache so a new SW version never
        // pre-caches stale files from a previous deploy.
        return fetch(new Request(abs, { cache: "reload" })).then(res => {
          if (!res.ok) throw new Error("Precache failed: " + url + " (" + res.status + ")");
          return c.put(abs, res);
        });
      }))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // Keep the Firebase scripts available offline too (they are opaque no-cors responses).
    if (url.href.startsWith("https://www.gstatic.com/firebasejs/") && req.destination === "script") {
      e.respondWith(
        caches.match(req).then(cached => {
          const fresh = fetch(req)
            .then(res => { caches.open(CACHE).then(c => c.put(req, res.clone())); return res; })
            .catch(() => cached || Response.error());
          return cached || fresh;
        })
      );
    }
    return;
  }

  function refresh(req) {
    return fetch(req)
      .then(res => {
        if (res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
  }

  // Navigations: serve the cached app shell immediately, refresh in the background.
  // Bumping CACHE on each deploy makes the next launch pick up the new shell.
  if (req.mode === "navigate") {
    e.respondWith(
      caches.match(req).then(cached => {
        const fresh = refresh(req).catch(() => null);
        if (cached) {
          try { e.waitUntil(fresh); } catch (err) { /* ignore */ }
          return cached;
        }
        return fresh.then(res => res || caches.match("./index.html").then(fallback => fallback || Response.error()));
      })
    );
    return;
  }

  // Static files: cache-first with background refresh so screens open instantly
  // on phones; the cache version bump refreshes precached assets on deploy.
  e.respondWith(
    caches.match(req).then(cached => {
      const fresh = refresh(req).catch(() => null);
      if (cached) {
        try { e.waitUntil(fresh); } catch (err) { /* ignore */ }
        return cached;
      }
      return fresh.then(res => res || Response.error());
    })
  );
});
