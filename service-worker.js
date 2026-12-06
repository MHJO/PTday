const CACHE_NAME = "PTday-v1";

const APP_FILES = [
  "./",
  "./index.html",
  "./history.html",
  "./settings.html",
  "./manifest.json",

  "./css/style.css",
  "./css/history.css",
  "./css/settings.css",

  "./js/db.js",
  "./js/thema.js",
  "./js/app.js",
  "./js/history.js",
  "./js/settings.js",
  "./js/ticket-settings.js",

  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/icons/apple-touch-icon.png",
];

// 설치 시 앱 파일 캐싱
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_FILES);
    }),
  );

  self.skipWaiting();
});

// 기존 캐시 정리
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
    }),
  );

  self.clients.claim();
});

// 캐시 우선으로 파일 제공
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    }),
  );
});
