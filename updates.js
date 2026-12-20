/* K-BOOTH — update notes.
 *
 * Change this one object for each release, then bump `version`.
 * The popup shows once for each version. Keep the strings identical to the
 * Korean keys in lang.js if you want the language switch to translate them.
 */
(() => {
  'use strict';

  window.KBOOTH_UPDATE = {
    version: '2026-12-18',
    kicker: 'Update · 18 December 2026',
    title: "What's new in K-BOOTH",
    lead: 'Five improvements for a faster, safer booth.',
    items: [
      {
        icon: '⚡',
        title: 'Faster first load',
        text: 'Large unused icons are gone from the site, and the big template file waits until the landing page is ready.',
      },
      {
        icon: '🇰🇷',
        title: 'Korean memory cards',
        text: 'Your saved memory cards, buttons and dates now follow the Korean switch.',
      },
      {
        icon: '🛡️',
        title: 'Tighter shared booth access',
        text: 'Database functions are now locked down, so only the actions each partner needs are open.',
      },
      {
        icon: '💬',
        title: 'Clearer error messages',
        text: 'When something fails, you now get a plain next step instead of a technical database message.',
      },
      {
        icon: '🔒',
        title: 'Private counts page',
        text: 'The funnel page now asks for a passphrase before it shows any visitor counts.',
      },
    ],
    button: 'Got it',
    note: 'This note shows once for each update.',
    closeLabel: 'Close update notes',
  };

  // Draw the popup now, before the language switch runs on DOMContentLoaded,
  // so the same text is translated like the rest of the page.
  const data = window.KBOOTH_UPDATE;
  const body = document.getElementById('whatsNewBody');
  if (!data || !body) return;

  const card = body.closest('.whatsnew-card');
  if (card) card.setAttribute('aria-labelledby', 'whatsNewTitle');

  const kicker = body.querySelector('.whatsnew-kicker');
  if (kicker) kicker.textContent = data.kicker || '';

  const title = document.getElementById('whatsNewTitle');
  if (title) title.textContent = data.title || '';

  const lead = body.querySelector('.whatsnew-lead');
  if (lead) lead.textContent = data.lead || '';

  const list = body.querySelector('.whatsnew-list');
  if (list) {
    list.textContent = '';
    (data.items || []).forEach((item) => {
      const li = document.createElement('li');

      const icon = document.createElement('span');
      icon.className = 'wn-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = item.icon || '♡';

      const copy = document.createElement('div');
      copy.className = 'wn-copy';

      const name = document.createElement('b');
      name.textContent = item.title || '';

      const text = document.createElement('span');
      text.textContent = item.text || '';

      copy.append(name, text);
      li.append(icon, copy);
      list.appendChild(li);
    });
  }

  const ok = document.getElementById('whatsNewOk');
  if (ok && data.button) ok.textContent = data.button;

  const note = body.querySelector('.whatsnew-foot .hint');
  if (note) note.textContent = data.note || '';

  const close = document.getElementById('whatsNewClose');
  if (close && data.closeLabel) close.setAttribute('aria-label', data.closeLabel);
})();
