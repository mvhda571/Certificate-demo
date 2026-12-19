import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('physics courses: every topic, midterm, final and mock exam builds full question sets', async () => {
  const server = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { findKonspektCourse } = await server.ssrLoadModule('/src/data/konspekt/index.js');
    const { buildQuestionSet } = await server.ssrLoadModule('/src/utils/quizGenerator.js');
    const { generateExam } = await server.ssrLoadModule('/src/utils/examGenerator.js');
    const check = (set, size, label) => {
      assert.equal(set.length, size, label);
      for (const q of set) {
        assert.equal(new Set(q.options).size, 4, `${label}: ${q.text}`);
        assert.ok(q.options[q.answer], `${label}: ${q.text}`);
      }
    };
    for (const [grade, count] of Object.entries({ 6: 8, 7: 7, 8: 6, 9: 6, 10: 7, 11: 7 })) {
      const { course } = findKonspektCourse(grade, null, 'fizika');
      assert.equal(course.topics.length, count);
      const build = (topics, size) => buildQuestionSet({ topics, allTopics: course.topics, authored: topics.flatMap((t) => t.quiz), size });
      for (const topic of course.topics) {
        assert.ok(topic.flashcards.length >= 6 && topic.sections.length, `${grade}.${topic.id}`);
        check(build([topic], 15), 15, `${grade}.${topic.id}`);
      }
      check(build(course.topics.slice(0, course.midterm.lastTopic), 20), 20, `${grade} midterm`);
      check(build(course.topics, 30), 30, `${grade} final`);
    }
    check(generateExam('fizika'), 20, 'fizika mock');
  } finally {
    await server.close();
  }
});
