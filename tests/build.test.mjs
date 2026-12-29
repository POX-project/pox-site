// Checks the built site. Run after: node scripts/build.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), dist = join(root, 'dist');
const json = async f => JSON.parse(await readFile(join(root, `data/${f}.json`), 'utf8'));
const files = (await readdir(dist, { recursive: true })).filter(f => f.endsWith('.html') && !['__forms.html', 'project.html'].includes(f));
const html = Object.fromEntries(await Promise.all(files.map(async f => [f, await readFile(join(dist, f), 'utf8')])));

test('every project has its own page with a title and one h1', async () => {
  for (const p of await json('projects')) {
    const page = html[join('p', `${p.id}.html`)];
    assert.ok(page, p.id);
    assert.equal(page.match(/<h1/g).length, 1, p.id);
    assert.match(page, /<meta property="og:title"/);
  }
});

test('every local link, image, style and anchor exists', async () => {
  for (const [f, page] of Object.entries(html)) {
    for (const [, ref] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^https?:/.test(ref)) continue;
      const [path, hash] = ref.replace(/&amp;/g, '&').replace(/\?[^#]*/, '').split('#');
      const file = !path ? join(dist, f) : path.startsWith('/') ? join(dist, path) : resolve(dirname(join(dist, f)), path);
      await assert.doesNotReject(access(file), `${f} links to ${ref}`);
      if (hash) assert.match(await readFile(file, 'utf8'), new RegExp(`id="${hash}"`), `${f} links to ${ref}`);
    }
  }
});

test('the data is consistent', async () => {
  const [projects, devices, maintainers] = await Promise.all(['projects', 'devices', 'maintainers'].map(json));
  for (const p of projects) {
    assert.ok(p.supportedPhones.every(s => devices.some(d => s.includes(`(${d.codename}`))), `${p.id}: unknown device`);
    assert.ok(p.maintainers.every(n => maintainers.some(m => m.name === n)), `${p.id}: unknown maintainer`);
    assert.equal(p.changelog[0].version, p.version, `${p.id}: newest changelog entry is not the current version`);
    if (['Kernel', 'Recovery'].includes(p.category) && p.links.length) assert.ok(p.notice, `${p.id}: flashable but has no warning`);
  }
});

test('Netlify form fields match the visible form', async () => {
  const names = s => [...s.matchAll(/<(?:input|select|textarea)[^>]* name="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(names(html['request.html']), names(await readFile(join(dist, '__forms.html'), 'utf8')));
});
