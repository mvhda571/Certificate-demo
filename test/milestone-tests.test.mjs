import assert from 'node:assert/strict';
import test from 'node:test';
import { generateMilestoneQuestions } from '../src/utils/milestoneTests.js';
import historyPdfNotes from '../src/data/historyPdfNotes.json' with { type: 'json' };

// Bosqich testida har savolning faqat bitta to'g'ri javobi bo'lishi kerak: chalg'ituvchilar boshqa mavzudan.
test('milestone questions have exactly one option from the asked topic', () => {
  const lessons = historyPdfNotes['5'];
  const owner = new Map(lessons.flatMap((lesson) => lesson.facts.map((fact) => [fact, lesson.title])));
  for (const question of generateMilestoneQuestions(lessons, 60)) {
    const fromTopic = question.options.filter((option) => owner.get(option) === question.topic);
    assert.equal(fromTopic.length, 1, question.text);
    assert.equal(question.options[question.answer], fromTopic[0]);
  }
});

test('5th-grade history konspekt facts are split into separate items', () => {
  for (const lesson of historyPdfNotes['5']) {
    assert.ok(lesson.facts.length >= 3, `${lesson.id}: ${lesson.title}`);
    for (const fact of lesson.facts) assert.ok(fact.length < 220, `${lesson.id}: ${fact.slice(0, 60)}`);
  }
  assert.match(JSON.stringify(historyPdfNotes['5'][0].teacherAdvice), /Moddiy manba = Mavjud ashyo/);
});
