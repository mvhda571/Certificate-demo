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
  'pro-konstitutsiya': '3675efaeb85c7204c079b05647b240107a78afec2cb1feeddbdede17d5313781',
  'huquq-9': '64196f03708f3a347851d6b938b833c6575d319633d28ec1f80fd25c69c8f1d7',
  'huquq-10': '0bf791df3967f472051421d3305d52256b5d6986b12c3e3f459bc40c1cb742c4',
  'huquq-11': '386621deacaaa191c9c5efd4c91ad8c97f0a9427609ceabdd7d20f32e644b78d',
  'pro-diplomatiya': 'c314ec29402a5e161711d908ef6b33fb505c4fd06b32fb71d470dcd39a5acae2',
  'pro-fuqarolik': '158b2ee9d624f8f564809e4d33afb362f6f638a791a122caae2eafaad6d4c017',
  'pro-jinoyat': 'adcdb7c6bbed0c45b4c33381eb9621acbe6f73e01bd84be93ae0e6daf5f6fcfc',
  'pro-jinoyat-protsessual': '4f58d36219f64ba3fea21f6255407fee7b8f9a0779efe1c5bd0e81ed9e0b35bf',
  'pro-mamuriy-javobgarlik': '736fcb54d8a0a3229e8ed80642cf8d8d6bc3ecf6123d369af1e511ac96fd07ff',
  'pro-mehnat': '678e5c04359203dac465709cb4377a5aa542a6a80148b706f897f2fa7d382cd9',
  'pro-oila': 'db62ab3a1529cb224b233c138c1b6174e8fd6d92a2b0786b4d93c5bae45d94f8',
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

test('qonun kitoblari: ru/en da nomlar, izoh va xarita tarjima, modda matni va testlar o‘zbekcha', () => {
  const NOTE = '> Izoh (qonun matni emas): ';
  const isMap = (section) => section.heading === 'Xotira xaritasi';
  assert.ok(official.length > 0);
  for (const entry of official) {
    const uz = loadCourse(entry, 'uz');
    for (const lang of ['ru', 'en']) {
      const other = loadCourse(entry, lang);
      const { articles, hook } = json(`${entry.dir}/${lang}/notes.json`);
      const used = new Set();
      uz.topics.forEach((topic, index) => {
        const copy = other.topics[index];
        const where = `${entry.key}/${lang} ${topic.id}`;
        assert.ok(copy.title !== topic.title && copy.section !== topic.section && !copy.translated, where);
        assert.equal(numbers(copy.title), numbers(topic.title));
        assert.deepEqual([copy.flashcards, copy.quiz], [topic.flashcards, topic.quiz]);
        assert.deepEqual(copy.sections.map((section) => section.heading), topic.sections.map((section) => section.heading));
        topic.sections.forEach((section, order) => {
          const source = section.body.split(/\r?\n/);
          const lines = copy.sections[order].body.split('\n');
          assert.deepEqual(lines.map(numbers), source.map(numbers), where);
          lines.forEach((line, row) => {
            const article = isMap(section) ? line.split('|')[1]?.trim() : section.heading.match(/^(\S+?)-modda/)?.[1];
            const ours = isMap(section) ? row === 0 || article in articles : source[row].startsWith(NOTE);
            if (!ours) return assert.equal(line, source[row], where);
            if (isMap(section) && row > 0) return assert.equal(line.split('|')[3].trim(), articles[article][1], where);
            assert.notEqual(line, source[row], where);
            if (!isMap(section)) { assert.ok(line.startsWith(NOTE) && line.includes(hook), where); used.add(article); }
          });
        });
      });
      assert.deepEqual([...used].sort(), Object.keys(articles).sort(), `${entry.key}/${lang}`);
    }
  }
});

test('huquq kurslari: har mavzuda kamida 10 ta takrorlanmagan savol', () => {
  for (const entry of Object.values(konspektCourses).filter(isLaw)) {
    const quiz = json(`${entry.dir}/quiz.json`).topics;
    for (const file of mdFiles(entry.dir)) {
      const id = Number(file.slice(0, 2));
      const list = quiz[id] || [];
      assert.ok(list.length >= 10 && new Set(list.map((question) => question.q)).size === list.length, `${entry.key} ${id}: ${list.length}`);
      for (const question of list) assert.ok(new Set(question.o).size === 4 && question.o[question.a] && question.e, question.q);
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
