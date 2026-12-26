import assert from 'node:assert/strict';
import test from 'node:test';
import { upsertGoogleAccount } from '../server/platform/auth.mjs';
import { enterFullscreen, inTelegram, leaveFullscreen, rememberTelegram } from '../src/utils/fullscreen.js';
import { getStreakWeek, toDateKey } from '../src/utils/streak.js';

test('Google bilan qayta kirish profilda o‘zgartirilgan ismni bosib yozmaydi', async () => {
  for (const existing of [[{ id: 'u1', display_name: 'Yangi Ism' }], []]) {
    const texts = [];
    const sql = (strings) => {
      const text = strings.join('?');
      texts.push(text);
      return Promise.resolve(/WHERE google_subject = \? LIMIT/.test(text) ? existing : [{ id: 'u1', status: 'active' }]);
    };
    await upsertGoogleAccount(sql, { sub: 'g1', email: 'a@b.uz', name: 'Eski Ism' });
    const write = texts.find((text) => /UPDATE app_users|INSERT INTO app_users/.test(text));
    assert.match(write, /display_name = COALESCE\(NULLIF\((app_users\.)?display_name, ''\)/);
  }
});

test('to‘liq vaqt ko‘rinishidagi sana streak’ni o‘chirmaydi', () => {
  // Toshkent yarim tuni UTC'da oldingi kun: ilgari 24-dekabr bo'lib qolardi.
  for (const value of ['2026-12-25', '2026-12-24T19:00:00.000Z', '2026-12-25T00:00:00.000Z', new Date('2026-12-24T19:00:00Z')]) {
    assert.equal(toDateKey(value), '2026-12-25');
    assert.equal(getStreakWeek(6, toDateKey(value), '2026-12-26').streak, 6);
  }
  assert.equal(toDateKey(null), null);
});

test('to‘liq ekran: javobsiz brauzer testni to‘xtatmaydi, Telegram’da o‘z buyruqlari ishlaydi', async () => {
  const style = new Map();
  globalThis.document = { fullscreenElement: null, documentElement: { requestFullscreen: () => new Promise(() => {}), style: { setProperty: (key, value) => style.set(key, value) } } };
  const store = new Map();
  globalThis.sessionStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const sent = [];
  globalThis.window = { TelegramWebviewProxy: { postEvent: (type) => sent.push(type) }, addEventListener() {} };
  try {
    rememberTelegram('');
    assert.equal(inTelegram(), false);
    await enterFullscreen();
    assert.equal(sent.length, 0);

    rememberTelegram('#tgWebAppData=abc&tgWebAppVersion=8.0');
    assert.equal(inTelegram(), true);
    await enterFullscreen();
    assert.ok(sent.includes('web_app_request_fullscreen'));
    window.Telegram.WebView.receiveEvent('safe_area_changed', { top: 40 });
    window.Telegram.WebView.receiveEvent('content_safe_area_changed', { top: 46 });
    assert.equal(style.get('--tg-top'), '86px');
    await leaveFullscreen();
    assert.ok(sent.includes('web_app_exit_fullscreen'));

    // Eski Telegram: faqat yoyish, noma'lum buyruq yuborilmaydi.
    sent.length = 0; store.clear();
    rememberTelegram('#tgWebAppData=abc&tgWebAppVersion=6.0');
    await enterFullscreen();
    assert.deepEqual(sent, ['web_app_expand']);
  } finally { delete globalThis.document; delete globalThis.window; delete globalThis.sessionStorage; }
});
