import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { loadCourse } from '../server/content/lessons.mjs';
import { findKonspektCourse } from '../src/data/konspekt/index.js';
import { buildQuestionSet } from '../src/utils/quizGenerator.js';

// Kimyo konspekt kurslari: mavzular soni va tartibi, slug, "Tez tekshiruv" → karta mosligi, testlar tuzilishi.
const root = new URL('../src/data/konspekt/', import.meta.url);
const TOPICS = { 7: 25, 8: 28, 9: 27, 10: 26, 11: 26 };

for (const [grade, count] of Object.entries(TOPICS)) {
  test(`kimyo-${grade}: mavzular, slug, kartalar va testlar`, () => {
    const entry = findKonspektCourse(grade, null, 'kimyo');
    assert.equal(entry.key, `kimyo-${grade}`);
    assert.equal(entry.midterm, Math.floor(count / 2));
    const { topics } = loadCourse(entry);
    assert.deepEqual(topics.map((topic) => topic.id), Array.from({ length: count }, (_, i) => i + 1));
    assert.equal(new Set(topics.map((topic) => topic.slug)).size, count, 'slug takrorlangan');
    for (const topic of topics) {
      const label = `${grade}.${topic.id}`;
      const raw = readFileSync(new URL(`kimyo-${grade}/${topic.slug}.md`, root), 'utf8');
      assert.ok(!raw.includes('\uFFFD'), `${label}: UTF-8 buzilgan`);
      assert.ok(topic.title && topic.section && topic.sections.length === 5, `${label}: bo‘limlar`);
      const expected = [...raw.split('## Tez tekshiruv')[1].matchAll(/^\d+\. (.+) — \*\*(.+)\*\*\.?\r?$/gm)].map(([, front, back]) => ({ front, back }));
      assert.equal(expected.length, 3, `${label}: 3 ta savol`);
      assert.deepEqual(topic.flashcards, expected, `${label}: karta matni konspektdan farq qiladi`);
    }
    const check = (set, min, label) => {
      assert.ok(set.length >= min, `${label}: ${set.length} ta savol`);
      for (const q of set) {
        assert.equal(new Set(q.options).size, 4, `${label}: ${q.text}`);
        assert.ok(q.options[q.answer], `${label}: ${q.text}`);
      }
    };
    for (const topic of topics) check(buildQuestionSet({ topics: [topic], allTopics: topics, size: 15 }), Math.min(15, topic.id * 3), `${grade}.${topic.id}`);
    check(buildQuestionSet({ topics: topics.slice(0, entry.midterm), allTopics: topics, size: 20 }), 20, `${grade} oraliq`);
    check(buildQuestionSet({ topics, size: 30 }), 30, `${grade} yakuniy`);
  });
}

test('kimyo: jami 132 mavzu', () => {
  const files = Object.keys(TOPICS).flatMap((grade) => readdirSync(new URL(`kimyo-${grade}`, root)).filter((name) => name.endsWith('.md')));
  assert.equal(files.length, 132);
});
