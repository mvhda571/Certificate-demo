import assert from 'node:assert/strict';
import test from 'node:test';
import { subjectOf } from '../src/utils/testSubject.js';

test('xatolar daftari: test id bo\'yicha fan to\'g\'ri aniqlanadi', () => {
  for (const [id, subject] of [
    ['mock-matematika-8001710', 'matematika'], ['mock-tarix-random', 'tarix'], ['algebra-8-konspekt-final', 'matematika'],
    ['geometriya-9-konspekt', 'matematika'], ['matematika-6-konspekt', 'matematika'], ['tarix-8-jahon-midterm', 'tarix'],
    ['kimyo-9-final', 'kimyo'], ['biologiya-9', 'biologiya'], ['fizika', 'fizika'], ['', 'other'],
  ]) assert.equal(subjectOf(id), subject, id);
});
