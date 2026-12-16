/* K-BOOTH — first-load screen.
 *
 * Hides when the app is ready and the fonts are in. No fixed delay: the bar
 * fills while real work happens, and a hard cap makes sure it never sticks.
 */
(() => {
  'use strict';

  const boot = document.getElementById('bootScreen');
  const bar = document.getElementById('bootBar');
  if (!boot) return;

  const root = document.documentElement;
  root.classList.add('boot-lock');

  let appReady = false;
  let fontsReady = !document.fonts;
  let finished = false;

  // The bar moves while the page loads, then completes when we hide.
  requestAnimationFrame(() => {
    if (bar) bar.style.width = '92%';
  });

  function finish() {
    if (finished) return;
    finished = true;
    if (bar) bar.style.width = '100%';
    boot.classList.add('is-done');
    const done = () => {
      boot.hidden = true;
      root.classList.remove('boot-lock');
      boot.classList.remove('is-done');
      window.dispatchEvent(new Event('kbooth:bootdone'));
    };
    const wait = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 460;
    setTimeout(done, wait);
  }

  function check() {
    if (appReady && fontsReady) finish();
  }

  window.addEventListener('kbooth:ready', () => {
    appReady = true;
    check();
  }, { once: true });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fontsReady = true;
      check();
    }).catch(() => {
      fontsReady = true;
      check();
    });
  }

  // Never cover the page for long, even if a script fails early.
  setTimeout(finish, 5000);
  window.addEventListener('error', () => setTimeout(finish, 1200), { once: true });

  // Already up before this script ran (fast cache): check straight away.
  if (window.KBOOTH_APP && window.KBOOTH_APP.ready) {
    appReady = true;
    check();
  }
})();
