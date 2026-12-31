import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { APP_ROOTS } from '../src/config/appRoutes.js';
import { MOCK_FORMATS } from '../server/content/examFormats.mjs';
import { isPro, konspektCourses } from '../src/data/konspekt/index.js';
import { examPages, examStructure, notFoundPage } from '../scripts/build-static.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('ilova yo\'llari: App.jsx, appRoutes.js va netlify.toml bir xil, qolgani 404', () => {
  const inApp = new Set([...read('src/App.jsx').matchAll(/<Route path="\/([a-z-]+)/g)].map((match) => match[1]));
  assert.deepEqual([...inApp].sort(), [...APP_ROOTS].sort());
  const rules = [...read('netlify.toml').matchAll(/from = "([^"]+)"\s+to = "([^"]+)"\s+status = (\d+)/g)].map((match) => match.slice(1).join(' '));
  assert.deepEqual(rules, ['/api/* /404.html 404', ...APP_ROOTS.map((root) => `/${root}/* /app.html 200`)]);
  assert.match(notFoundPage(), /content="noindex"/);
  assert.doesNotMatch(notFoundPage(), /canonical|undefined/);
});

test('imtihon tuzilishi har fanda 1 dan oxirgi topshiriqqacha uzluksiz', () => {
  for (const [subject, format] of Object.entries(MOCK_FORMATS)) {
    const rows = examStructure(format);
    assert.equal(rows.reduce((next, row) => (assert.equal(row.from, next, subject), row.to + 1), 1), format.total + 1, subject);
    for (const row of rows) assert.doesNotMatch(row.text, /undefined/);
  }
});

test('milliy sertifikat sahifalari: 1 + 7 fan, canonical, h1, breadcrumb; Pro, sana va narx yo\'q', () => {
  const pages = examPages();
  assert.equal(Object.keys(pages).length, 1 + Object.keys(MOCK_FORMATS).length);
  const unique = (pattern) => assert.equal(new Set(Object.values(pages).map((html) => html.match(pattern)[1])).size, Object.keys(pages).length);
  for (const pattern of [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/, /<h1>(.*?)<\/h1>/]) unique(pattern);
  const proTitles = Object.values(konspektCourses).filter(isPro).map((course) => course.title);
  for (const [path, html] of Object.entries(pages)) {
    assert.ok(html.includes(`<link rel="canonical" href="https://certificate-academy.uz${path}">`), path);
    assert.equal(html.match(/<h1>/g).length, 1);
    const crumbs = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(crumbs['@type'], 'BreadcrumbList');
    assert.equal(crumbs.itemListElement.at(-1).item, `https://certificate-academy.uz${path}`);
    assert.doesNotMatch(html, /so‘m|\/pro\b|pro-/, path);
    for (const title of proTitles) assert.ok(!html.includes(title), `${path}: ${title}`);
    const subject = path.split('/')[2];
    if (!subject) continue;
    assert.match(html, new RegExp(`${MOCK_FORMATS[subject].total} ta topshiriq</b> bor, vaqt <b>${MOCK_FORMATS[subject].minutes} daqiqa`));
    assert.equal(html.match(/<details>/g).length, 5);
    assert.match(html, new RegExp(`href="/savollar/${subject}"`));
  }
});
