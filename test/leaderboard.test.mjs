import assert from 'node:assert/strict';
import test from 'node:test';
import { awardXp, DAILY_TEST_XP_LIMIT, parseXpReward } from '../server/platform/leaderboard.mjs';

test('lesson XP rewards use a fixed server-side amount and a server-built event id', () => {
  assert.deepEqual(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '1', eventId: 'ignored' }), {
    type: 'lesson',
    eventId: 'lesson:tarix-6:1',
    xp: 0,
    subjectId: 'tarix-6',
    lessonId: '1',
    lessonTitle: null,
  });
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: 'lesson with spaces' }), null);
});

test('lesson rewards require a course and lesson that exist in the catalog', () => {
  assert.deepEqual(parseXpReward({
    type: 'lesson',
    subjectId: 'tarix-9-jahon',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  }), {
    type: 'lesson',
    eventId: 'lesson:tarix-9-jahon:1',
    xp: 0,
    subjectId: 'tarix-9-jahon',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  });
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'fake-course', lessonId: '1' }), null);
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '999' }), null);
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '1', lessonTitle: 'x'.repeat(161) }), null);
});

test('the browser cannot claim test XP: only server test sessions award it', () => {
  for (const body of [
    { type: 'test', testId: 'tarix', kind: 'mock', percent: 86 },
    { type: 'test', testId: 'tarix-6', kind: 'topic', topicId: '3', percent: 100 },
    { type: 'test', eventId: 'anything:goes:123', percent: 100 },
  ]) assert.equal(parseXpReward(body), null);
});

test('test XP is capped per Tashkent day inside the award query', async () => {
  let query = '';
  const sql = async (strings) => {
    query ||= strings.join('?');
    return [{ xp: 1200, streak: 1, last_study_date: '2026-02-02', awarded: 200 }];
  };
  const result = await awardXp(sql, 'user-1', { type: 'test', eventId: 'session:x', xp: 500, subjectId: 'tarix', lessonId: null, lessonTitle: 'x' });
  assert.equal(result.awarded, 200);
  assert.match(query, /test_today/);
  assert.match(query, /LEAST/);
  assert.equal(DAILY_TEST_XP_LIMIT, 1000);
});

test('study rewards change neither XP nor streak: only correct answers do', async () => {
  const reward = parseXpReward({ type: 'study' });
  assert.deepEqual(reward, { type: 'study', xp: 0 });
  let query = '';
  const sql = async (strings) => {
    query = strings.join('');
    return [{ xp: 250, streak: 4, last_study_date: '2026-02-02' }];
  };

  assert.deepEqual(await awardXp(sql, 'user-1', reward), {
    xp: 250,
    streak: 4,
    lastStudyDate: '2026-02-02',
    awarded: 0,
  });
  assert.doesNotMatch(query, /UPDATE/);
});

test('reytingda ism chiqadi, ism bo‘lmasa nik; email hech qachon chiqmaydi', async () => {
  const { publicName, publicNickname } = await import('../server/platform/leaderboard.mjs')
  const { readFileSync } = await import('node:fs')
  const id = '3f2504e0-4f89-11d3-9a0c-0305e82c3301'
  const user = { id, email: 'ali.v@test.uz', display_name: 'Ali Valiyev', nickname: 'Burgut' }
  assert.equal(publicName(user), 'Ali Valiyev')
  // Bo'sh ism, email'ning o'zi yoki @ gacha qismi — ism emas.
  for (const display_name of ['', '  ', null, 'ali.v', 'ali.v@test.uz']) {
    assert.equal(publicName({ ...user, display_name }), 'Burgut')
    assert.equal(publicName({ ...user, display_name, nickname: null }), publicNickname(id))
  }
  const live = readFileSync(new URL('../server/platform/realtime.mjs', import.meta.url), 'utf8')
  const select = live.slice(live.indexOf('export function sealLeaderboardQuery')).split('FROM app_users')[0]
  assert.match(select, /photo_url AS "photoURL"/)
  assert.doesNotMatch(select, /email|telegram|city|first_name|last_name/)
})

const GOOD_NAMES = ['Ali Valiyev', "O'ktam G'aniyev", 'O‘g‘iloy Jo‘rayeva', 'Oʻgʻiloy Gʻulomova', 'Maʼmura Sanʼatova', 'O`tkir Toʼrayev', 'Ўғилой Қодирова', 'Шаҳзод Ғуломов',
  // Nik filtridagi qisqa so'zlar ichida uchraydigan haqiqiy ismlar.
  'Rashitov Rashit', 'Rahmat Mehmonov', 'Hikmat Mengliyev', 'Ahmet Ahmetov', 'Сукачёв Иван', 'Лебанов Олег', 'Далбаев Ерлан',
  'A. Valiyev', 'Aliyev A.R.', 'Anna-Maria Kim', 'Ali 2010', 'O‘quvchixon Karimova', '김민준', 'Ali ❤️'];
const BAD_NAMES = ['+998 90 123 45 67', 'Ali 901234567', '９０１２３４５６７', 'ali@mail.uz', '@ali_uz', 'https://x.uz', 'HTTP x', 'www ali', 'www.ali', 't.me/ali', 'T me ali', 'mysite.uz', 'Kanal.COM ali',
  '<b>x</b>', 'Ali\u202Ebc', 'Admin', 'Bosh Админ', 'Certificate Academy', 'O‘quvchi-45BBE', 'Oʻquvchi 1', 'Fuck you', 'ali jalab', 'Сука', 'СУКА Иван', 'ҚЎТОҚ', 'пиздец'];

test('ism filtri: oddiy ismlar o‘tadi, telefon, havola, email va nojo‘ya so‘z saqlanmaydi', async () => {
  const { validateProfileInput } = await import('../server/platform/auth.mjs');
  for (const name of GOOD_NAMES) assert.equal(validateProfileInput({ name }).displayName, name);
  for (const name of BAD_NAMES) for (const field of ['name', 'displayName', 'firstName', 'lastName']) {
    assert.throws(() => validateProfileInput({ [field]: name }), { code: 'name_not_allowed' }, `${field}: ${name}`);
  }
});

test('bazada qolgan taqiqlangan ism reytingda chiqmaydi: o‘rniga nik yoki taxallus', async () => {
  const { publicName, publicNameSql, publicNickname } = await import('../server/platform/leaderboard.mjs');
  const user = { id: '3f2504e0-4f89-11d3-9a0c-0305e82c3301', email: 'a@test.uz' };
  for (const display_name of GOOD_NAMES) assert.equal(publicName({ ...user, display_name, nickname: 'Burgut' }), display_name);
  for (const display_name of BAD_NAMES) {
    assert.equal(publicName({ ...user, display_name, nickname: 'Burgut' }), 'Burgut', display_name);
    assert.equal(publicName({ ...user, display_name }), publicNickname(user.id), display_name);
  }
  // Jonli reyting shu qolipni Postgres'da ishlatadi: u yerda boshqacha tushuniladigan sintaksis bo'lmasin.
  const pattern = publicNameSql().match(/display_name !~ '((?:[^']|'')*)'/)[1].replaceAll("''", "'");
  assert.doesNotMatch(pattern, /\\[a-z]|\(\?/i);
  for (const name of BAD_NAMES) assert.match(name, new RegExp(pattern, 'u'));
});
