/* K-BOOTH — first-load screen.
 *
 * Shows once per browser tab, so a move between pages does not replay it.
 * Hides as soon as the app is ready; the fonts get a short head start and
 * never hold the page. A hard cap makes sure it never sticks.
 */
(() => {
  'use strict';

  const boot = document.getElementById('bootScreen');
  if (!boot) return;

  const root = document.documentElement;
  const KEY = 'k-booth-booted';

  // Second view in the same tab: skip the intro straight away.
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch { seen = false; }
  if (seen) {
    boot.hidden = true;
    root.classList.remove('boot-lock');
    window.dispatchEvent(new Event('kbooth:bootdone'));
    return;
  }
  try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: show it again */ }

  // Korean text, matching the language the page will use (saved choice, or
  // the browser language on a first visit, same rule as lang.js).
  let lang = 'en';
  try {
    const saved = localStorage.getItem('k-booth-lang');
    if (saved === 'ko' || saved === 'en') lang = saved;
    else if ((navigator.language || '').toLowerCase().startsWith('ko')) lang = 'ko';
  } catch { lang = 'en'; }
  if (lang === 'ko') {
    const tagline = boot.querySelector('.boot-tagline');
    const msg = boot.querySelector('.boot-msg');
    const note = boot.querySelector('.boot-note');
    if (tagline) tagline.textContent = '두 곳, 하나의 예쁜 추억.';
    if (msg) msg.textContent = '작은 추억을 준비하고 있어요...';
    if (note) note.textContent = '두 사람만을 위한 작은 순간 ♡';
    boot.setAttribute('aria-label', 'K-BOOTH 불러오는 중');
  }

  root.classList.add('boot-lock');
  const bar = document.getElementById('bootBar');

  let appReady = false;
  let fontsReady = !document.fonts;
  let finished = false;
  let fontTimer = null;

  // The bar moves while the page loads, then completes when we hide.
  requestAnimationFrame(() => {
    if (bar) bar.style.width = '92%';
  });

  function finish() {
    if (finished) return;
    finished = true;
    if (fontTimer) clearTimeout(fontTimer);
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
    if (fontsReady) { check(); return; }
    // Never wait long on font files. Korean fonts on a slow network can take
    // seconds, and the page already draws with fallback fonts.
    fontTimer = setTimeout(() => {
      fontsReady = true;
      check();
    }, 700);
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
