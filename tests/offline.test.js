// Checks the offline cache list in service-worker.js matches the files the game needs.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { APP_VERSION } from '../src/version.js';

const projectRoot = new URL('../', import.meta.url);

function listFiles(folder, extension) {
  return readdirSync(new URL(folder, projectRoot), { recursive: true })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith(extension))
    .map((file) => `./${folder}${file}`);
}

function cachedFiles() {
  const source = readFileSync(new URL('service-worker.js', projectRoot), 'utf8');
  const list = source.match(/const APP_FILES = \[([\s\S]*?)\];/)[1];
  return [...list.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

test('the service worker caches every stylesheet, game module, icon and font', () => {
  const cached = cachedFiles();
  const needed = [
    './',
    './index.html',
    './manifest.webmanifest',
    ...readdirSync(projectRoot).filter((file) => file.endsWith('.css')).map((file) => `./${file}`),
    ...listFiles('src/', '.js'),
    ...listFiles('icons/', '.png'),
    ...listFiles('fonts/', '.woff2'),
  ];
  const missing = needed.filter((file) => !cached.includes(file));
  assert.deepEqual(missing, []);
});

test('every file the service worker caches exists', () => {
  const missing = cachedFiles().filter((file) => !existsSync(new URL(file, projectRoot)));
  assert.deepEqual(missing, []);
});

test('the page links the manifest, icon and service worker', () => {
  const page = readFileSync(new URL('index.html', projectRoot), 'utf8');
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', projectRoot), 'utf8'));
  const main = readFileSync(new URL('src/main.js', projectRoot), 'utf8');
  const updates = readFileSync(new URL('src/updates.js', projectRoot), 'utf8');
  assert.match(page, /rel="manifest" href="manifest.webmanifest"/);
  assert.match(page, /rel="apple-touch-icon" href="icons\/icon-180.png"/);
  assert.match(page, /viewport-fit=cover/);
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.match(updates, /\.register\('\.\/service-worker\.js'\)/);
  assert.match(main, /registerServiceWorker\(/);
});

test('the version in Settings matches the offline cache version', () => {
  const source = readFileSync(new URL('service-worker.js', projectRoot), 'utf8');
  assert.match(source, new RegExp(`CACHE_VERSION = 'dragon-watch-v${APP_VERSION}'`));
});
