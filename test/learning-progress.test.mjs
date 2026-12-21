import test from 'node:test';
import assert from 'node:assert/strict';
import { readLearningProgress, upsertGoogleAccount } from '../server/platform/auth.mjs';

test('progress: darslar va tugatilgan kurslar xp eventlaridan olinadi', async () => {
  const sql = async () => [
    { event_id: 'lesson:fizika-7:3' },
    { event_id: 'lesson:matematika-6:1' },
    { event_id: 'test:fizika-7:final' },
  ];
  assert.deepEqual(await readLearningProgress(sql, 'u1'), {
    lessons: ['fizika-7:3', 'matematika-6:1'],
    courses: ['fizika-7'],
  });
});

test('google kirish olib tashlangan rasmni qaytarmaydi', async () => {
  const queries = [];
  const sql = async (strings) => {
    queries.push(strings.join('?'));
    return [{ id: 'u1', photo_url: '' }];
  };
  await upsertGoogleAccount(sql, { sub: 's', email: 'a@b.uz', name: 'A', picture: 'https://g/p.jpg' });
  assert.match(queries[1], /COALESCE\(photo_url, ''\) = ''/);
});
