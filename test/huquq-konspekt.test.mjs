import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { loadCourse } from '../server/content/lessons.mjs';
import { isLaw, konspektCourses } from '../src/data/konspekt/index.js';
import { buildQuestionSet } from '../src/utils/quizGenerator.js';

const ROOT = new URL('../src/data/konspekt/', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8').replace(/\r\n/g, '\n');
const json = (path) => JSON.parse(read(path));
const mdFiles = (dir) => readdirSync(new URL(`${dir}/`, ROOT)).filter((name) => name.endsWith('.md')).sort();
const numbers = (text) => (text.match(/\d+/g) || []).sort().join(' ');
const body = (text) => text.replace(/^---[\s\S]*?\n---/, '');

// Rasmiy matn o'zgarmasligi kerak: import qilingan .md fayllarning umumiy sha256 izi.
const SOURCE_HASH = {
  'huquq-8': '377358a1d232e5b686eb7cade4bbe5e974bb048981669e9f0fdd776b4e431e79',
  'pro-konstitutsiya': '577e93c0f041725c0ad7301bb2995463b1c571a063f274048a14eefe1004aaaf',
  'huquq-9': '64196f03708f3a347851d6b938b833c6575d319633d28ec1f80fd25c69c8f1d7',
  'huquq-10': '0bf791df3967f472051421d3305d52256b5d6986b12c3e3f459bc40c1cb742c4',
  'huquq-11': '386621deacaaa191c9c5efd4c91ad8c97f0a9427609ceabdd7d20f32e644b78d',
  'pro-diplomatiya': 'c314ec29402a5e161711d908ef6b33fb505c4fd06b32fb71d470dcd39a5acae2',
};
const school = Object.values(konspektCourses).filter((entry) => isLaw(entry) && !entry.official);
const official = Object.values(konspektCourses).filter((entry) => entry.official);

test('huquq: o‘zbekcha qonun matni import qilingan holicha', () => {
  for (const [dir, expected] of Object.entries(SOURCE_HASH)) {
    const hash = createHash('sha256');
    for (const file of mdFiles(dir)) hash.update(file).update(read(`${dir}/${file}`));
    assert.equal(hash.digest('hex'), expected, dir);
  }
});

test('huquq fani: mavzuga 10 savol, to‘liq imtihonlar, ru/en da raqamlar asl matndagidek', () => {
  for (const entry of school) {
    const { dir, midterm } = entry;
    const files = mdFiles(dir);
    const base = { quiz: json(`${dir}/quiz.json`).topics, exams: json(`${dir}/exams.json`), cards: json(`${dir}/flashcards-1.json`) };
    assert.deepEqual(Object.values(base.quiz).map((list) => list.length), files.map(() => 10), dir);
    const questions = [...Object.values(base.quiz).flat(), ...base.exams.midterm, ...base.exams.final];
    assert.equal(new Set(questions.map((question) => question.q)).size, questions.length, `${dir}: takror savol`);
    for (const question of questions) assert.ok(new Set(question.o).size === 4 && question.o[question.a] && question.e, question.q);
    assert.ok(base.exams.midterm.every((question) => question.t <= midterm) && base.exams.final.every((question) => question.t <= files.length));
    for (const lang of ['ru', 'en']) {
      for (const file of files) {
        const source = body(read(`${dir}/${file}`)).split(/^## /m);
        const other = body(read(`${dir}/${lang}/${file}`)).split(/^## /m);
        assert.deepEqual(other.map(numbers), source.map(numbers), `${dir}/${lang}/${file}`);
      }
      const translated = { quiz: json(`${dir}/${lang}/quiz.json`).topics, exams: json(`${dir}/${lang}/exams.json`), cards: json(`${dir}/${lang}/flashcards.json`) };
      const pairs = [...Object.keys(base.quiz).map((id) => [base.quiz[id], translated.quiz[id]]), [base.exams.midterm, translated.exams.midterm], [base.exams.final, translated.exams.final]];
      for (const [source, other] of pairs) {
        assert.deepEqual(other.map((q) => [q.a, numbers(q.q), ...q.o.map(numbers), numbers(q.e)]), source.map((q) => [q.a, numbers(q.q), ...q.o.map(numbers), numbers(q.e)]), `${dir}/${lang}`);
      }
      for (const id of Object.keys(base.cards)) assert.deepEqual(translated.cards[id].map((card) => numbers(card.join(' '))), base.cards[id].map((card) => numbers(card.join(' '))), `${dir}/${lang} karta ${id}`);
      assert.ok(loadCourse(entry, lang).topics.every((topic) => topic.translated), `${dir}/${lang}`);
    }
  }
});

test('qonun kitoblari: ru/en da nomlar tarjima, matn va testlar o‘zbekcha, modda takrorlanmaydi', () => {
  assert.ok(official.length > 0);
  for (const entry of official) {
    const uz = loadCourse(entry, 'uz');
    for (const lang of ['ru', 'en']) {
      const other = loadCourse(entry, lang);
      uz.topics.forEach((topic, index) => {
        const copy = other.topics[index];
        assert.ok(copy.title !== topic.title && copy.section !== topic.section && !copy.translated, `${entry.key}/${lang}: ${topic.title}`);
        assert.equal(numbers(copy.title), numbers(topic.title));
        assert.deepEqual([copy.sections, copy.flashcards, copy.quiz], [topic.sections, topic.flashcards, topic.quiz]);
      });
      assert.deepEqual(readdirSync(new URL(`${entry.dir}/${lang}/`, ROOT)).filter((name) => !name.endsWith('.md')), []);
    }
  }
});

test('huquq testlari: faqat yozma savollar, kartadan savol tuzilmaydi', () => {
  for (const entry of Object.values(konspektCourses).filter(isLaw)) {
    const { topics, midterm, final } = loadCourse(entry);
    for (const topic of topics) {
      const set = buildQuestionSet({ topics: [topic], allTopics: topics, authored: topic.quiz, size: 15, authoredOnly: true });
      assert.deepEqual(set.map((question) => question.text).sort(), topic.quiz.map((question) => question.text).sort(), `${entry.key} ${topic.id}`);
    }
    for (const [exam, size] of [[midterm, 20], [final, 30]]) {
      const covered = topics.slice(0, exam.lastTopic);
      assert.equal(buildQuestionSet({ topics: covered, authored: [...exam.questions, ...covered.flatMap((topic) => topic.quiz)], size, authoredOnly: true }).length, size, entry.key);
    }
  }
});

test('huquq lug‘ati: har atama uch tilda, takrorsiz', () => {
  const file = new URL('../docs/huquq-lugat.json', import.meta.url);
  assert.ok(existsSync(file));
  const { terms } = JSON.parse(readFileSync(file, 'utf8'));
  for (const term of terms) assert.ok(term.length === 3 && term.every(Boolean), term.join());
  for (const column of [0, 1, 2]) assert.equal(new Set(terms.map((term) => term[column])).size, terms.length);
});
