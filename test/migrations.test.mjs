import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// scripts/db-migrate.mjs migratsiyani ';' bo'yicha bo'ladi va izoh qatorlarini keyin olib tashlaydi.
// Shuning uchun izoh ichidagi ';' buyruqni yarmidan kesib, production migratsiyasini buzadi.
const dir = new URL('../db/migrations/', import.meta.url);
const runner = readFileSync(new URL('../scripts/db-migrate.mjs', import.meta.url), 'utf8');

test('every migration file is listed in the migration runner', () => {
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.sql'))) {
    assert.ok(runner.includes(`'${file}'`), `${file} is missing from scripts/db-migrate.mjs`);
  }
});

test('migration comments contain no semicolons', () => {
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.sql'))) {
    readFileSync(new URL(file, dir), 'utf8').split('\n').forEach((line, index) => {
      if (line.trim().startsWith('--')) assert.ok(!line.includes(';'), `${file}:${index + 1} has ';' inside a comment`);
    });
  }
});
