/* K-BOOTH — update notes.
 *
 * Change this one object for each release, then bump `version`.
 * The popup shows once for each version. Keep the strings identical to the
 * Korean keys in lang.js if you want the language switch to translate them.
 */
(() => {
  'use strict';

  window.KBOOTH_UPDATE = {
    version: '2026-12-16',
    kicker: 'Update · 16 December 2026',
    title: "What's new in K-BOOTH",
    lead: 'Five new things to make your booth faster and easier to share.',
    items: [
      {
        icon: '📶',
        title: 'Opens without a signal',
        text: 'K-BOOTH now loads from your device, so the page still opens when the network drops.',
      },
      {
        icon: '📱',
        title: 'Invite with a QR code',
        text: 'Show a QR code on the waiting screen. Your partner scans it with a phone camera to open your invitation.',
      },
      {
        icon: '💬',
        title: 'Share on KakaoTalk',
        text: 'Send your invitation link through KakaoTalk, right from the waiting screen.',
      },
      {
        icon: '🔔',
        title: 'Know when your partner finishes',
        text: 'Turn on browser alerts and get a notice when your partner adds their photo.',
      },
      {
        icon: '🖼️',
        title: 'Your recent strips on the home page',
        text: 'See the strips you finished on this device, right on the landing page.',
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
