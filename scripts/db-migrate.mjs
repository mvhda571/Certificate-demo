import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

if (existsSync('.env')) process.loadEnvFile();
const connectionString = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL)?.trim();
if (!connectionString) {
  throw new Error('DATABASE_URL or DATABASE_URL_UNPOOLED is required. Add a Neon PostgreSQL connection string to .env.');
}

const migrations = [
  ['001-auth.sql', new URL('../db/migrations/001-auth.sql', import.meta.url)],
  ['002-learning-leaderboard.sql', new URL('../db/migrations/002-learning-leaderboard.sql', import.meta.url)],
  ['003-admin-feedback-activity.sql', new URL('../db/migrations/003-admin-feedback-activity.sql', import.meta.url)],
  ['004-admin-analytics.sql', new URL('../db/migrations/004-admin-analytics.sql', import.meta.url)],
  ['005-google-link-session-reason.sql', new URL('../db/migrations/005-google-link-session-reason.sql', import.meta.url)],
  ['006-exam-date.sql', new URL('../db/migrations/006-exam-date.sql', import.meta.url)],
  ['007-payments.sql', new URL('../db/migrations/007-payments.sql', import.meta.url)],
  ['008-payments-demo.sql', new URL('../db/migrations/008-payments-demo.sql', import.meta.url)],
  ['009-premium-manual.sql', new URL('../db/migrations/009-premium-manual.sql', import.meta.url)],
  ['010-learner-profile.sql', new URL('../db/migrations/010-learner-profile.sql', import.meta.url)],
  ['011-trial-avatar-replies.sql', new URL('../db/migrations/011-trial-avatar-replies.sql', import.meta.url)],
  ['012-telegram.sql', new URL('../db/migrations/012-telegram.sql', import.meta.url)],
  ['013-telegram-admin-referral.sql', new URL('../db/migrations/013-telegram-admin-referral.sql', import.meta.url)],
  ['014-reports-requests.sql', new URL('../db/migrations/014-reports-requests.sql', import.meta.url)],
  ['015-user-state.sql', new URL('../db/migrations/015-user-state.sql', import.meta.url)],
  ['016-referral-codes.sql', new URL('../db/migrations/016-referral-codes.sql', import.meta.url)],
  ['017-test-attempts.sql', new URL('../db/migrations/017-test-attempts.sql', import.meta.url)],
  ['018-lab-attempts.sql', new URL('../db/migrations/018-lab-attempts.sql', import.meta.url)],
  ['018-test-sessions-reviews.sql', new URL('../db/migrations/018-test-sessions-reviews.sql', import.meta.url)],
  ['019-ai-usage.sql', new URL('../db/migrations/019-ai-usage.sql', import.meta.url)],
  ['020-client-events.sql', new URL('../db/migrations/020-client-events.sql', import.meta.url)],
  ['021-password-resets.sql', new URL('../db/migrations/021-password-resets.sql', import.meta.url)],
  ['022-email-codes.sql', new URL('../db/migrations/022-email-codes.sql', import.meta.url)],
  ['023-pro-plan-nickname.sql', new URL('../db/migrations/023-pro-plan-nickname.sql', import.meta.url)],
  ['024-awards.sql', new URL('../db/migrations/024-awards.sql', import.meta.url)],
  ['025-test-parts.sql', new URL('../db/migrations/025-test-parts.sql', import.meta.url)],
  ['026-essay-check.sql', new URL('../db/migrations/026-essay-check.sql', import.meta.url)],
  ['027-streak-freeze.sql', new URL('../db/migrations/027-streak-freeze.sql', import.meta.url)],
  ['028-plan-limits.sql', new URL('../db/migrations/028-plan-limits.sql', import.meta.url)],
];

try {
  const sql = neon(connectionString);
  let statementCount = 0;
  for (const [, url] of migrations) {
    const migration = await readFile(fileURLToPath(url), 'utf8');
    const statements = migration
      .replace(/^\s*--.*$/gm, '') // izohlar avval olib tashlanadi: izoh ichida ham ';' bo'lishi mumkin
      .split(';')
      .map(statement => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await sql.query(statement);
    }
    statementCount += statements.length;
  }
  console.log(`Applied ${migrations.length} idempotent migrations (${statementCount} statements).`);
} catch (error) {
  const message = String(error?.message || error).replace(/postgres(?:ql)?:\/\/[^\s"'<>)]*/gi, '[database URL redacted]');
  console.error(`[db:migrate] Migration failed: ${message}`);
  process.exitCode = 1;
}
