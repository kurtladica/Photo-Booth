#!/usr/bin/env node
/* K-BOOTH access check.
 *
 * Runs from this folder with Node 18 or newer:
 *   node tools/check-access.mjs            read-only checks on the live project
 *   node tools/check-access.mjs --full     also runs one test booth and deletes it
 *
 * It reads the URL and anon key from config.js. It does not need or use a
 * service_role key. Exit code 1 means at least one check failed.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FULL = process.argv.includes('--full');
const config = readFileSync(join(ROOT, 'config.js'), 'utf8');
const URL_BASE = (/url:\s*'([^']+)'/.exec(config) || [])[1];
const ANON = (/anonKey:\s*'([^']+)'/.exec(config) || [])[1];

if (!URL_BASE || !ANON) {
  console.error('FAIL: config.js has no Supabase URL or anon key.');
  process.exit(1);
}
if (ANON.split('.').length === 3) {
  try {
    const payload = JSON.parse(Buffer.from(ANON.split('.')[1], 'base64url').toString('utf8'));
    if (payload.role !== 'anon') {
      console.error('FAIL: config.js does not hold an anon key. Stop and check it.');
      process.exit(1);
    }
  } catch { /* checked by the requests below */ }
}

let failed = 0;
function pass(name) { console.log('PASS  ' + name); }
function fail(name, detail) { failed += 1; console.error('FAIL  ' + name + (detail ? ': ' + detail : '')); }
function check(name, ok, detail) { if (ok) pass(name); else fail(name, detail); }

async function rpc(name, body, token) {
  const res = await fetch(`${URL_BASE}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: ANON,
      Authorization: `Bearer ${token || ANON}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body || {}),
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  const message = (data && (data.message || data.error_description || data.msg || data.error)) || '';
  return { status: res.status, data, message };
}

async function rest(path, token) {
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token || ANON}` },
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
}

async function signInAnon() {
  const res = await fetch(`${URL_BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.access_token) {
    throw new Error('anonymous sign-in failed: HTTP ' + res.status + ' ' + JSON.stringify(data));
  }
  return data.access_token;
}

function denied(r) {
  return [401, 403, 404].includes(r.status)
    || /permission denied|not allowed|does not exist/i.test(r.message || '');
}

async function readOnlyChecks() {
  // Functions that must never be open to the public key.
  const anonCalls = [
    ['booth_view', { p_id: 'AAAAAA' }, 'booth_view is blocked for anon'],
    ['booth_funnel', { p_days: 30 }, 'booth_funnel needs the passphrase for anon'],
    ['booth_token_role', { p_id: 'AAAAAA', p_token: 'x' }, 'booth_token_role is blocked for anon'],
    ['booth_is_viewer', { p_id: 'AAAAAA' }, 'booth_is_viewer is blocked for anon'],
    ['booth_can_upload', { p_id: 'AAAAAA', p_role: 'host' }, 'booth_can_upload is blocked for anon'],
    ['booth_expire', {}, 'booth_expire is blocked for anon'],
    ['booth_log_error', { p_page: '/', p_message: 'check' }, 'booth_log_error is blocked for anon'],
  ];
  for (const [fn, body, name] of anonCalls) {
    try {
      const r = await rpc(fn, body);
      const ok = fn === 'booth_funnel'
        ? (Array.isArray(r.data) === false && /not allowed|permission denied/i.test(r.message))
        : denied(r);
      check(name, ok, `HTTP ${r.status} ${r.message || JSON.stringify(r.data)}`);
    } catch (err) {
      fail(name, err.message);
    }
  }

  // Tables must not show rows to the public key.
  for (const table of ['booth_sessions', 'session_viewers', 'booth_events', 'booth_errors', 'booth_secrets']) {
    try {
      const r = await rest(`${table}?select=*&limit=3`);
      const empty = Array.isArray(r.data) ? r.data.length === 0 : true;
      check(`${table} shows no rows to anon`, empty && (r.status < 500),
        `HTTP ${r.status} ${Array.isArray(r.data) ? r.data.length + ' rows' : r.data && r.data.message}`);
    } catch (err) {
      fail(`${table} shows no rows to anon`, err.message);
    }
  }

  // The bucket stays private.
  try {
    const res = await fetch(`${URL_BASE}/storage/v1/object/list/session-photos`, {
      method: 'POST',
      headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: '', limit: 3 }),
    });
    const body = await res.text();
    const hasRows = body.includes('"name"');
    if (res.status === 400 || res.status === 401 || res.status === 403 || !hasRows) pass('photo bucket is private');
    else fail('photo bucket is private', `HTTP ${res.status} ${body.slice(0, 120)}`);
  } catch (err) {
    fail('photo bucket is private', err.message);
  }
}

async function fullCheck() {
  let host = '';
  let guest = '';
  let sessionId = '';
  let hostToken = '';
  try {
    host = await signInAnon();
    pass('anonymous visitor A signs in');
    guest = await signInAnon();
    pass('anonymous visitor B signs in');

    const made = await rpc('booth_create', { p_template: 'pink-romance', p_p1_name: 'Access Check' }, host);
    sessionId = made.data && made.data.sessionId;
    hostToken = made.data && made.data.hostToken;
    const guestToken = made.data && made.data.joinToken;
    check('booth_create makes a test booth', Boolean(sessionId && hostToken && guestToken),
      `HTTP ${made.status} ${made.message}`);
    if (!sessionId) return;

    const hostOpen = await rpc('booth_open', { p_id: sessionId, p_token: hostToken }, host);
    check('host can open the test booth', hostOpen.data && hostOpen.data.role === 'host',
      `HTTP ${hostOpen.status} ${hostOpen.message}`);

    const wrong = await rpc('booth_open', { p_id: sessionId, p_token: 'f'.repeat(48) }, host);
    check('a wrong token is refused', !wrong.data || wrong.data.role === undefined || /not valid|expired|ready/i.test(wrong.message),
      `HTTP ${wrong.status} ${wrong.message}`);

    const early = await rpc('booth_open', { p_id: sessionId, p_token: guestToken }, guest);
    check('guest link waits for the first photo', /not ready yet/i.test(early.message),
      `HTTP ${early.status} ${early.message || JSON.stringify(early.data)}`);

    const viewerCall = await rpc('booth_view', { p_id: sessionId }, host);
    check('booth_view is not callable by a viewer', denied(viewerCall),
      `HTTP ${viewerCall.status} ${JSON.stringify(viewerCall.data)}`);

    const hostRead = await rest(`booth_sessions?select=id&id=eq.${sessionId}`, host);
    check('host can read their own booth row', Array.isArray(hostRead.data) && hostRead.data.length === 1,
      `HTTP ${hostRead.status} ${JSON.stringify(hostRead.data)}`);

    const guestRead = await rest(`booth_sessions?select=id&id=eq.${sessionId}`, guest);
    check('a non-viewer cannot read the booth row', Array.isArray(guestRead.data) && guestRead.data.length === 0,
      `HTTP ${guestRead.status} ${JSON.stringify(guestRead.data)}`);

    const note = await rpc('booth_log_error', { p_page: '/__check__', p_message: 'Access check test note' }, host);
    check('a signed-in visitor can add an error note', note.data === true,
      `HTTP ${note.status} ${note.message || JSON.stringify(note.data)}`);
  } catch (err) {
    fail('full booth check', err.message);
  } finally {
    if (sessionId && hostToken) {
      try {
        const del = await rpc('booth_delete', { p_id: sessionId, p_token: hostToken }, host);
        check('test booth is deleted', del.data === true, `HTTP ${del.status} ${del.message}`);
      } catch (err) {
        fail('test booth is deleted', err.message);
      }
    }
  }
}

try {
  console.log(`Access check for ${URL_BASE}${FULL ? ' (with test booth)' : ''}`);
  await readOnlyChecks();
  if (FULL) await fullCheck();
  if (failed) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log('\nAll checks passed.');
} catch (err) {
  console.error('ERROR: ' + (err && err.message ? err.message : err));
  process.exit(1);
}
