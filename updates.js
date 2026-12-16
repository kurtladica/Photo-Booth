/* K-BOOTH — update notes.
 *
 * Change this one object for each release, then bump `version`.
 * The popup shows once for each version. Keep the strings identical to the
 * Korean keys in lang.js if you want the language switch to translate them.
 */
(() => {
  'use strict';

  window.KBOOTH_UPDATE = {
    version: '2026-12',
    kicker: 'Update · December 2026',
    title: "What's new in K-BOOTH",
    lead: 'Six new things to help you finish your strip together.',
    items: [
      {
        icon: '🔔',
        title: 'Nudge your partner',
        text: 'Send a gentle reminder from the waiting screen. Works with WhatsApp, SMS or a copied link.',
      },
      {
        icon: '📁',
        title: 'No camera? Upload a photo',
        text: 'Choose a photo file from your phone instead of using the camera.',
      },
      {
        icon: '🔎',
        title: 'Search and save templates',
        text: 'Find a frame fast, and keep your favourites in one place.',
      },
      {
        icon: '💌',
        title: 'Your best strips, kept close',
        text: 'Finished strips are saved on your own device, so you can come back to them.',
      },
      {
        icon: '📐',
        title: 'Three sizes for your shared strip',
        text: 'Download it for a story, a 4×6 print or a square post.',
      },
      {
        icon: '🗑️',
        title: 'Delete any time',
        text: 'Remove your booth and both photos from the privacy page.',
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
