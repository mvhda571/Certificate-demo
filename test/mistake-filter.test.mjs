import assert from 'node:assert/strict';
import test from 'node:test';
import { createMistakeFilter } from '../server/tutor/mistakeFilter.mjs';

test('konspektda yo‘q ✅ shakl o‘quvchiga yuborilmaydi, qolgan matn o‘zgarmaydi', () => {
  const filter = createMistakeFilter('men + ni → meni, sening');
  const parts = ['Salom\n❌ men', 'ni → ✅ meni\n', '❌ sening → ✅ senning\nTam', 'om'];
  assert.equal(parts.map((part) => filter.push(part)).join('') + filter.flush(), 'Salom\n❌ menni → ✅ meni\nTamom');
  assert.equal(filter.dropped.length, 1);
});
