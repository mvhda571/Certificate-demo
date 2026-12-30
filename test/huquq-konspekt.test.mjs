import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { loadCourse } from '../server/content/lessons.mjs';
import { isLaw, konspektCourses, LAW_DIRECTIONS } from '../src/data/konspekt/index.js';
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
  'huquq-9': 'd47257cfcddf32dee93c329073e319d563789b7c9c69a8835976830fff990cde',
  'huquq-10': '0bf791df3967f472051421d3305d52256b5d6986b12c3e3f459bc40c1cb742c4',
  'huquq-11': 'f6fecccc2049019d808e3c04c1ba8a8bdd36a39b604f9acce4152b24b9be21cf',
  'pro-diplomatiya': 'c314ec29402a5e161711d908ef6b33fb505c4fd06b32fb71d470dcd39a5acae2',
  'pro-fuqarolik': '8db27844ab0f11756ec525b3f315f79c0e59ebf4fd0bb00a2542e9d30dc3a38a',
  'pro-jinoyat': '9675b003003a745f05d0cebef02930892c42a0b3303300b073e4ad48424fa279',
  'pro-jinoyat-protsessual': 'f3c130b59c66dc50e145dc2aa32bdae874b373b7ad2419e644a538eabf793898',
  'pro-mamuriy-javobgarlik': '3e6515d2827029c9c51439c6b17e551d488fc0f8dea5fddf7add44f98e8df617',
  'pro-mehnat': 'bfc6ada2bd7acf01391e54a75a4e9488cad29593ec58915b6baa730b989b796e',
  'pro-oila': '9a095adad9f9f59e1380beef9e6ff00dd32ef472124eadf8d53a203881f58dc3',
};
// Bu 5 kitobda imtihon savollari mavzu testlaridan olingan (test yig'ilganda takrori tashlanadi).
const EXAMS_FROM_QUIZ = ['pro-xalqaro-hujjatlar', 'pro-xalqaro-huquq', 'pro-xalqaro-tarix', 'pro-ozbekiston-diplomatiyasi', 'pro-diplomat-amaliyoti'];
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
    const authored = EXAMS_FROM_QUIZ.includes(dir) ? Object.values(base.quiz).flat() : questions;
    assert.equal(new Set(authored.map((question) => question.q)).size, authored.length, `${dir}: takror savol`);
    for (const question of questions) assert.ok(new Set(question.o).size === 4 && question.o[question.a] && question.e, question.q);
    assert.ok(base.exams.midterm.every((question) => question.t <= midterm) && base.exams.final.every((question) => question.t <= files.length));
    for (const lang of ['ru', 'en']) {
      for (const file of files) {
        const source = body(read(`${dir}/${file}`)).split(/^## /m);
        const other = body(read(`${dir}/${lang}/${file}`)).split(/^## /m);
        assert.deepEqual(other.map(numbers), source.map(numbers), `${dir}/${lang}/${file}`);
      }
      const translated = { quiz: json(`${dir}/${lang}/quiz.json`).topics, exams: json(`${dir}/${lang}/exams.json`), cards: json(`${dir}/${lang}/flashcards.json`) };
      for (const question of [...Object.values(translated.quiz).flat(), ...translated.exams.midterm, ...translated.exams.final]) assert.equal(new Set(question.o).size, 4, `${dir}/${lang}: ${question.q}`);
      const pairs = [...Object.keys(base.quiz).map((id) => [base.quiz[id], translated.quiz[id]]), [base.exams.midterm, translated.exams.midterm], [base.exams.final, translated.exams.final]];
      for (const [source, other] of pairs) {
        assert.deepEqual(other.map((q) => [q.a, numbers(q.q), ...q.o.map(numbers), numbers(q.e)]), source.map((q) => [q.a, numbers(q.q), ...q.o.map(numbers), numbers(q.e)]), `${dir}/${lang}`);
      }
      for (const id of Object.keys(base.cards)) assert.deepEqual(translated.cards[id].map((card) => numbers(card.join(' '))), base.cards[id].map((card) => numbers(card.join(' '))), `${dir}/${lang} karta ${id}`);
      assert.ok(loadCourse(entry, lang).topics.every((topic) => topic.translated), `${dir}/${lang}`);
    }
  }
});

test('xalqaro hujjatlar: Deklaratsiya matni ru/en da ham o‘zbekcha, "rasmiy matn emas" yozuvi har tilda', () => {
  const LABELS = { uz: ['> Izoh (hujjat matni emas): ', '> Izoh (qisqacha mazmun, rasmiy matn emas). '], ru: ['> Комментарий (не текст документа): ', '> Комментарий (краткое содержание, не официальный текст). '], en: ['> Note (not the text of the document): ', '> Note (short summary, not the official text). '] };
  const articles = (file, lang) => body(read(`pro-xalqaro-hujjatlar/${lang === 'uz' ? '' : `${lang}/`}${file}`)).split(/^## /m).slice(2, -1).map((part) => part.trim().split(/\n+/).slice(1));
  mdFiles('pro-xalqaro-hujjatlar').forEach((file, index) => {
    const source = articles(file, 'uz');
    for (const lang of ['uz', 'ru', 'en']) {
      const other = articles(file, lang);
      assert.equal(other.length, source.length);
      other.forEach((lines, row) => {
        assert.ok(lines.at(-1).startsWith(LABELS[lang][index < 3 ? 0 : 1]), `${file}/${lang}`);
        if (index < 3) assert.deepEqual(lines.slice(0, -1), source[row].slice(0, -1), `${file}/${lang}`);
      });
    }
  });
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

test('huquq yo‘nalishlari: har Pro kitob aynan bitta yo‘nalishda', () => {
  const tracks = Object.values(konspektCourses).filter((entry) => entry.group === 'huquq').map((entry) => entry.track).sort();
  assert.deepEqual(Object.values(LAW_DIRECTIONS).flat().sort(), tracks);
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
