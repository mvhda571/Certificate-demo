import { loadCourse } from '../server/content/lessons.mjs';
import { handleContentRequest } from '../server/platform/content.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';
import { PLAN_LIMITS } from '../src/config/planLimits.js';
import { isPro, konspektCourses } from '../src/data/konspekt/index.js';

const ORIGIN = 'http://localhost';
export const DAY = 24 * 60 * 60 * 1000;
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const user = (overrides = {}) => ({ id: 'u1', role: 'student', status: 'active', created_at: new Date().toISOString(), trial_started_at: new Date().toISOString(), premium_until: null, ...overrides });
export const trial = user();
export const expired = user({ trial_started_at: new Date(Date.now() - 60 * DAY).toISOString() });
export const paid = user({ trial_started_at: expired.trial_started_at, premium_until: new Date(Date.now() + DAY).toISOString() });
export const pro = user({ ...paid, pro_until: paid.premium_until });
const admin = user({ role: 'admin', trial_started_at: expired.trial_started_at });
// Cheklovlardan oldin to'lagan Standart o'quvchi (migratsiya 028).
export const legacy = user({ ...paid, legacy_until: paid.premium_until });
// Standart va sinovda faqat config'dagi 3 ta Pro darslik ochiq.
export const limited = { trial, paid };
export const full = { pro, admin };

export function mockSql(account, states = new Map()) {
  const sql = async (strings, ...values) => {
    const query = strings.join('?');
    if (query.includes('SELECT u.*')) return account ? [account] : [];
    if (query.includes('auth_rate_limits')) return [{ hit_count: 1 }];
    if (query.includes('question_reviews')) return [];
    if (query.includes('INSERT INTO app_test_sessions')) { const now = new Date(); return [{ started_at: now, deadline_at: now, server_now: now }]; }
    if (query.includes('SELECT data FROM app_user_state')) return states.has(values[1]) ? [{ data: structuredClone(states.get(values[1])) }] : [];
    if (query.includes('INSERT INTO app_user_state')) {
      const [, key, data, previousId] = values;
      if (states.has(key) && (states.get(key).cur?.id ?? null) !== previousId) return [];
      states.set(key, JSON.parse(data));
      return [{ key }];
    }
    if (/UPDATE app_sessions|CREATE (TABLE|INDEX)|ALTER TABLE/.test(query)) return [];
    throw new Error(`Unexpected SQL: ${query}`);
  };
  sql.states = states;
  return sql;
}
export const get = (path) => new Request(`${ORIGIN}${path}`, { headers: { cookie } });
export const post = (path, body) => new Request(`${ORIGIN}${path}`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export const call = async (request, sql) => { const response = await handleContentRequest(request, sql); return { status: response.status, body: await response.json() }; };
export const practice = (sql, key, topicId, answer, lang) => call(post('/api/pro/practice', { key, topicId, answer, lang }), sql);

export const courses = Object.values(konspektCourses).filter(isPro);
export const isOpenCourse = (entry) => PLAN_LIMITS.openProCourses.includes(entry.key);

// Yopiq mavzularda bor, ochiq mavzularda (`openTopics` — nechta birinchi mavzu ochiq) va mavzu nomlarida yo'q matnlar.
export function secretsOf(entry, lang, openTopics = 0) {
  const { topics } = loadCourse(entry, lang);
  const closed = topics.slice(openTopics);
  const open = JSON.stringify([topics.slice(0, openTopics), entry.course.topics]);
  const texts = closed.flatMap((topic) => [
    ...topic.sections.map((section) => section.body), ...topic.flashcards.flatMap((card) => [card.front, card.back]),
    ...topic.quiz.flatMap((question) => [question.text, question.explanation]),
  ]);
  return texts.map((text) => JSON.stringify(text).slice(1, -1)).filter((text) => text.length > 12 && !open.includes(text));
}
