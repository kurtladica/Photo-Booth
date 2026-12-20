#!/usr/bin/env node
/* K-BOOTH release helper.
 *
 * Usage:
 *   node tools/release.mjs 20261218   set the asset version, rebuild the
 *                                     deploy folder and check it
 *   node tools/release.mjs --build    rebuild with the current version
 *   node tools/release.mjs --check    check only (writes nothing)
 *
 * The version is the one source for the cache-busting query (?v=...) in
 * index.html, sw.js, app.js and async-session.js. The offline cache name in
 * sw.js becomes YYYY-MM-DD (plus an optional letter). updates.js must use the
 * same date, so the release notes and the code ship together. A same-day fix
 * (letter suffix, for example 20261218b) does not show the notes again.
 */
import {
  readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync, copyFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'freebuff-sites-build', 'assets');

// Files served to visitors. Keep this list small: nothing else is published.
const SITE_FILES = [
  'index.html', 'styles.css', 'boot.js', 'config.js', 'lang.js', 'updates.js',
  'app.js', 'memories.js', 'async-session.js', 'ldr-templates.js', 'qrcode.js',
  'sw.js', 'site.webmanifest', 'stats.html',
];
const ASSET_FILES = [
  'assets/og-image.jpg',
  'assets/partner-a.jpg', 'assets/partner-a2.jpg', 'assets/partner-b.jpg', 'assets/partner-b2.jpg',
  'assets/icons/favicon.ico',
  'assets/icons/favicon-16.png', 'assets/icons/favicon-32.png',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-512.png',
];

function read(rel) { return readFileSync(join(ROOT, rel), 'utf8'); }
function write(rel, text) { writeFileSync(join(ROOT, rel), text); }

function parseVersion(input) {
  const m = /^(\d{4})(\d{2})(\d{2})([a-z]?)$/.exec(input || '');
  if (!m) throw new Error('Version must look like 20261218 or 20261218b.');
  return { query: input, sw: `${m[1]}-${m[2]}-${m[3]}${m[4]}` };
}

function currentVersion() {
  const m = /const VERSION = '([^']+)'/.exec(read('sw.js'));
  if (!m) throw new Error('Cannot read VERSION in sw.js.');
  const mm = /^(\d{4})-(\d{2})-(\d{2})([a-z]?)$/.exec(m[1]);
  if (!mm) throw new Error('sw.js VERSION has an unexpected shape: ' + m[1]);
  return { query: `${mm[1]}${mm[2]}${mm[3]}${mm[4]}`, sw: m[1] };
}

function bump(v) {
  for (const file of ['index.html', 'sw.js', 'async-session.js']) {
    const text = read(file);
    if (!/\?v=\d{8}[a-z]?/.test(text)) throw new Error(file + ' has no ?v= version to update.');
    write(file, text.replace(/\?v=\d{8}[a-z]?/g, `?v=${v.query}`));
  }
  const sw = read('sw.js');
  write('sw.js', sw.replace(/const VERSION = '[^']+'/, `const VERSION = '${v.sw}'`));
  const app = read('app.js');
  if (!/const ASSET_V = '\d{8}[a-z]?'/.test(app)) throw new Error('app.js has no ASSET_V to update.');
  write('app.js', app.replace(/const ASSET_V = '\d{8}[a-z]?'/, `const ASSET_V = '${v.query}'`));
}

function build() {
  if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'assets', 'icons'), { recursive: true });
  for (const file of SITE_FILES) {
    if (!existsSync(join(ROOT, file))) throw new Error('Missing site file: ' + file);
    copyFileSync(join(ROOT, file), join(OUT, file));
  }
  for (const file of ASSET_FILES) {
    if (!existsSync(join(ROOT, file))) throw new Error('Missing asset file: ' + file);
    mkdirSync(dirname(join(OUT, file)), { recursive: true });
    copyFileSync(join(ROOT, file), join(OUT, file));
  }
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(relative(OUT, full).split(sep).join('/'));
  }
  return out;
}

function check() {
  const errors = [];
  const v = currentVersion();

  // 1. One version everywhere.
  for (const file of ['index.html', 'sw.js', 'async-session.js']) {
    const found = [...read(file).matchAll(/\?v=(\d{8}[a-z]?)/g)].map((m) => m[1]);
    if (!found.length) errors.push(`${file}: no ?v= version found`);
    found.filter((x) => x !== v.query).forEach((x) => errors.push(`${file}: old version ?v=${x} (expected ${v.query})`));
  }
  const app = read('app.js');
  const av = /const ASSET_V = '([^']+)'/.exec(app);
  if (!av || av[1] !== v.query) errors.push(`app.js: ASSET_V is ${av ? av[1] : 'missing'} (expected ${v.query})`);
  const updates = read('updates.js');
  const uv = /version:\s*'([^']+)'/.exec(updates);
  const uvDate = uv ? uv[1].replace(/[a-z]$/, '') : '';
  if (!uv || uvDate !== v.sw.replace(/[a-z]$/, '')) {
    errors.push(`updates.js: version is ${uv ? uv[1] : 'missing'} (expected ${v.sw.replace(/[a-z]$/, '')})`);
  }

  // 2. The deploy folder holds exactly the listed files.
  if (!existsSync(OUT)) {
    errors.push('Deploy folder is missing. Run: node tools/release.mjs --build');
    return errors;
  }
  const expected = [...SITE_FILES, ...ASSET_FILES].sort();
  const actual = walk(OUT).sort();
  expected.filter((f) => !actual.includes(f)).forEach((f) => errors.push('Deploy folder is missing ' + f));
  actual.filter((f) => !expected.includes(f)).forEach((f) => errors.push('Deploy folder has an extra file: ' + f));

  // 3. Every local file that the page and the cache list ask for is there.
  const html = read('index.html');
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(https?:|#|mailto:|tel:|data:)/.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0].replace(/^\.?\//, '');
    if (clean) refs.add(clean);
  }
  try {
    const manifest = JSON.parse(read('site.webmanifest'));
    for (const icon of manifest.icons || []) {
      if (icon.src) refs.add(icon.src.replace(/^\//, ''));
    }
  } catch (err) {
    errors.push('site.webmanifest is not valid JSON: ' + err.message);
  }
  refs.forEach((ref) => { if (!actual.includes(ref)) errors.push('index.html/webmanifest points to a missing file: ' + ref); });

  const shellBlock = /const SHELL = \[([\s\S]*?)\];/.exec(read('sw.js'));
  if (!shellBlock) errors.push('sw.js: SHELL list not found');
  else {
    const shell = [...shellBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    shell.forEach((entry) => {
      const clean = entry.split(/[?#]/)[0].replace(/^\//, '') || 'index.html';
      if (!actual.includes(clean)) errors.push('sw.js SHELL points to a missing file: ' + entry);
    });
    if (!shell.includes('/')) errors.push('sw.js SHELL must include the root page "/"');
  }

  // 4. No secrets in the public config.
  if (/service_role/i.test(read('config.js')) && !/Never put the service_role/.test(read('config.js'))) {
    errors.push('config.js mentions service_role outside the warning comment');
  }

  // 5. Every copy in the deploy folder matches its source.
  for (const file of expected) {
    if (existsSync(join(ROOT, file)) && existsSync(join(OUT, file))) {
      const a = readFileSync(join(ROOT, file));
      const b = readFileSync(join(OUT, file));
      if (!a.equals(b)) errors.push('Deploy copy is out of date: ' + file);
    }
  }
  return errors;
}

function report(errors) {
  if (errors.length) {
    errors.forEach((e) => console.error('FAIL: ' + e));
    console.error(`\n${errors.length} problem(s) found.`);
    process.exitCode = 1;
    return;
  }
  const v = currentVersion();
  const files = walk(OUT);
  const bytes = files.reduce((n, f) => n + statSync(join(OUT, f)).size, 0);
  console.log(`OK  version ${v.query} (cache ${v.sw})`);
  console.log(`OK  deploy folder has ${files.length} files, ${(bytes / 1024).toFixed(0)} KB`);
}

function main() {
  const arg = process.argv[2];
  if (arg === '--check') {
    report(check());
    return;
  }
  if (arg === '--build') {
    build();
    report(check());
    return;
  }
  const v = arg ? parseVersion(arg) : currentVersion();
  if (arg) bump(v);
  build();
  report(check());
  console.log('Next: node tools/check-access.mjs --full   (checks the live Supabase project)');
  console.log('Then deploy the folder freebuff-sites-build to the site.');
}

try {
  main();
} catch (err) {
  console.error('ERROR: ' + (err && err.message ? err.message : err));
  process.exitCode = 1;
}
