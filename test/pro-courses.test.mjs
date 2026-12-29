import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generateExam } from '../server/content/examGenerator.mjs';
import { loadCourse } from '../server/content/lessons.mjs';
import { parseUserStateBody } from '../server/platform/userState.mjs';
import { loadDecks } from '../server/telegram/cards.mjs';
import { findRelevantNotes } from '../server/tutor/knowledge.mjs';
import { konspektCourses } from '../src/data/konspekt/index.js';
import { buildQuestionSet } from '../src/utils/quizGenerator.js';
import { call, courses, expired, full, get, isOpenCourse, legacy, limited, mockSql, post, secretsOf, trial } from './pro-helpers.mjs';

const MIDTERM = { kimyo: [7, 14], biologiya: [6, 13], fizika: [5, 13], tarix: [4, 12], matematika: [5, 24], 'ona-tili': [3, 11] };

test('12 ta pro kurs: midterm, savollar to‘plami va exams.json siz kurslar', () => {
  const paired = courses.filter((entry) => !entry.group); // Huquq kitoblari alohida: test/huquq-konspekt.test.mjs
  assert.equal(paired.length, 12);
  for (const [fan, [book, collection]] of Object.entries(MIDTERM)) {
    assert.equal(konspektCourses[`pro-${fan}`].midterm, book);
    assert.equal(konspektCourses[`pro-${fan}-toplam`].midterm, collection);
  }
  for (const [entry, lang] of paired.flatMap((item) => [[item, 'uz'], [item, 'ru']])) {
    const course = loadCourse(entry, lang);
    assert.ok(lang === 'uz' || course.topics.every((topic) => topic.translated), entry.key);
    assert.deepEqual(course.topics.map((topic) => topic.id), course.topics.map((_, index) => index + 1), entry.key);
    const build = (topics, size, allTopics = course.topics) => buildQuestionSet({ topics, allTopics, authored: topics.flatMap((topic) => topic.quiz), size, lang });
    const sets = [...course.topics.map((topic) => [build([topic], 15), 15]), [build(course.topics.slice(0, course.midterm.lastTopic), 20), 20], [build(course.topics, 30), 30],
      [build([course.topics[0]], 15, [course.topics[0]]), 15]]; // oxirgisi — obunasiz o'quvchi: faqat 1-mavzu ma'lumoti bilan
    for (const [set, size] of sets) {
      assert.equal(set.length, size, entry.key);
      for (const question of set) assert.ok(new Set(question.options).size === 4 && question.options[question.answer], `${entry.key}: ${question.text}`);
    }
  }
});

test('konspekt API: yopiq darslik matni chiqmaydi, 3 ta ochig‘i Standart va sinovda to‘liq, Pro va admin hammasini oladi, 1-mavzu hammaga ochiq', async () => {
  for (const [entry, lang] of courses.flatMap((item) => [[item, 'uz'], [item, 'ru']])) {
    const path = `/api/content/konspekt?key=${entry.key}&lang=${lang}`;
    assert.equal((await call(get(path), mockSql(null))).status, 401);
    for (const [name, account] of Object.entries({ ...limited, legacy, expired })) {
      const { status, body } = await call(get(path), mockSql(account));
      assert.equal(status, 200);
      const openTopics = isOpenCourse(entry) && name !== 'expired' ? body.topics.length : 1;
      assert.equal(/[а-я]{4}/i.test(body.topics[0].title), lang === 'ru');
      for (const topic of body.topics.slice(0, openTopics)) assert.ok(topic.sections.length && topic.flashcards.length && topic.quiz.length && !topic.locked);
      if (openTopics > 1) continue;
      const secrets = secretsOf(entry, lang, openTopics);
      assert.ok(secrets.length > 50, entry.key);
      for (const topic of body.topics.slice(openTopics)) assert.deepEqual(topic, { id: topic.id, title: topic.title, section: topic.section, sections: [], flashcards: [], quiz: [], locked: true, ...(lang === 'ru' && !entry.official && { translated: true }) });
      const text = JSON.stringify(body);
      assert.equal(secrets.find((secret) => text.includes(secret)), undefined, `${name} ${entry.key}`);
    }
    for (const account of Object.values(full)) {
      const { body } = await call(get(path), mockSql(account));
      assert.ok(body.topics.every((topic) => topic.sections.length && !topic.locked), entry.key);
    }
  }
});

test('yon yo‘llar: sinov testi, AI Tutor, bot kartalari va eski kurslar pro matnni bermaydi', async () => {
  assert.equal((await call(post('/api/tests/start', { source: 'exam', subject: 'pro' }), mockSql(trial))).status, 404);
  assert.equal(generateExam('kimyo', 5000).some((question) => question.id.startsWith('pro-')), false);
  assert.equal(Object.keys(loadDecks()).some((course) => course.startsWith('pro-')), false);
  for (const question of ['Nernst tenglamasi va elektroliz', 'Kristall maydon nazariyasi koordinatsion birikmalar', 'Mustaqil masalalar javoblari', 'Уравнение Нернста и электролиз']) {
    assert.equal((await findRelevantNotes(question, 50)).some((note) => note.file.startsWith('pro-')), false);
  }
  assert.equal(parseUserStateBody({ key: 'practice:pro-kimyo-toplam', data: {} }), null);
});

test('brauzer kodi pro matnni import qilmaydi', () => {
  const index = readFileSync(new URL('../src/data/konspekt/index.js', import.meta.url), 'utf8');
  assert.deepEqual([...index.matchAll(/^import .* from '(.+?)'/gm)].map((match) => match[1]), ['./buildCourse.js', './manifest.json']);
});
