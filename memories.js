/* K-BOOTH — "Our memories": finished strips kept on this device.
 *
 * The shared booths are deleted 14 days after they are made, so a finished
 * strip would be lost when the page closes. This small IndexedDB store keeps
 * the last strips in the browser, private to one device.
 */
(() => {
  'use strict';

  const DB_NAME = 'k-booth-memories';
  const DB_VERSION = 1;
  const STORE = 'strips';
  const LIMIT = 20;

  let dbPromise = null;
  let shownUrls = [];
  const el = {};

  function tr(text) {
    return window.KBOOTH_TR ? window.KBOOTH_TR(text) : text;
  }

  function trt(pattern, vars) {
    let out = tr(pattern);
    Object.keys(vars || {}).forEach((key) => {
      out = out.split(`{${key}}`).join(String(vars[key]));
    });
    return out;
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!('indexedDB' in window)) { resolve(null); return; }
      let request;
      try { request = indexedDB.open(DB_NAME, DB_VERSION); } catch { resolve(null); return; }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    });
    return dbPromise;
  }

  function run(mode, action) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      if (!db) { resolve(null); return; }
      let tx;
      try { tx = db.transaction(STORE, mode); } catch { resolve(null); return; }
      const store = tx.objectStore(STORE);
      let result;
      try { result = action(store); } catch (err) { reject(err); return; }
      tx.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    })).catch(() => null);
  }

  function stamp() {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }

  // Small visual fingerprint, used to keep one entry per finished strip.
  function signature(canvas) {
    try {
      const thumb = document.createElement('canvas');
      thumb.width = 24;
      thumb.height = 24;
      const ctx = thumb.getContext('2d');
      ctx.drawImage(canvas, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;
      let hash = 0;
      for (let i = 0; i < data.length; i += 4) {
        hash = (hash * 31 + data[i] + data[i + 1] * 3 + data[i + 2] * 7) % 1000000007;
      }
      return String(hash);
    } catch {
      return String(Date.now());
    }
  }

  function toBlob(canvas) {
    return new Promise((resolve) => {
      try { canvas.toBlob(resolve, 'image/png'); } catch { resolve(null); }
    });
  }

  async function add(item) {
    if (!item || !item.canvas) return false;
    const blob = await toBlob(item.canvas);
    if (!blob || !blob.size) return false;
    const key = item.key || `strip-${signature(item.canvas)}`;
    const record = {
      key,
      title: item.title || 'Our strip',
      kind: item.kind || 'solo',
      date: new Date().toISOString(),
      blob,
      width: item.canvas.width,
      height: item.canvas.height,
    };
    await run('readwrite', (store) => store.put(record));
    await trim();
    if (el.grid) render();
    return true;
  }

  async function trim() {
    const all = await run('readonly', (store) => store.getAll());
    if (!Array.isArray(all) || all.length <= LIMIT) return;
    const remove = all
      .slice()
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(0, all.length - LIMIT);
    await run('readwrite', (store) => { remove.forEach((r) => store.delete(r.key)); });
  }

  async function list() {
    const all = await run('readonly', (store) => store.getAll());
    if (!Array.isArray(all)) return [];
    return all.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  async function remove(key) {
    await run('readwrite', (store) => store.delete(key));
    render();
  }

  function download(record) {
    if (!record || !record.blob) return;
    const url = URL.createObjectURL(record.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `k-booth-memory-${stamp().replace(/\./g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
  }

  function shortDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function render() {
    if (!el.grid) return;
    shownUrls.forEach((url) => URL.revokeObjectURL(url));
    shownUrls = [];
    const items = await list();
    el.grid.innerHTML = '';
    if (el.empty) el.empty.hidden = items.length > 0;
    items.forEach((record) => {
      const card = document.createElement('figure');
      card.className = 'memory-card';

      const img = document.createElement('img');
      const url = URL.createObjectURL(record.blob);
      shownUrls.push(url);
      img.src = url;
      img.alt = trt('{title} from {date}', { title: record.title || tr('Our strip'), date: shortDate(record.date) });
      img.decoding = 'async';

      const meta = document.createElement('figcaption');
      meta.className = 'memory-meta';
      const name = document.createElement('b');
      name.textContent = record.title || tr('Our strip');
      const when = document.createElement('span');
      when.textContent = `${shortDate(record.date)} · ${record.kind === 'shared' ? tr('shared booth') : tr('solo booth')}`;
      meta.appendChild(name);
      meta.appendChild(when);

      const actions = document.createElement('div');
      actions.className = 'memory-actions';
      const save = document.createElement('button');
      save.type = 'button';
      save.className = 'secondary';
      save.textContent = tr('Save');
      save.addEventListener('click', () => download(record));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'ghost';
      del.textContent = tr('Delete');
      del.addEventListener('click', () => {
        if (!window.confirm(tr('Remove this strip from this device?'))) return;
        remove(record.key);
      });
      actions.appendChild(save);
      actions.appendChild(del);

      card.appendChild(img);
      card.appendChild(meta);
      card.appendChild(actions);
      el.grid.appendChild(card);
    });
  }

  function open() {
    if (!el.grid) return;
    if (window.KBOOTH_APP && window.KBOOTH_APP.setScreen) window.KBOOTH_APP.setScreen('memories');
    render();
  }

  function boot() {
    el.grid = document.getElementById('memoriesGrid');
    el.empty = document.getElementById('memoriesEmpty');
    const back = document.getElementById('memoriesBack');
    if (back) {
      back.addEventListener('click', () => {
        if (window.KBOOTH_APP && window.KBOOTH_APP.setScreen) window.KBOOTH_APP.setScreen('welcome');
      });
    }
    const link = document.getElementById('landMemories');
    if (link) link.addEventListener('click', open);
  }

  window.KBOOTH_MEMORIES = { add, list, remove, open, signature, stamp, render };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
