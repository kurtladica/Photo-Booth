/* K-BOOTH — asynchronous shared booth.
 *
 * Two people, two devices, two different moments. Partner 1 saves one photo and
 * gets a private invitation link. Partner 2 opens it later and saves theirs.
 * Photos live in Supabase Storage; the session row in Postgres drives the state
 * machine WAITING_FOR_PARTNER_1 → WAITING_FOR_PARTNER_2 → COMPLETED / EXPIRED.
 */
(() => {
  'use strict';

  const CFG = window.KBOOTH_SUPABASE || {};
  const BUCKET = CFG.bucket || 'session-photos';
  const LIST_KEY = 'k-booth-sessions-v1';
  // Older versions saved only the last booth under this key. The list replaces
  // it, and adoptLegacyStore() moves any saved booth into the list once.
  const LEGACY_KEY = 'k-booth-async-v1';
  const LIST_LIMIT = 12;
  const MAX_SIDE = 1280;

  const $ = (sel, root = document) => root.querySelector(sel);

  const STATUS_TEXT = {
    WAITING_FOR_PARTNER_1: 'Waiting for you to save your photo.',
    WAITING_FOR_PARTNER_2: 'Waiting for your partner to complete the photo strip.',
    COMPLETED: 'Your memories are together! Your photobooth is ready.',
    EXPIRED: 'This session has expired.',
  };

  // Messages written for people. Anything else is an internal database or
  // network error and is replaced with a plain next step.
  const KNOWN_MESSAGES = new Set([
    'This session does not belong to you.',
    'Choose a template first.',
    'Add your name first.',
    'This invitation link is not valid.',
    'This booth is not ready yet. Ask your partner to save their photo first.',
    'This session has expired.',
    'Only JPEG, PNG or WebP photos are accepted.',
    'The photo must be between 1 KB and 8 MB.',
    'The photo path is not valid for this session.',
    'Session not found.',
    'Your photo is already saved. Use the invitation link to share it.',
    'Your photo is already saved.',
    'This link does not belong to the booth.',
    'Could not make a session id. Try again.',
    'The upload failed.',
    'No connection while uploading. Try again.',
    'The upload took too long. Try again.',
    'A saved photo could not be loaded.',
  ]);

  const state = {
    supabase: null,
    booted: false,
    session: { id: null, role: null, token: null, view: null, joinUrl: '' },
    template: 'pink-romance',
    pendingPath: null,
    uploadedPath: null,
    channel: null,
    pollTimer: null,
    stream: null,
    cameras: [],
    facing: 'user',
    shotBlob: null,
    shotUrl: null,
    busy: false,
    saving: false,
    cameraStarted: false,
    finalCanvas: null,
    notify: false,
    notified: null,
  };

  const el = {};

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                      */
  /* ------------------------------------------------------------------ */

  // Every shared booth this device started or joined, newest first. Each entry
  // keeps its private token so the booth can be reopened from the site. The
  // token is never shown in the page, and Remove or clearing browser data
  // deletes it.
  function readList() {
    try {
      const list = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
      if (!Array.isArray(list)) return [];
      return list
        .filter((entry) => entry && typeof entry.id === 'string' && entry.id
          && typeof entry.token === 'string' && entry.token)
        .slice(0, LIST_LIMIT);
    } catch { return []; }
  }

  function writeList(list) {
    try { localStorage.setItem(LIST_KEY, JSON.stringify(list.slice(0, LIST_LIMIT))); } catch { /* private mode */ }
  }

  function adoptLegacyStore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null'); } catch { saved = null; }
    if (!saved || typeof saved.id !== 'string' || !saved.id || typeof saved.token !== 'string' || !saved.token) return;
    try { localStorage.removeItem(LEGACY_KEY); } catch { /* ignore */ }
    const list = readList();
    if (list.some((entry) => entry.id === saved.id)) return;
    const role = saved.role === 'guest' ? 'guest' : 'host';
    list.push({
      id: saved.id,
      role,
      token: saved.token,
      joinToken: role === 'guest' ? null : (saved.joinToken || null),
      templateId: saved.template || '',
      p1Name: '',
      p2Name: '',
      status: '',
      date: new Date(saved.savedAt || Date.now()).toISOString(),
    });
    writeList(list);
  }

  function rememberDevice(view) {
    const s = state.session;
    if (!s.id || !s.token) return;
    const v = view || s.view || {};
    const list = readList();
    const prev = list.find((entry) => entry.id === s.id) || {};
    const role = s.role || prev.role || 'host';
    const entry = {
      id: s.id,
      role,
      token: s.token,
      joinToken: role === 'guest' ? null : (s.joinToken || prev.joinToken || null),
      templateId: v.templateId || state.template || prev.templateId || '',
      p1Name: v.p1Name || prev.p1Name || '',
      p2Name: v.p2Name || prev.p2Name || '',
      status: v.status || prev.status || (s.role === 'host' ? 'WAITING_FOR_PARTNER_1' : 'WAITING_FOR_PARTNER_2'),
      date: v.completedAt || v.createdAt || prev.date || new Date().toISOString(),
    };
    writeList([entry].concat(list.filter((item) => item.id !== s.id)));
  }

  function forgetDevice(id) {
    if (!id) return;
    writeList(readList().filter((entry) => entry.id !== id));
  }

  function resetSession() {
    stopWatching();
    const s = state.session;
    s.id = null;
    s.role = null;
    s.token = null;
    s.view = null;
    s.joinToken = null;
    s.joinUrl = '';
  }

  function resumableHost() {
    return readList().find((entry) => entry.role === 'host'
      && entry.status !== 'COMPLETED' && entry.status !== 'EXPIRED') || null;
  }

  function toast(message) {
    if (window.KBOOTH_APP && window.KBOOTH_APP.toast) window.KBOOTH_APP.toast(tr(message));
  }

  function tr(text) {
    return window.KBOOTH_TR ? window.KBOOTH_TR(text) : text;
  }

  // Translate a sentence with {name} placeholders and fill the values in.
  function trt(pattern, vars) {
    let out = tr(pattern);
    Object.keys(vars || {}).forEach((key) => {
      out = out.split(`{${key}}`).join(String(vars[key]));
    });
    return out;
  }

  // Templates load after the first paint. Wait for them before a screen that
  // draws a template opens.
  function whenTemplates() {
    if (window.KBOOTH_LDR) return Promise.resolve(window.KBOOTH_LDR);
    if (window.KBOOTH_LOAD_LDR) return window.KBOOTH_LOAD_LDR().catch(() => null);
    return Promise.resolve(null);
  }

  function go(screen) {
    stopCamera();
    if (window.KBOOTH_APP && window.KBOOTH_APP.setScreen) window.KBOOTH_APP.setScreen(screen);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showError(node, message) {
    if (!node) return;
    if (!message) { node.hidden = true; node.textContent = ''; return; }
    node.hidden = false;
    node.textContent = tr(message);
  }

  function friendly(err) {
    const raw = (err && (err.message || err.error_description || err.msg)) || '';
    if (/anonymous|anonymous_provider|Sign-in required/i.test(raw)) {
      return tr('Anonymous sign-in is off. Turn on Authentication → Sign In / Providers → Anonymous sign-ins in Supabase, then reload.');
    }
    if (/JWT|Invalid API key|apikey/i.test(raw)) {
      return tr('The Supabase URL or anon key in config.js is not correct.');
    }
    if (/row-level security|new row violates|policy/i.test(raw)) {
      return tr('The database refused this change. Check that supabase/schema.sql was run completely.');
    }
    if (/bucket not found|Bucket not found/i.test(raw)) {
      return tr('The photo bucket is missing. Run supabase/schema.sql in Supabase.');
    }
    if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) {
      return tr('No connection to the server. Check your internet and try again.');
    }
    if (/Too many new booths/i.test(raw)) {
      return tr('You made several booths in the last hour. Wait a little and try again.');
    }
    if (/expired/i.test(raw)) return tr(raw) || tr('This session has expired.');
    if (/could not find the function|function .* does not exist/i.test(raw)) {
      return tr('This action is not switched on for this project yet. Run the latest supabase/schema.sql.');
    }
    // A message already translated by another helper, or a sentence written
    // for people, is shown as it is. Raw database text gets a plain message.
    const translated = tr(raw);
    if (translated !== raw) return translated;
    if (KNOWN_MESSAGES.has(raw)) return tr(raw);
    return tr('Something went wrong. Try again.');
  }

  function hasConfig() {
    return !!(CFG.url && CFG.anonKey && /^https?:\/\//.test(CFG.url));
  }

  function deviceLabel() {
    const ua = navigator.userAgent;
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua)) return 'iPad';
    if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android phone' : 'Android tablet';
    if (/Macintosh/.test(ua)) return 'Mac';
    if (/Windows/.test(ua)) return 'Windows computer';
    return 'This device';
  }

  function randomHex(bytes) {
    const buf = new Uint8Array(bytes);
    crypto.getRandomValues(buf);
    return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function dateText(value) {
    const d = value ? new Date(value) : new Date();
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }

  function invitationUrl(id, token) {
    const base = `${location.origin}${location.pathname}`;
    return `${base}?session=${encodeURIComponent(id)}#k=${encodeURIComponent(token)}`;
  }

  // The host link also carries the guest token, so a host who opens it on a new
  // device can still show and copy the invitation for their partner.
  function hostUrl(id, token, joinToken) {
    const base = invitationUrl(id, token);
    return joinToken ? `${base}&j=${encodeURIComponent(joinToken)}` : base;
  }

  function parseInvite(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    try {
      const url = new URL(raw, location.href);
      const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
      const id = (url.searchParams.get('session') || '').toUpperCase();
      const token = hash.get('k') || url.searchParams.get('k') || '';
      if (id && token) return { id, token };
      const path = /\/session\/([A-Za-z0-9]{6})\/?$/.exec(url.pathname);
      if (path && token) return { id: path[1].toUpperCase(), token };
      if (id) return { id, token: '' };
    } catch { /* not a URL: maybe a bare id */ }
    const bare = /^[A-Za-z0-9]{6}$/.exec(raw);
    if (bare) return { id: bare[0].toUpperCase(), token: '' };
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Supabase client                                                    */
  /* ------------------------------------------------------------------ */

  async function getClient() {
    if (state.supabase) return state.supabase;
    if (!hasConfig()) {
      throw new Error('Backend not set up. Add your Supabase URL and anon key to config.js. See SUPABASE-SETUP.md.');
    }
    let mod;
    try {
      mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    } catch {
      mod = await import('https://esm.sh/@supabase/supabase-js@2');
    }
    const client = mod.createClient(CFG.url, CFG.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const anon = await client.auth.signInAnonymously();
      if (anon.error) throw anon.error;
    }
    state.supabase = client;
    return client;
  }

  function configNote() {
    return tr('The shared booth needs its backend. Add the Supabase URL and anon key to config.js and run supabase/schema.sql. See SUPABASE-SETUP.md.');
  }

  /* ------------------------------------------------------------------ */
  /* Data calls                                                         */
  /* ------------------------------------------------------------------ */

  async function createSession(name) {
    const client = await getClient();
    const { data, error } = await client.rpc('booth_create', {
      p_template: state.template,
      p_p1_name: name,
    });
    if (error) throw error;
    state.session.id = data.sessionId;
    state.session.role = 'host';
    state.session.token = data.hostToken;
    state.session.joinToken = data.joinToken;
    state.session.view = null;
    rememberDevice();
    track('booth_created');
    return data;
  }

  // Tiny usage counter. It must never slow down or break a booth.
  async function track(name) {
    try {
      const client = await getClient();
      await client.from('booth_events').insert({ name, session_id: state.session.id || null });
    } catch { /* ignore */ }
  }

  async function openSession(id, token, joinToken) {
    const client = await getClient();
    const { data, error } = await client.rpc('booth_open', { p_id: id, p_token: token });
    if (error) throw error;
    const s = state.session;
    const previousId = s.id;
    s.id = id;
    s.token = token;
    s.role = data.role;
    s.view = data;
    if (data.role === 'guest') {
      s.joinToken = token;
    } else {
      // The guest key comes from the host link, the saved list entry, or the
      // same booth already open in this tab.
      const entry = readList().find((item) => item.id === id);
      s.joinToken = joinToken || (entry && entry.joinToken) || (previousId === id ? s.joinToken : null);
    }
    rememberDevice(data);
    return data;
  }

  async function joinSession(name) {
    const client = await getClient();
    const { data, error } = await client.rpc('booth_join', {
      p_id: state.session.id,
      p_token: state.session.token,
      p_p2_name: name,
    });
    if (error) throw error;
    state.session.view = data;
    rememberDevice(data);
    return data;
  }

  async function attachPhoto(blob, path) {
    const client = await getClient();
    const { data, error } = await client.rpc('booth_attach', {
      p_id: state.session.id,
      p_token: state.session.token,
      p_role: state.session.role,
      p_path: path,
      p_bytes: blob.size,
      p_mime: blob.type || 'image/jpeg',
    });
    if (error) throw error;
    state.session.view = data;
    rememberDevice(data);
    return data;
  }

  function uploadPhoto(blob, path, onProgress) {
    return new Promise(async (resolve, reject) => {
      let accessToken = '';
      try {
        const client = await getClient();
        const { data } = await client.auth.getSession();
        accessToken = data.session ? data.session.access_token : '';
      } catch (err) { reject(err); return; }

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${CFG.url.replace(/\/$/, '')}/storage/v1/object/${BUCKET}/${path}`);
      xhr.setRequestHeader('authorization', `Bearer ${accessToken}`);
      xhr.setRequestHeader('apikey', CFG.anonKey);
      xhr.setRequestHeader('content-type', blob.type || 'image/jpeg');
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.setRequestHeader('cache-control', 'max-age=3600');
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) { resolve(); return; }
        let message = tr('The upload failed.');
        try {
          const body = JSON.parse(xhr.responseText || '{}');
          message = tr(body.message || body.error || message);
        } catch { /* keep the generic message */ }
        reject(new Error(message));
      };
      xhr.onerror = () => reject(new Error(tr('No connection while uploading. Try again.')));
      xhr.ontimeout = () => reject(new Error(tr('The upload took too long. Try again.')));
      xhr.send(blob);
    });
  }

  async function signedUrl(path) {
    if (!path) return '';
    const client = await getClient();
    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (error) throw error;
    return data.signedUrl;
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(tr('A saved photo could not be loaded.')));
      img.src = url;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Realtime + polling                                                 */
  /* ------------------------------------------------------------------ */

  async function watchSession(onChange) {
    stopWatching();
    const s = state.session;
    try {
      const client = await getClient();
      state.channel = client
        .channel(`booth-${s.id}`)
        .on('postgres_changes', {
          event: 'UPDATE', schema: 'public', table: 'booth_sessions', filter: `id=eq.${s.id}`,
        }, () => { refresh().then(onChange).catch(() => {}); })
        .subscribe();
    } catch { /* polling below still works */ }

    state.pollTimer = setInterval(() => {
      refresh().then(onChange).catch(() => {});
    }, 6000);
  }

  function stopWatching() {
    if (state.channel && state.supabase) {
      try { state.supabase.removeChannel(state.channel); } catch { /* ignore */ }
    }
    state.channel = null;
    if (state.pollTimer) clearInterval(state.pollTimer);
    state.pollTimer = null;
  }

  async function refresh() {
    const s = state.session;
    if (!s.id || !s.token) return s.view;
    const client = await getClient();
    const { data, error } = await client.rpc('booth_open', { p_id: s.id, p_token: s.token });
    if (error) throw error;
    state.session.view = data;
    rememberDevice(data);
    return data;
  }

  /* ------------------------------------------------------------------ */
  /* Camera                                                             */
  /* ------------------------------------------------------------------ */

  async function listCameras() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      state.cameras = devices.filter((d) => d.kind === 'videoinput');
    } catch { state.cameras = []; }
  }

  // Desktop asks for a wide frame. A phone asks only for the facing mode:
  // a size request can make a phone crop or zoom its sensor.
  const CAMERA_SIZE = { width: { ideal: 1920 }, height: { ideal: 1080 } };

  // Wait for a real painted frame. Track sizes can be wrong for a moment
  // after the stream starts, especially on iOS and Android.
  function waitForVideoFrame(video, timeoutMs = 1200) {
    return new Promise((resolve) => {
      let done = false;
      let poll = null;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (poll) clearInterval(poll);
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs);
      if (video && typeof video.requestVideoFrameCallback === 'function') {
        video.requestVideoFrameCallback(finish);
      } else {
        poll = setInterval(() => {
          if (video && video.readyState >= 2 && video.videoWidth > 0) finish();
        }, 50);
      }
    });
  }

  // A big sensor frame (10 MP and up) makes a large canvas and can stall a
  // slow phone, so the copied frame keeps a long side of 1920 at most.
  const MAX_FRAME_SIDE = 1920;

  // Copy the whole painted camera frame, with no crop, into a canvas.
  // drawImage uses the frame exactly as the browser paints it, so we never
  // guess an orientation and never cut the view.
  function cameraFrameCanvas(video, mirror) {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;
    const fit = Math.min(1, MAX_FRAME_SIDE / Math.max(vw, vh));
    const w = Math.max(1, Math.round(vw * fit));
    const h = Math.max(1, Math.round(vh * fit));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    return canvas;
  }

  // Fit the whole frame into a photo of the given shape. The photo is never
  // cropped, so the face stays in view. A soft blurred copy fills the edges.
  function framePhotoCanvas(frame, aspect, maxSide) {
    const outW = Math.max(1, Math.min(maxSide, frame.width));
    const outH = Math.max(1, Math.round(outW / aspect));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#fdeef1';
    ctx.fillRect(0, 0, outW, outH);
    const cover = Math.max(outW / frame.width, outH / frame.height) * 1.1;
    const bw = frame.width * cover;
    const bh = frame.height * cover;
    ctx.save();
    ctx.filter = 'blur(16px)';
    ctx.globalAlpha = 0.9;
    ctx.drawImage(frame, (outW - bw) / 2, (outH - bh) / 2, bw, bh);
    ctx.restore();
    const scale = Math.min(outW / frame.width, outH / frame.height);
    const w = frame.width * scale;
    const h = frame.height * scale;
    ctx.drawImage(frame, (outW - w) / 2, (outH - h) / 2, w, h);
    return canvas;
  }

  // A wide desktop camera inside a 4:5 stage leaves empty bars at the sides.
  // On desktop, match the stage to the real camera shape so the whole view
  // fills the card with no empty space. A phone keeps the tall stage.
  function fitStageToVideo(stage, video, mobile) {
    if (!stage || !video || mobile) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;
    stage.style.aspectRatio = `${w} / ${h}`;
  }

  async function startCamera() {
    if (!el.asyncVideo) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camError('This browser does not give the page a camera.');
      return;
    }
    if (!window.isSecureContext) {
      camError('The camera needs HTTPS (or localhost). Open the site with https:// and try again.');
      return;
    }
    stopCamera();
    setCamLoading(true);
    camError('');
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const size = mobile ? {} : CAMERA_SIZE;
    const attempts = [
      { audio: false, video: { facingMode: { ideal: state.facing }, ...size } },
      { audio: false, video: true },
    ];
    let stream = null;
    let lastErr = null;
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastErr = err;
        if (['NotAllowedError', 'SecurityError', 'NotFoundError'].includes(err && err.name)) break;
      }
    }
    if (!stream) {
      setCamLoading(false);
      camError(cameraMessage(lastErr));
      return;
    }
    state.stream = stream;
    const track = stream.getVideoTracks()[0];
    const settings = track ? track.getSettings() : {};
    if (settings.facingMode) state.facing = settings.facingMode;
    el.asyncVideo.srcObject = stream;
    el.asyncVideo.classList.toggle('mirrored', state.facing !== 'environment');
    try { await el.asyncVideo.play(); } catch { /* autoplay */ }
    let tries = 0;
    while (el.asyncVideo.readyState < 2 && tries < 40) {
      await new Promise((r) => setTimeout(r, 50));
      tries += 1;
    }
    await waitForVideoFrame(el.asyncVideo);
    fitStageToVideo(el.asyncStage, el.asyncVideo, mobile);
    state.cameraStarted = true;
    setCamLoading(false);
    if (el.asyncShutter) el.asyncShutter.disabled = false;
    if (el.asyncCamBadge) {
      const name = track && track.label ? track.label : (state.facing === 'environment' ? 'Back camera' : 'Front camera');
      el.asyncCamBadge.textContent = tr(name);
    }
    await listCameras();
    if (el.asyncSwitchCam) {
      const canSwitch = mobile ? true : state.cameras.length > 1;
      el.asyncSwitchCam.disabled = !canSwitch;
      el.asyncSwitchCam.querySelector('small').textContent = mobile ? tr('Flip') : tr('Switch');
    }
  }

  function cameraMessage(err) {
    const name = err && err.name;
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return tr('The camera is blocked. Allow camera access for this site in the address bar, then press “Try again”.');
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return tr('No camera was found on this device.');
    if (name === 'NotReadableError') return tr('Another app is using the camera. Close it, then try again.');
    return tr('The camera could not start. Try again.');
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach((track) => track.stop());
      state.stream = null;
    }
    state.cameraStarted = false;
    if (el.asyncVideo) el.asyncVideo.srcObject = null;
  }

  async function switchCamera() {
    if (!state.stream) return;
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (mobile) {
      const before = state.facing;
      state.facing = state.facing === 'environment' ? 'user' : 'environment';
      await startCamera();
      if (state.facing === before && el.asyncCamBadge) toast('This device has one camera.');
      return;
    }
    await listCameras();
    if (state.cameras.length < 2) { toast('This device has one camera.'); return; }
    const track = state.stream.getVideoTracks()[0];
    const current = track ? track.getSettings().deviceId : '';
    const next = state.cameras.find((c) => c.deviceId !== current);
    if (!next) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { deviceId: { exact: next.deviceId }, width: { ideal: 1440 }, height: { ideal: 1080 } },
      });
      if (state.stream) state.stream.getTracks().forEach((t) => t.stop());
      state.stream = stream;
      el.asyncVideo.srcObject = stream;
      await el.asyncVideo.play();
      if (el.asyncCamBadge) el.asyncCamBadge.textContent = tr(next.label || 'Camera');
    } catch {
      toast('The other camera could not start. The first one still works.');
    }
  }

  async function takeShot() {
    const video = el.asyncVideo;
    if (!video || !video.videoWidth) { camError('The camera is not ready yet.'); return; }
    // A shot waits for a frame, so a second fast tap must not start a new one.
    if (state.shooting) return;
    state.shooting = true;
    await waitForVideoFrame(video);

    // Keep the whole painted frame. Cropping to the photo shape is what made
    // the photo look too zoomed in on a phone.
    const frame = cameraFrameCanvas(video, state.facing !== 'environment');
    if (!frame) { state.shooting = false; camError('The camera is not ready yet.'); return; }
    const canvas = framePhotoCanvas(frame, 4 / 5, MAX_SIDE);
    if (!canvas) { state.shooting = false; camError('The photo could not be made. Try again.'); return; }
    canvas.toBlob((blob) => {
      state.shooting = false;
      if (!blob) { camError('The photo could not be made. Try again.'); return; }
      if (state.shotUrl) URL.revokeObjectURL(state.shotUrl);
      state.shotBlob = blob;
      state.shotUrl = URL.createObjectURL(blob);
      el.asyncShot.src = state.shotUrl;
      el.asyncReview.hidden = false;
      el.asyncControls.hidden = true;
      el.asyncReviewActions.hidden = false;
      el.asyncProgress.hidden = true;
      stopCamera();
    }, 'image/jpeg', 0.92);
  }

  /* A photo file is a full replacement for the camera: blocked camera,
   * desktop without a webcam, or simply a better picture from the phone. */
  function importPhoto(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) {
      camError('That file is not an image. Choose a JPEG or PNG.');
      return;
    }
    camError('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const target = 4 / 5;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        let sx = 0;
        let sy = 0;
        if (sw / sh > target) { sw = sh * target; sx = (img.naturalWidth - sw) / 2; }
        else { sh = sw / target; sy = (img.naturalHeight - sh) / 2; }
        const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) { camError('This photo could not be prepared. Try another file.'); return; }
          if (state.shotUrl) URL.revokeObjectURL(state.shotUrl);
          state.shotBlob = blob;
          state.shotUrl = URL.createObjectURL(blob);
          el.asyncShot.src = state.shotUrl;
          el.asyncReview.hidden = false;
          el.asyncControls.hidden = true;
          el.asyncReviewActions.hidden = false;
          el.asyncProgress.hidden = true;
          el.asyncCamLoading.hidden = true;
          el.asyncCamError.hidden = true;
          stopCamera();
          track('photo_uploaded');
        }, 'image/jpeg', 0.92);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      camError('This photo could not be opened. Try a JPEG or PNG file.');
    };
    img.src = url;
  }

  function retake() {
    state.pendingPath = null;
    state.uploadedPath = null;
    state.shotBlob = null;
    if (state.shotUrl) URL.revokeObjectURL(state.shotUrl);
    state.shotUrl = null;
    el.asyncReview.hidden = true;
    el.asyncReviewActions.hidden = true;
    el.asyncControls.hidden = false;
    el.asyncProgress.hidden = true;
    camError('');
    startCamera();
  }

  function setCamLoading(loading) {
    if (el.asyncCamLoading) el.asyncCamLoading.hidden = !loading;
    if (el.asyncShutter) el.asyncShutter.disabled = loading;
  }

  function camError(message) {
    if (el.asyncCamError) el.asyncCamError.hidden = !message;
    if (el.asyncCamErrorMsg) el.asyncCamErrorMsg.textContent = tr(message || '');
    if (message) setCamLoading(false);
  }

  function setProgress(ratio, label) {
    if (!el.asyncProgress) return;
    el.asyncProgress.hidden = false;
    el.asyncBar.style.width = `${Math.round(clamp01(ratio) * 100)}%`;
    el.asyncProgressLabel.textContent = tr(label);
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  /* ------------------------------------------------------------------ */
  /* Template picker                                                    */
  /* ------------------------------------------------------------------ */

  function sharedTemplates() {
    const all = window.KBOOTH_LDR ? window.KBOOTH_LDR.TEMPLATES : [];
    return all.filter((tpl) => tpl.shots && tpl.shots.A === 1 && tpl.shots.B === 1);
  }

  function buildTemplateGrid() {
    if (!el.asyncTemplateGrid || !window.KBOOTH_LDR) return;
    const list = sharedTemplates();
    if (!list.length) {
      el.asyncTemplateGrid.innerHTML = '';
      return;
    }
    if (!list.some((tpl) => tpl.id === state.template)) state.template = list[0].id;
    el.asyncTemplateGrid.innerHTML = '';
    list.forEach((tpl) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'async-tpl';
      card.dataset.id = tpl.id;
      card.setAttribute('role', 'option');
      card.setAttribute('aria-pressed', String(tpl.id === state.template));
      const canvas = window.KBOOTH_LDR.render(tpl.id, 150, {
        names: { A: el.asyncCreateName && el.asyncCreateName.value.trim() || 'You', B: 'Partner' },
      });
      const img = new Image();
      img.src = canvas.toDataURL('image/png');
      img.alt = '';
      img.width = canvas.width;
      img.height = canvas.height;
      card.appendChild(img);
      const label = document.createElement('span');
      label.textContent = tpl.name;
      card.appendChild(label);
      el.asyncTemplateGrid.appendChild(card);
    });
    syncPickedTemplate();
  }

  function syncPickedTemplate() {
    if (el.asyncPickedTemplate && window.KBOOTH_LDR) {
      el.asyncPickedTemplate.textContent = window.KBOOTH_LDR.byId(state.template).name;
    }
    if (el.asyncTemplateGrid) {
      Array.from(el.asyncTemplateGrid.children).forEach((node) => {
        node.setAttribute('aria-pressed', String(node.dataset.id === state.template));
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Screen: create                                                     */
  /* ------------------------------------------------------------------ */

  function openCreate() {
    state.notified = null;
    showError(el.asyncCreateNote, '');
    const openHost = resumableHost();
    if (el.asyncResumeCard) {
      el.asyncResumeCard.hidden = !openHost;
      if (openHost && el.asyncResumeText) {
        el.asyncResumeText.textContent = trt('You have an open booth ({id}). Open it to see the invitation link and status.', { id: openHost.id });
      }
    }
    buildTemplateGrid();
    if (!hasConfig()) showError(el.asyncCreateNote, configNote());
    go('async-create');
  }

  async function startHostCamera() {
    const name = (el.asyncCreateName.value || '').trim();
    if (!hasConfig()) { showError(el.asyncCreateNote, configNote()); return; }
    if (!name) { showError(el.asyncCreateNote, 'Add your name first.'); return; }
    if (state.busy) return;
    state.busy = true;
    showError(el.asyncCreateNote, '');
    el.asyncCreateStart.disabled = true;
    el.asyncCreateStart.textContent = tr('Making your booth…');
    try {
      const open = state.session;
      const view = open.view || {};
      // Reuse an open booth only when it is the same booth: same name and
      // same template. A new name or template starts a new booth.
      const reuse = open.id && open.role === 'host' && open.token
        && view.status === 'WAITING_FOR_PARTNER_1'
        && view.p1Name === name
        && view.templateId === state.template;
      if (!reuse) {
        await createSession(name);
        state.session.view = { templateId: state.template, p1Name: name, status: 'WAITING_FOR_PARTNER_1' };
      }
      rememberDevice(state.session.view);
      openCapture('host');
    } catch (err) {
      showError(el.asyncCreateNote, friendly(err));
      el.asyncCreateStart.disabled = false;
      el.asyncCreateStart.textContent = tr('Open my camera →');
    } finally {
      state.busy = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Screen: capture                                                    */
  /* ------------------------------------------------------------------ */

  function openCapture(role) {
    const view = state.session.view || {};
    if (el.asyncCaptureTitle) el.asyncCaptureTitle.textContent = tr('Your photo');
    if (el.asyncCaptureHint) {
      el.asyncCaptureHint.textContent = role === 'host'
        ? tr('This photo is saved for your partner to complete.')
        : tr('Your partner already saved theirs. Add yours to finish the strip.');
    }
    if (el.asyncCaptureStep) {
      el.asyncCaptureStep.textContent = view.p1Name
        ? trt('{name} & you · shared booth', { name: view.p1Name })
        : tr('Shared booth');
    }
    state.pendingPath = null;
    state.uploadedPath = null;
    el.asyncReview.hidden = true;
    el.asyncReviewActions.hidden = true;
    el.asyncControls.hidden = false;
    el.asyncProgress.hidden = true;
    el.asyncBar.style.width = '0%';
    camError('');
    go('async-capture');
    startCamera();
  }

  async function saveShot() {
    if (state.saving || !state.shotBlob) return;
    state.saving = true;
    showError(el.asyncError, '');
    el.asyncSavePhoto.disabled = true;
    el.asyncRetake.disabled = true;
    const role = state.session.role;
    const blob = state.shotBlob;
    const path = state.pendingPath
      || `${state.session.id}/${role}/${randomHex(16)}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
    state.pendingPath = path;
    try {
      setProgress(0.02, tr('Uploading your photo…'));
      if (!state.uploadedPath) {
        await uploadPhoto(blob, path, (ratio) => setProgress(ratio, trt('Uploading your photo… {pct}%', { pct: Math.round(ratio * 100) })));
        state.uploadedPath = path;
      }
      setProgress(0.97, tr('Saving it to your session…'));
      const view = await attachPhoto(blob, path);
      state.pendingPath = null;
      state.uploadedPath = null;
      setProgress(1, tr('Saved.'));
      state.shotBlob = null;
      track(role === 'host' ? 'p1_saved' : 'p2_saved');
      if (state.shotUrl) URL.revokeObjectURL(state.shotUrl);
      state.shotUrl = null;
      if (el.asyncShot) el.asyncShot.removeAttribute('src');
      el.asyncProgress.hidden = true;
      el.asyncSavePhoto.disabled = false;
      el.asyncRetake.disabled = false;
      state.saving = false;

      if (view.status === 'COMPLETED') {
        openFinal(view);
      } else if (role === 'host') {
        openInvite(view);
      } else {
        openFinal(view);
      }
      return;
    } catch (err) {
      showError(el.asyncError, friendly(err));
      if (state.uploadedPath) {
        showError(el.asyncError, 'The photo uploaded but the session did not save it. Press “Save my photo” again to retry.');
      }
      state.saving = false;
      el.asyncSavePhoto.disabled = false;
      el.asyncRetake.disabled = false;
      if (el.asyncProgress) el.asyncProgress.hidden = true;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Screen: invitation (Partner 1)                                     */
  /* ------------------------------------------------------------------ */

  async function openInvite(view) {
    const s = state.session;
    // Recover the guest token from this device if the link that opened here
    // did not carry it (for example, an old host link).
    if (!s.joinToken) {
      const entry = readList().find((item) => item.id === s.id);
      if (entry && entry.joinToken) s.joinToken = entry.joinToken;
    }
    state.session.view = view || state.session.view;
    rememberDevice(state.session.view);
    const current = state.session.view || {};
    const url = s.joinToken ? invitationUrl(s.id, s.joinToken) : '';
    s.joinUrl = url;
    if (el.asyncInviteLink) el.asyncInviteLink.value = url;
    if (!s.joinToken) {
      showError(el.asyncInviteError, 'This device lost the invitation key. Start a new booth to get a new link.');
    }
    if (el.asyncInviteMeta && window.KBOOTH_LDR) {
      el.asyncInviteMeta.textContent = trt('Template: {name} · Session {id}', {
        name: window.KBOOTH_LDR.byId(current.templateId || state.template).name,
        id: s.id,
      });
    }
    if (el.asyncExpiry) el.asyncExpiry.textContent = expiryText(current.expiresAt);
    if (el.asyncOwnLinkBox) {
      const mine = s.role === 'host' && s.token ? hostUrl(s.id, s.token, s.joinToken) : '';
      el.asyncOwnLinkBox.hidden = !mine;
      if (el.asyncHostLink) el.asyncHostLink.value = mine;
    }
    if (el.asyncQr) {
      el.asyncQr.hidden = true;
      el.asyncQr.textContent = '';
    }
    if (el.asyncQrToggle) {
      el.asyncQrToggle.textContent = tr('Show QR code');
      el.asyncQrToggle.setAttribute('aria-expanded', 'false');
    }
    if (el.asyncNotify) {
      const canNotify = 'Notification' in window;
      el.asyncNotify.hidden = !canNotify || current.status === 'COMPLETED' || current.status === 'EXPIRED';
      if (canNotify && Notification.permission === 'granted') state.notify = true;
      if (!el.asyncNotify.hidden) {
        el.asyncNotify.textContent = state.notify ? tr('Alerts are on') : tr('Tell me when they finish');
      }
    }
    await paintStatus(current);
    if (el.asyncOwnerPhoto && current.p1Photo && el.asyncOwnerPhoto.dataset.path !== current.p1Photo) {
      try {
        el.asyncOwnerPhoto.src = await signedUrl(current.p1Photo);
        el.asyncOwnerPhoto.dataset.path = current.p1Photo;
      } catch { /* keep the placeholder */ }
    }
    go('async-invite');
    if (current.status !== 'COMPLETED' && current.status !== 'EXPIRED') {
      watchSession(() => paintStatus(state.session.view));
    }
  }

  async function paintStatus(view) {
    if (!view) return;
    const text = tr(STATUS_TEXT[view.status] || 'Waiting.');
    if (el.asyncStatus) {
      el.asyncStatus.textContent = text;
      el.asyncStatus.dataset.status = view.status;
    }
    if (el.asyncOwnerCaption) {
      el.asyncOwnerCaption.textContent = text;
    }
    if (el.asyncWaiting) {
      const open = view.status !== 'COMPLETED' && view.status !== 'EXPIRED';
      el.asyncWaiting.textContent = open && view.createdAt
        ? trt('Waiting since {when} · {since}.', { when: whenText(view.createdAt), since: sinceText(view.createdAt) })
        : '';
    }
    const done = view.status === 'COMPLETED';
    if (el.asyncFinalCta) el.asyncFinalCta.hidden = !done;
    if (done && view.p2Photo && el.asyncGuestThumb && el.asyncGuestThumb.dataset.path !== view.p2Photo) {
      try {
        el.asyncGuestThumb.src = await signedUrl(view.p2Photo);
        el.asyncGuestThumb.dataset.path = view.p2Photo;
        el.asyncGuestThumb.hidden = false;
      } catch { /* the strip below still shows both photos */ }
    }
    if (view.status === 'EXPIRED' && el.asyncInviteError) {
      showError(el.asyncInviteError, 'This session expired before your partner added a photo. Start a new booth to make a strip.');
    }
    if (done) notifyPartnerDone(view);
    // COMPLETED and EXPIRED are the last states: stop asking the server.
    if (done || view.status === 'EXPIRED') stopWatching();
  }

  /* Browser alert for the partner who is waiting on this page. It fires when
     the other partner finishes while this tab is in the background. */
  function notifyPartnerDone(view) {
    if (!view || view.status !== 'COMPLETED') return;
    const id = view.sessionId || state.session.id;
    if (!id || state.notified === id) return;
    state.notified = id;
    if (!state.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    if (!document.hidden) return; // the page already shows the result
    try {
      const names = [view.p1Name, view.p2Name].filter(Boolean).join(' & ');
      const note = new Notification(tr('Your K-BOOTH strip is ready ♡'), {
        body: trt('{name} finished the frame. Tap to open it.', { name: names || tr('Your partner') }),
        tag: `kbooth-${id}`,
      });
      note.onclick = () => { window.focus(); note.close(); };
    } catch { /* some browsers block page notifications */ }
  }

  async function enableNotify() {
    if (!('Notification' in window)) {
      toast('This browser cannot send alerts. Keep this page open to see when your partner finishes.');
      return;
    }
    if (Notification.permission === 'denied') {
      toast('Alerts are blocked in your browser settings. Keep this page open to see when your partner finishes.');
      return;
    }
    let permission = Notification.permission;
    if (permission === 'default') {
      try { permission = await Notification.requestPermission(); } catch { permission = 'default'; }
    }
    if (permission === 'granted') {
      state.notify = true;
      if (el.asyncNotify) el.asyncNotify.textContent = tr('Alerts are on');
      toast('We will alert you when your partner finishes. Keep this tab open.');
    } else {
      toast('Alerts are off. Keep this page open to see when your partner finishes.');
    }
  }

  async function copyText(value, okMessage) {
    if (!value) { toast('No invitation link on this device. Start a new booth.'); return; }
    try {
      await navigator.clipboard.writeText(value);
      toast(okMessage);
    } catch {
      const helper = document.createElement('textarea');
      helper.value = value;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      try { document.execCommand('copy'); toast(okMessage); } catch { toast('Copy the link by hand.'); }
      helper.remove();
    }
  }

  function copyLink() {
    return copyText(el.asyncInviteLink.value, 'Invitation link copied.');
  }

  function copyHostLink() {
    return copyText(el.asyncHostLink.value, 'Your own link is copied. Keep it private too.');
  }

  async function shareLink() {
    const value = el.asyncInviteLink.value;
    if (!value) { toast('No invitation link on this device. Start a new booth.'); return; }
    const title = tr('Complete our K-BOOTH strip');
    const text = tr('I saved my photo. Add yours and our photobooth is ready ♡');
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: value });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyLink();
  }

  /* A ready message for the partner, so the link is not left unopened. */
  function nudgeText() {
    const url = el.asyncInviteLink ? el.asyncInviteLink.value : '';
    return trt('I saved my photo for our K-BOOTH strip ♡ Add yours to finish it: {url}', { url });
  }

  function hasInviteLink() {
    if (el.asyncInviteLink && el.asyncInviteLink.value) return true;
    toast('No invitation link on this device. Start a new booth.');
    return false;
  }

  async function nudgePartner() {
    if (!hasInviteLink()) return;
    const url = el.asyncInviteLink.value;
    track('invite_nudged');
    if (navigator.share) {
      try {
        await navigator.share({ title: tr('Finish our K-BOOTH strip'), text: nudgeText(), url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyText(url, 'Link copied. Paste it in a message to your partner.');
  }

  function nudgeWhatsApp() {
    if (!hasInviteLink()) return;
    track('invite_nudged');
    window.open(`https://wa.me/?text=${encodeURIComponent(nudgeText())}`, '_blank', 'noopener');
  }

  function nudgeSms() {
    if (!hasInviteLink()) return;
    track('invite_nudged');
    location.href = `sms:?&body=${encodeURIComponent(nudgeText())}`;
  }

  /* KakaoTalk share. With a Kakao JavaScript key (config.js) it sends a rich
     card. Without one it uses the phone share sheet, or copies the message. */
  const KAKAO_KEY = (window.KBOOTH_KAKAO && window.KBOOTH_KAKAO.javascriptKey) || '';
  let kakaoPromise = null;

  function loadKakao() {
    if (window.Kakao && window.Kakao.Share) return Promise.resolve(window.Kakao);
    if (!kakaoPromise) {
      kakaoPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js';
        script.crossOrigin = 'anonymous';
        script.async = true;
        script.onload = () => {
          try {
            if (!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_KEY);
            resolve(window.Kakao);
          } catch (err) { reject(err); }
        };
        script.onerror = () => { kakaoPromise = null; script.remove(); reject(new Error('Kakao SDK failed')); };
        document.head.appendChild(script);
      });
    }
    return kakaoPromise;
  }

  function kakaoFallback(text, url) {
    if (navigator.share) {
      navigator.share({ title: tr('Finish our K-BOOTH strip'), text, url }).catch(() => {});
      return;
    }
    copyText(text, 'Message copied. Paste it in KakaoTalk.');
  }

  function nudgeKakao() {
    if (!hasInviteLink()) return;
    const url = el.asyncInviteLink.value;
    const text = nudgeText();
    track('invite_nudged');
    if (KAKAO_KEY) {
      loadKakao().then((Kakao) => {
        Kakao.Share.sendDefault({
          objectType: 'text',
          text,
          link: { mobileWebUrl: url, webUrl: url },
        });
      }).catch(() => kakaoFallback(text, url));
      return;
    }
    kakaoFallback(text, url);
  }

  /* QR code for the invitation link. The small library loads only on demand. */
  let qrLibPromise = null;
  function loadQrLib() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrLibPromise) {
      qrLibPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'qrcode.js?v=20261225a';
        script.async = true;
        script.onload = () => (window.qrcode ? resolve(window.qrcode) : reject(new Error('QR missing')));
        script.onerror = () => { qrLibPromise = null; script.remove(); reject(new Error('QR failed')); };
        document.head.appendChild(script);
      });
    }
    return qrLibPromise;
  }

  async function toggleQr() {
    const box = el.asyncQr;
    if (!box) return;
    const open = box.hidden;
    if (!open) {
      box.hidden = true;
      if (el.asyncQrToggle) {
        el.asyncQrToggle.textContent = tr('Show QR code');
        el.asyncQrToggle.setAttribute('aria-expanded', 'false');
      }
      return;
    }
    const url = el.asyncInviteLink ? el.asyncInviteLink.value : '';
    if (!url) { toast('No invitation link on this device. Start a new booth.'); return; }
    try {
      const qr = await loadQrLib();
      const code = qr(0, 'M');
      code.addData(url);
      code.make();
      const svg = code.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
      box.textContent = '';
      box.insertAdjacentHTML('afterbegin', svg);
      const hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = tr('Scan this code with a phone camera to open the invitation.');
      box.appendChild(hint);
      box.hidden = false;
      if (el.asyncQrToggle) {
        el.asyncQrToggle.textContent = tr('Hide QR code');
        el.asyncQrToggle.setAttribute('aria-expanded', 'true');
      }
    } catch {
      toast('The QR code could not load. Use Copy link instead.');
    }
  }

  /* Send the host link to your own email, so the booth can be reopened on any
     device. It opens your mail app with the link already in the message. */
  function emailHostLink() {
    const mine = el.asyncHostLink ? el.asyncHostLink.value : '';
    if (!mine) { toast('No booth link on this device. Start a new booth.'); return; }
    const join = el.asyncInviteLink ? el.asyncInviteLink.value : '';
    const lines = [
      tr('Keep this link private. Open my own link to return to my K-BOOTH booth:'),
      mine,
      '',
      tr('Invitation link for my partner:'),
      join || tr('(not available here)'),
      '',
      trt('Booth {id}', { id: state.session.id }),
    ];
    const subject = trt('K-BOOTH · my booth link ({id})', { id: state.session.id });
    location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    track('host_link_emailed');
  }

  function dateLocale() {
    return document.documentElement.lang || undefined;
  }

  function joinExpiryText(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const date = d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' });
    return trt('Please add your photo before {date}. After that this link and both photos are deleted.', { date });
  }

  /* Waiting time and expiry, so nobody wonders if the link still works. */
  function whenText(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const day = d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
    return `${day}, ${time}`;
  }

  function sinceText(iso) {
    const started = new Date(iso).getTime();
    if (!started) return '';
    const mins = Math.max(0, Math.round((Date.now() - started) / 60000));
    if (mins < 1) return tr('just now');
    if (mins < 60) return trt('{n} min ago', { n: mins });
    const hours = Math.round(mins / 60);
    if (hours < 24) return trt('{n} h ago', { n: hours });
    return trt('{n} d ago', { n: Math.round(hours / 24) });
  }

  function expiryText(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const date = d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
    return trt('This booth and both photos are deleted on {date}.', { date });
  }

  /* Delete both photos and the session now, not in 14 days. */
  async function deleteBooth() {
    const s = state.session;
    if (!s.id || !s.token) return;
    if (!window.confirm(tr('Delete this booth and both photos now? This cannot be undone.'))) return;
    showError(el.asyncInviteError, '');
    if (el.asyncDelete) el.asyncDelete.disabled = true;
    const deletedId = s.id;
    try {
      const client = await getClient();
      const view = s.view || {};
      const paths = [view.p1Photo, view.p2Photo].filter(Boolean);
      if (paths.length) {
        const { error } = await client.storage.from(BUCKET).remove(paths);
        if (error) throw error;
      }
      const { error } = await client.rpc('booth_delete', { p_id: s.id, p_token: s.token });
      if (error) throw error;
      forgetDevice(deletedId);
      resetSession();
      toast('Your booth and both photos are deleted.');
      go('welcome');
    } catch (err) {
      showError(el.asyncInviteError, friendly(err));
    } finally {
      if (el.asyncDelete) el.asyncDelete.disabled = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Screen: join (Partner 2)                                           */
  /* ------------------------------------------------------------------ */

  function detectGuestDevice() {
    if (el.asyncGuestDevice) {
      const cam = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
        ? 'camera ready'
        : 'no camera';
      el.asyncGuestDevice.textContent = trt('{device} · {cam}', { device: deviceLabel(), cam: tr(cam) });
    }
  }

  async function openJoin(id, token, joinToken) {
    showError(el.asyncGuestError, '');
    showError(el.asyncPasteError, '');
    detectGuestDevice();
    if (!id) {
      if (el.asyncJoinContent) el.asyncJoinContent.hidden = true;
      if (el.asyncPasteCard) el.asyncPasteCard.hidden = false;
      if (el.asyncJoinTitle) el.asyncJoinTitle.textContent = tr('Open an invitation');
      go('async-join');
      return;
    }
    if (el.asyncJoinContent) el.asyncJoinContent.hidden = false;
    if (el.asyncPasteCard) el.asyncPasteCard.hidden = true;
    go('async-join');
    if (!token) {
      if (el.asyncGuestStart) el.asyncGuestStart.disabled = true;
      if (el.asyncGuestError) showError(el.asyncGuestError, 'The link is missing its private key. Ask your partner to copy the full link again.');
      return;
    }
    if (!hasConfig()) {
      if (el.asyncGuestStart) el.asyncGuestStart.disabled = true;
      showError(el.asyncGuestError, configNote());
      return;
    }
    try {
      const view = await openSession(id, token, joinToken);
      track('link_opened');
      await paintJoin(view);
    } catch (err) {
      if (el.asyncGuestStart) el.asyncGuestStart.disabled = true;
      showError(el.asyncGuestError, friendly(err));
    }
  }

  async function paintJoin(view) {
    state.session.view = view;
    if (view.status === 'COMPLETED') {
      openFinal(view);
      return;
    }
    // A host who opens their own link lands on the invitation screen.
    if (state.session.role === 'host') {
      openInvite(view);
      return;
    }
    if (view.status === 'EXPIRED') {
      if (el.asyncJoinTitle) el.asyncJoinTitle.textContent = tr('This session expired');
      if (el.asyncGuestStart) el.asyncGuestStart.disabled = true;
      showError(el.asyncGuestError, 'This invitation is too old. Ask your partner to start a new booth.');
    } else if (el.asyncGuestStart) {
      el.asyncGuestStart.disabled = false;
    }
    if (el.asyncWelcome) {
      el.asyncWelcome.textContent = view.p1Name
        ? trt('{name} already saved a photo. Add yours to complete the frame.', { name: view.p1Name })
        : tr('Add your photo to complete the frame.');
    }
    if (el.asyncPartnerName) el.asyncPartnerName.textContent = view.p1Name || '';
    if (el.asyncJoinTemplate && window.KBOOTH_LDR) {
      el.asyncJoinTemplate.textContent = window.KBOOTH_LDR.byId(view.templateId).name;
    }
    if (el.asyncJoinExpiry) el.asyncJoinExpiry.textContent = joinExpiryText(view.expiresAt);
    if (el.asyncPartnerPhoto && view.p1Photo) {
      try {
        el.asyncPartnerPhoto.src = await signedUrl(view.p1Photo);
        el.asyncPartnerPhoto.hidden = false;
      } catch {
        // A slow first request can fail once. Try a second time before warning.
        try {
          await new Promise((resolve) => setTimeout(resolve, 900));
          el.asyncPartnerPhoto.src = await signedUrl(view.p1Photo);
          el.asyncPartnerPhoto.hidden = false;
          showError(el.asyncGuestError, '');
        } catch {
          showError(el.asyncGuestError, 'The saved photo could not be shown. Reload the page.');
        }
      }
    }
    if (el.asyncGuestName && !el.asyncGuestName.value) {
      el.asyncGuestName.value = view.p2Name || '';
    }
  }

  async function guestStart() {
    const name = (el.asyncGuestName.value || '').trim();
    if (!name) { showError(el.asyncGuestError, 'Add your name first.'); return; }
    if (!hasConfig()) { showError(el.asyncGuestError, configNote()); return; }
    if (state.busy) return;
    state.busy = true;
    el.asyncGuestStart.disabled = true;
    el.asyncGuestStart.textContent = tr('Saving your name…');
    try {
      const view = await joinSession(name);
      state.session.view = view;
      el.asyncGuestStart.disabled = false;
      el.asyncGuestStart.textContent = tr('Turn on my camera →');
      openCapture('guest');
    } catch (err) {
      showError(el.asyncGuestError, friendly(err));
      el.asyncGuestStart.disabled = false;
      el.asyncGuestStart.textContent = tr('Turn on my camera →');
    } finally {
      state.busy = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Screen: final                                                      */
  /* ------------------------------------------------------------------ */

  async function openFinal(view) {
    state.session.view = view || state.session.view;
    const s = state.session.view;
    if (!s) return;
    rememberDevice(s);
    state.finalCanvas = null;
    if (el.asyncFinalCanvas) {
      el.asyncFinalCanvas.width = 1;
      el.asyncFinalCanvas.height = 1;
    }
    if (el.asyncFinalNames) {
      el.asyncFinalNames.textContent = [s.p1Name, s.p2Name].filter(Boolean).join(' & ');
    }
    if (el.asyncFinalMeta) {
      const tpl = window.KBOOTH_LDR ? window.KBOOTH_LDR.byId(s.templateId) : null;
      el.asyncFinalMeta.textContent = trt('{name} · session {id} · saved {date}', {
        name: tpl ? tpl.name : tr('Shared template'),
        id: s.sessionId,
        date: dateText(s.completedAt || s.createdAt),
      });
    }
    go('async-final');
    if (!s.p1Photo || !s.p2Photo) {
      showError(el.asyncFinalError, 'Both photos are not saved yet. Come back to this link later.');
      return;
    }
    try {
      const [p1Url, p2Url] = await Promise.all([signedUrl(s.p1Photo), signedUrl(s.p2Photo)]);
      const [p1, p2] = await Promise.all([loadImage(p1Url), loadImage(p2Url)]);
      const tpl = window.KBOOTH_LDR.byId(s.templateId);
      const width = tpl.designW >= 800 ? 1800 : 1500;
      const canvas = window.KBOOTH_LDR.render(s.templateId, width, {
        names: { A: s.p1Name || 'Partner A', B: s.p2Name || 'Partner B' },
        dateText: dateText(s.completedAt || s.createdAt),
        caption: '',
        photos: {
          A: [{ id: 'p1', img: p1 }],
          B: [{ id: 'p2', img: p2 }],
        },
      });
      const target = el.asyncFinalCanvas;
      target.width = canvas.width;
      target.height = canvas.height;
      target.getContext('2d').drawImage(canvas, 0, 0);
      state.finalCanvas = canvas;
      showError(el.asyncFinalError, '');
      if (window.KBOOTH_MEMORIES) {
        window.KBOOTH_MEMORIES.add({
          key: `ldr-${s.sessionId}`,
          title: [s.p1Name, s.p2Name].filter(Boolean).join(' & ') || 'Our strip',
          kind: 'shared',
          canvas,
        });
      }
      if (el.asyncShareSizes) {
        const probe = new File([new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })], 'probe.png', { type: 'image/png' });
        el.asyncShareSizes.hidden = !canShareFiles(probe);
      }
    } catch (err) {
      showError(el.asyncFinalError, friendly(err));
    }
    if (s.status !== 'COMPLETED' && s.status !== 'EXPIRED') {
      watchSession((next) => {
        if (next && next.status === 'COMPLETED') openFinal(next);
      });
    }
  }

  function finalBlob() {
    return new Promise((resolve) => {
      if (!state.finalCanvas) { resolve(null); return; }
      state.finalCanvas.toBlob(resolve, 'image/png');
    });
  }

  async function downloadFinal() {
    const blob = await finalBlob();
    const s = state.session.view;
    if (!blob || !s) { showError(el.asyncFinalError, 'The strip is not ready yet.'); return; }
    const name = `k-booth-${(s.p1Name || 'partner-a')}-${(s.p2Name || 'partner-b')}-${s.sessionId}`
      .replace(/[^a-z0-9-]+/gi, '-').toLowerCase() + '.png';
    // Phones save to the photo library through the share sheet.
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && navigator.canShare) {
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Our K-BOOTH strip' });
          track('strip_downloaded');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
    track('strip_downloaded');
  }

  async function shareFinal() {
    const blob = await finalBlob();
    const s = state.session.view;
    if (!blob || !s) { showError(el.asyncFinalError, 'The strip is not ready yet.'); return; }
    const file = new File([blob], `k-booth-${s.sessionId}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: tr('Our K-BOOTH strip'), text: tr('One frame, two places ♡') });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    toast('Sharing images is not available here. Use Download PNG.');
  }

  /* ---------------- final strip: ready-to-post sizes ---------------- */
  const FINAL_FORMATS = {
    story: { w: 1080, h: 1920, margin: 0.05, suffix: 'story' },
    print: { w: 1200, h: 1800, margin: 0.04, suffix: 'print-4x6', paper: '#ffffff' },
    square: { w: 1080, h: 1080, margin: 0.08, suffix: 'square' },
  };

  function finalPaperTone(canvas) {
    try {
      const px = canvas.getContext('2d').getImageData(Math.round(canvas.width / 2), 8, 1, 1).data;
      if (px[3] > 0) return `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
    } catch { /* a photo from outside the page can block pixels */ }
    return '#fffaf6';
  }

  function finalShareCanvas(format) {
    const f = FINAL_FORMATS[format];
    const source = state.finalCanvas;
    if (!f || !source) return null;
    const canvas = document.createElement('canvas');
    canvas.width = f.w;
    canvas.height = f.h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = f.paper || finalPaperTone(source);
    ctx.fillRect(0, 0, f.w, f.h);

    if (!f.paper && typeof ctx.filter === 'string') {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.filter = 'blur(30px) brightness(1.08) saturate(1.05)';
      const cover = Math.max(f.w / source.width, f.h / source.height);
      const cw = source.width * cover;
      const ch = source.height * cover;
      ctx.drawImage(source, (f.w - cw) / 2, (f.h - ch) / 2, cw, ch);
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 252, 248, 0.2)';
      ctx.fillRect(0, 0, f.w, f.h);
    }

    const margin = Math.round(Math.min(f.w, f.h) * f.margin);
    const scale = Math.min((f.w - margin * 2) / source.width, (f.h - margin * 2) / source.height);
    const dw = source.width * scale;
    const dh = source.height * scale;
    const dx = (f.w - dw) / 2;
    const dy = (f.h - dh) / 2;
    if (f.paper) {
      ctx.drawImage(source, dx, dy, dw, dh);
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(60, 40, 45, 0.2)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      ctx.drawImage(source, dx, dy, dw, dh);
      ctx.restore();
    }
    return canvas;
  }

  function finalFileName(format) {
    const id = (state.session.view && state.session.view.sessionId) || 'strip';
    const name = `k-booth-${FINAL_FORMATS[format].suffix}-${id}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    return `${name}.png`;
  }

  function canvasBlob(canvas) {
    return new Promise((resolve) => {
      try { canvas.toBlob(resolve, 'image/png'); } catch { resolve(null); }
    });
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
  }

  function canShareFiles(file) {
    try { return !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch { return false; }
  }

  async function downloadFinalSize(format) {
    const canvas = finalShareCanvas(format);
    if (!canvas) { showError(el.asyncFinalError, 'The strip is not ready yet.'); return; }
    const blob = await canvasBlob(canvas);
    if (!blob) { showError(el.asyncFinalError, 'The file could not be made. Try again.'); return; }
    saveBlob(blob, finalFileName(format));
    track('strip_downloaded');
  }

  function downloadFinalPack() {
    const formats = ['story', 'print', 'square'];
    if (!state.finalCanvas) { showError(el.asyncFinalError, 'The strip is not ready yet.'); return; }
    formats.forEach((format, index) => {
      setTimeout(() => { downloadFinalSize(format); }, index * 700);
    });
    toast('Preparing 3 sizes…');
  }

  async function shareFinalSize(format) {
    const canvas = finalShareCanvas(format);
    if (!canvas) { showError(el.asyncFinalError, 'The strip is not ready yet.'); return; }
    const blob = await canvasBlob(canvas);
    if (!blob) return;
    const file = new File([blob], finalFileName(format), { type: 'image/png' });
    if (canShareFiles(file)) {
      try {
        await navigator.share({ files: [file], title: tr('Our K-BOOTH strip'), text: tr('One frame, two places ♡') });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    saveBlob(blob, finalFileName(format));
    toast('Sharing images is not available here. The file was downloaded.');
  }

  /* ------------------------------------------------------------------ */
  /* Screen: sessions saved on this device                              */
  /* ------------------------------------------------------------------ */

  function templateName(id) {
    if (window.KBOOTH_LDR) {
      try {
        const tpl = window.KBOOTH_LDR.byId(id);
        if (tpl && tpl.name) return tpl.name;
      } catch { /* fall back to the plain label */ }
    }
    return tr('Shared template');
  }

  function sessionStatusLabel(entry) {
    if (entry.status === 'COMPLETED') return tr('Complete');
    if (entry.status === 'EXPIRED') return tr('Expired');
    if (!entry.status) return tr('Open to check');
    if (entry.status === 'WAITING_FOR_PARTNER_2' && entry.role === 'host') {
      return tr('Waiting for your partner');
    }
    return tr('Waiting for your photo');
  }

  function sessionDate(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function renderDeviceSessions() {
    if (!el.deviceSessionsList) return;
    const list = readList();
    el.deviceSessionsList.textContent = '';
    if (el.deviceSessionsEmpty) el.deviceSessionsEmpty.hidden = list.length > 0;
    list.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'session-card';

      const top = document.createElement('div');
      top.className = 'session-top';
      const title = document.createElement('b');
      title.className = 'session-title';
      const names = [entry.p1Name, entry.p2Name].filter(Boolean);
      title.textContent = names.length ? names.join(' & ') : templateName(entry.templateId);
      const pill = document.createElement('span');
      pill.className = 'session-status';
      pill.dataset.status = entry.status || '';
      pill.textContent = sessionStatusLabel(entry);
      top.append(title, pill);

      const meta = document.createElement('p');
      meta.className = 'hint session-meta';
      meta.textContent = trt('{template} · Session {id} · {date}', {
        template: templateName(entry.templateId),
        id: entry.id,
        date: sessionDate(entry.date),
      });

      const role = document.createElement('p');
      role.className = 'hint session-role';
      role.textContent = entry.role === 'host'
        ? tr('You started this booth.')
        : tr('You were invited to this booth.');

      const actions = document.createElement('div');
      actions.className = 'session-actions';
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'primary';
      openBtn.textContent = tr('Open session');
      openBtn.addEventListener('click', () => openSavedSession(entry));
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'ghost';
      removeBtn.textContent = tr('Remove');
      removeBtn.addEventListener('click', () => {
        if (!window.confirm(tr('Remove this session from this device? The photos are not deleted.'))) return;
        forgetDevice(entry.id);
        if (state.session.id === entry.id) resetSession();
        toast('Session removed from this device.');
        renderDeviceSessions();
      });
      actions.append(openBtn, removeBtn);

      card.append(top, meta, role, actions);
      el.deviceSessionsList.appendChild(card);
    });
  }

  function openDeviceSessions() {
    whenTemplates().then(() => {
      go('device-sessions');
      renderDeviceSessions();
    });
  }

  async function openSavedSession(entry) {
    if (!entry || !entry.id || !entry.token) return;
    stopWatching();
    try {
      const view = await openSession(entry.id, entry.token, entry.joinToken || null);
      state.template = view.templateId || entry.templateId || state.template;
      if (view.status === 'COMPLETED') openFinal(view);
      else if (view.status === 'WAITING_FOR_PARTNER_1' && state.session.role === 'host') openCapture('host');
      else if (state.session.role === 'host') openInvite(view);
      else openJoin(entry.id, entry.token, entry.joinToken || null);
    } catch (err) {
      const raw = (err && (err.message || err.msg)) || '';
      if (/not found|not valid|does not belong/i.test(raw)) {
        forgetDevice(entry.id);
        if (state.session.id === entry.id) resetSession();
        toast('This session is gone. It was removed from this device.');
        renderDeviceSessions();
      } else {
        toast(friendly(err));
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                            */
  /* ------------------------------------------------------------------ */
  async function openFromUrl() {
    const params = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const pathMatch = /\/session\/([A-Za-z0-9]{6})\/?$/.exec(location.pathname);
    const id = (params.get('session') || (pathMatch && pathMatch[1]) || '').toUpperCase();
    const token = hash.get('k') || params.get('k') || '';
    const joinToken = hash.get('j') || '';
    if (!id) return false;
    // The 175 KB template file is only needed when an invitation is opened.
    await whenTemplates();
    await openJoin(id, token, joinToken);
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Wiring                                                             */
  /* ------------------------------------------------------------------ */

  function cache() {
    const ids = [
      'asyncCreateName', 'asyncTemplateGrid', 'asyncPickedTemplate', 'asyncCreateStart',
      'asyncCreateBack', 'asyncCreateNote', 'asyncResumeCard', 'asyncResumeText', 'asyncResumeOpen',
      'asyncCaptureStep', 'asyncCaptureTitle', 'asyncCaptureHint',
      'asyncVideo', 'asyncStage', 'asyncCamLoading', 'asyncCamError', 'asyncCamErrorMsg',
      'asyncCamRetry', 'asyncCamBadge', 'asyncReview', 'asyncShot', 'asyncControls',
      'asyncSwitchCam', 'asyncShutter', 'asyncReviewActions', 'asyncRetake', 'asyncSavePhoto',
      'asyncProgress', 'asyncBar', 'asyncProgressLabel', 'asyncError', 'asyncLeave',
      'asyncInviteLink', 'asyncCopyLink', 'asyncShareLink', 'asyncStatus', 'asyncInviteMeta',
      'asyncOwnerPhoto', 'asyncOwnerCaption', 'asyncFinalCta', 'asyncOpenFinal',
      'asyncInviteError', 'asyncInviteHome', 'asyncGuestThumb',
      'asyncOwnLinkBox', 'asyncHostLink', 'asyncCopyHostLink',
      'asyncJoinTitle', 'asyncJoinSub', 'asyncJoinContent', 'asyncPartnerPhoto', 'asyncPartnerName',
      'asyncJoinTemplate', 'asyncWelcome', 'asyncGuestName', 'asyncGuestStart', 'asyncGuestDevice',
      'asyncGuestError', 'asyncPasteCard', 'asyncPasteLink', 'asyncPasteOpen', 'asyncPasteError',
      'asyncJoinBack',
      'asyncFinalCanvas', 'asyncFinalNames', 'asyncFinalMeta', 'asyncDownload', 'asyncShareFinal',
      'asyncFinalStatus', 'asyncFinalError', 'asyncFinalHome',
      'asyncNudge', 'asyncNudgeWa', 'asyncNudgeSms', 'asyncNudgeKakao', 'asyncNotify', 'asyncWaiting', 'asyncExpiry', 'asyncDelete',
      'asyncQrToggle', 'asyncQr', 'asyncEmailHostLink', 'asyncJoinExpiry',
      'asyncPhotoFile', 'asyncUploadLabel',
      'asyncDownloadPack', 'asyncDownloadStory', 'asyncDownloadPrint', 'asyncDownloadSquare',
      'asyncShareSizes', 'asyncShareStory', 'asyncShareSquare',
      'deviceSessionsList', 'deviceSessionsEmpty', 'deviceSessionsBack', 'deviceSessionsMemories',
      'asyncSessionsLink', 'landSessions',
    ];
    ids.forEach((id) => { el[id] = document.getElementById(id); });
  }

  function bind() {
    if (el.asyncTemplateGrid) {
      el.asyncTemplateGrid.addEventListener('click', (event) => {
        const card = event.target.closest('.async-tpl');
        if (!card) return;
        state.template = card.dataset.id;
        syncPickedTemplate();
        buildTemplateGrid();
      });
    }
    if (el.asyncCreateName) {
      el.asyncCreateName.addEventListener('change', () => buildTemplateGrid());
    }
    if (el.asyncCreateStart) el.asyncCreateStart.addEventListener('click', startHostCamera);
    if (el.asyncCreateBack) el.asyncCreateBack.addEventListener('click', () => go('welcome'));
    if (el.asyncResumeOpen) {
      el.asyncResumeOpen.addEventListener('click', () => {
        const entry = resumableHost();
        if (entry) openSavedSession(entry);
      });
    }
    if (el.landSessions) el.landSessions.addEventListener('click', openDeviceSessions);
    if (el.asyncSessionsLink) el.asyncSessionsLink.addEventListener('click', openDeviceSessions);
    if (el.deviceSessionsBack) el.deviceSessionsBack.addEventListener('click', () => go('welcome'));
    if (el.deviceSessionsMemories) {
      el.deviceSessionsMemories.addEventListener('click', () => {
        if (window.KBOOTH_MEMORIES) window.KBOOTH_MEMORIES.open();
      });
    }

    if (el.asyncShutter) el.asyncShutter.addEventListener('click', () => { if (!state.saving) takeShot(); });
    if (el.asyncSwitchCam) el.asyncSwitchCam.addEventListener('click', switchCamera);
    if (el.asyncRetake) el.asyncRetake.addEventListener('click', retake);
    if (el.asyncSavePhoto) el.asyncSavePhoto.addEventListener('click', saveShot);
    if (el.asyncCamRetry) el.asyncCamRetry.addEventListener('click', startCamera);
    if (el.asyncLeave) {
      el.asyncLeave.addEventListener('click', () => {
        stopCamera();
        go(state.session.role === 'host' ? 'async-invite' : 'welcome');
      });
    }

    if (el.asyncCopyLink) el.asyncCopyLink.addEventListener('click', copyLink);
    if (el.asyncCopyLink) el.asyncCopyLink.addEventListener('click', () => track('invite_copied'));
    if (el.asyncCopyHostLink) el.asyncCopyHostLink.addEventListener('click', copyHostLink);
    if (el.asyncShareLink) el.asyncShareLink.addEventListener('click', shareLink);
    if (el.asyncNudge) el.asyncNudge.addEventListener('click', nudgePartner);
    if (el.asyncNudgeWa) el.asyncNudgeWa.addEventListener('click', nudgeWhatsApp);
    if (el.asyncNudgeSms) el.asyncNudgeSms.addEventListener('click', nudgeSms);
    if (el.asyncNudgeKakao) el.asyncNudgeKakao.addEventListener('click', nudgeKakao);
    if (el.asyncNotify) el.asyncNotify.addEventListener('click', enableNotify);
    if (el.asyncQrToggle) el.asyncQrToggle.addEventListener('click', toggleQr);
    if (el.asyncEmailHostLink) el.asyncEmailHostLink.addEventListener('click', emailHostLink);
    if (el.asyncDelete) el.asyncDelete.addEventListener('click', deleteBooth);
    if (el.asyncPhotoFile) {
      el.asyncPhotoFile.addEventListener('change', () => {
        const file = el.asyncPhotoFile.files && el.asyncPhotoFile.files[0];
        el.asyncPhotoFile.value = '';
        importPhoto(file);
      });
    }
    if (el.asyncDownloadPack) el.asyncDownloadPack.addEventListener('click', downloadFinalPack);
    if (el.asyncDownloadStory) el.asyncDownloadStory.addEventListener('click', () => downloadFinalSize('story'));
    if (el.asyncDownloadPrint) el.asyncDownloadPrint.addEventListener('click', () => downloadFinalSize('print'));
    if (el.asyncDownloadSquare) el.asyncDownloadSquare.addEventListener('click', () => downloadFinalSize('square'));
    if (el.asyncShareStory) el.asyncShareStory.addEventListener('click', () => shareFinalSize('story'));
    if (el.asyncShareSquare) el.asyncShareSquare.addEventListener('click', () => shareFinalSize('square'));
    if (el.asyncOpenFinal) {
      el.asyncOpenFinal.addEventListener('click', async () => {
        try {
          const view = await refresh();
          openFinal(view);
        } catch (err) { showError(el.asyncInviteError, friendly(err)); }
      });
    }
    if (el.asyncInviteHome) {
      el.asyncInviteHome.addEventListener('click', () => { stopWatching(); go('welcome'); });
    }

    if (el.asyncGuestStart) el.asyncGuestStart.addEventListener('click', guestStart);
    if (el.asyncJoinBack) el.asyncJoinBack.addEventListener('click', () => { stopWatching(); go('welcome'); });
    if (el.asyncPasteOpen) {
      el.asyncPasteOpen.addEventListener('click', () => {
        const parsed = parseInvite(el.asyncPasteLink.value);
        if (!parsed || !parsed.token) {
          showError(el.asyncPasteError, 'That link is not complete. Copy the whole invitation link from your partner.');
          return;
        }
        showError(el.asyncPasteError, '');
        openJoin(parsed.id, parsed.token);
      });
    }
    if (el.asyncDownload) el.asyncDownload.addEventListener('click', downloadFinal);
    if (el.asyncShareFinal) el.asyncShareFinal.addEventListener('click', shareFinal);
    if (el.asyncFinalHome) {
      el.asyncFinalHome.addEventListener('click', () => { stopWatching(); go('welcome'); });
    }

    window.addEventListener('pagehide', () => { stopCamera(); stopWatching(); });
    window.addEventListener('online', () => { if (state.session.view) refresh().then(() => {}).catch(() => {}); });
  }

  const API = {
    create: () => { whenTemplates().then(openCreate); },
    join: () => { whenTemplates().then(() => openJoin('', '')); },
    track,
  };

  function boot() {
    if (state.booted) return;
    state.booted = true;
    adoptLegacyStore();
    cache();
    bind();
    window.KBOOTH_ASYNC = API;
    track('landing_view');
    // Do not load the template file here: app.js loads it after the landing
    // page is visible, and an invitation link loads it in openFromUrl().
    openFromUrl()
      .then((handled) => { if (!handled) detectGuestDevice(); })
      .catch((err) => showError(el.asyncGuestError, friendly(err)));
  }

  // app.js builds its screen cache and shows the landing screen first. Wait for
  // its ready signal so an invitation link is not overwritten by that screen.
  function whenReady() {
    if (window.KBOOTH_APP && window.KBOOTH_APP.ready) { boot(); return; }
    window.addEventListener('kbooth:ready', boot, { once: true });
    setTimeout(() => { if (!state.booted) boot(); }, 1500);
  }
  if (document.readyState === 'complete') whenReady();
  else window.addEventListener('load', whenReady, { once: true });
})();
