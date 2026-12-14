/*
 * Max Web Private — регистрация Service Worker.
 *
 * Здесь нет вызовов Permissions API, getUserMedia, geolocation, contacts
 * picker или файловых API. Оболочка ничего не запрашивает у пользователя.
 */
(() => {
  'use strict';

  if (!('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./service-worker.js', {
        scope: './',
        updateViaCache: 'none',
      })
      .catch(() => {
        // Оболочка остаётся работоспособной и без Service Worker:
        // кнопка «Открыть Max Web» — обычная ссылка на web.max.ru.
      });
  });
})();
