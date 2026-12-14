/*
 * Max Web Private — Service Worker.
 *
 * Политика:
 *  - кэшируется только статическая оболочка этого origin;
 *  - запросы к web.max.ru и любым другим origin не перехватываются и не кэшируются;
 *  - не-GET запросы (включая загрузку файлов) не перехватываются;
 *  - переписка, медиа и ответы Max в кэш не попадают.
 *
 * Важно: Service Worker не управляет top-level переходами на другой origin и не
 * может очищать HTTP-кэш или хранилища web.max.ru. Здесь гарантируется только
 * отсутствие кэширования со стороны этой оболочки.
 */

'use strict';

const CACHE_PREFIX = 'max-web-private-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;

// Только файлы оболочки. Никаких URL Max здесь быть не должно.
const APP_SHELL = [
  './index.html',
  './offline.html',
  './manifest.json',
  './manifest.installable.json',
  './app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

function getShellCache() {
  return caches.open(CACHE_NAME);
}

async function getShellResponse(path) {
  const cache = await getShellCache();
  return cache.match(path);
}

async function offlineFallback() {
  const offline = await getShellResponse('./offline.html');
  return offline || Response.error();
}

function isMaxHost(hostname) {
  return (
    hostname === 'max.ru' ||
    hostname === 'web.max.ru' ||
    hostname.endsWith('.max.ru')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    getShellCache()
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // POST/PUT и прочие не-GET запросы идут напрямую в сеть.
  // Это важно и для отправки файлов в Max.
  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Жёсткий барьер приватности: чужие origin, включая web.max.ru,
  // не обрабатываются и не кэшируются.
  if (url.origin !== self.location.origin || isMaxHost(url.hostname)) {
    return;
  }

  // Навигация по оболочке: сеть → офлайн-заглушка.
  // cache: 'no-store' не даёт браузеру подменить отсутствие сети обычным
  // HTTP-кэшем; проверка navigator.onLine сразу показывает заглушку, когда
  // браузер уже знает, что соединения нет.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        if (self.navigator.onLine === false) {
          return offlineFallback();
        }
        try {
          return await fetch(request, { cache: 'no-store' });
        } catch {
          return offlineFallback();
        }
      })()
    );
    return;
  }

  // Статические файлы оболочки: cache-first.
  // Runtime-кэширование отсутствует: новые ответы не записываются в кэш.
  event.respondWith(
    getShellCache().then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }
      return fetch(request);
    })
  );
});
