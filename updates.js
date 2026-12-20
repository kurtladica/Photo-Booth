/* K-BOOTH — update notes.
 *
 * Change this one object for each release, then bump `version`.
 * The popup shows once for each version. Keep the strings identical to the
 * Korean keys in lang.js if you want the language switch to translate them.
 */
(() => {
  'use strict';

  window.KBOOTH_UPDATE = {
    version: '2026-12-20',
    kicker: 'Update · 20 December 2026',
    title: "What's new in K-BOOTH",
    lead: 'Your shared booths now wait for you on this device, and the phone layout is cleaner.',
    items: [
      {
        icon: '📱',
        title: 'My sessions on this device',
        text: 'Every shared booth you start or join is saved in this browser. Open “My sessions” to return to an invitation, check a booth, or open a finished strip.',
      },
      {
        icon: '✨',
        title: 'Better on phones',
        text: 'The phone menu lines up, the page stays still behind the menu, buttons are easier to tap, and the shared template list scrolls inside a small box.',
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
