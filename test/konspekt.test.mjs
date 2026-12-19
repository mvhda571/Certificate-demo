import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildManifest } from '../scripts/build-konspekt-manifest.mjs';
import { generateExam } from '../server/content/examGenerator.mjs';
import { loadCourse } from '../server/content/lessons.mjs';
import { examSubjects } from '../src/data/examSubjects.js';
import { findKonspektCourse } from '../src/data/konspekt/index.js';
import { buildQuestionSet } from '../src/utils/quizGenerator.js';

function check(set, size, label) {
  assert.equal(set.length, size, label);
  for (const q of set) {
    assert.equal(new Set(q.options).size, 4, `${label}: ${q.text}`);
    assert.ok(q.options[q.answer], `${label}: ${q.text}`);
  }
}

test('physics courses: every topic, midterm and final builds full question sets', () => {
  for (const [grade, count] of Object.entries({ 6: 8, 7: 7, 8: 6, 9: 6, 10: 7, 11: 7 })) {
    const course = loadCourse(findKonspektCourse(grade, null, 'fizika'));
    assert.equal(course.topics.length, count);
    const build = (topics, size) => buildQuestionSet({ topics, allTopics: course.topics, authored: topics.flatMap((t) => t.quiz), size });
    for (const topic of course.topics) {
      assert.ok(topic.flashcards.length >= 6 && topic.sections.length, `${grade}.${topic.id}`);
      check(build([topic], 15), 15, `${grade}.${topic.id}`);
    }
    check(build(course.topics.slice(0, course.midterm.lastTopic), 20), 20, `${grade} midterm`);
    check(build(course.topics, 30), 30, `${grade} final`);
  }
});

test('platform exams return 20 questions for every subject', () => {
  for (const { id } of examSubjects) {
    const questions = generateExam(id);
    assert.equal(questions.length, 20, id);
    for (const q of questions) assert.ok(q.options[q.answer], id);
  }
});

test('manifest.json matches the course files (npm run build updates it)', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('../src/data/konspekt/manifest.json', import.meta.url), 'utf8')), JSON.parse(JSON.stringify(buildManifest())));
});
