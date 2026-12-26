import { FREEZE_EVERY_DAYS } from '../../src/utils/streak.js';
import { applyFreezeSafely } from '../platform/awards.mjs';
import { InlineKeyboard } from 'grammy';
import { accessState, trialDays } from '../platform/access.mjs';
import { DatabaseUnavailableError, getDatabase } from '../platform/db.mjs';
import { tashkentDay } from '../tutor/quota.mjs';
import { adminChats, safeSend } from './notify.mjs';
import { topicAccuracy, topicTitle, weakTopics } from './questions.mjs';
import { t } from './texts.mjs';
import { escapeHtml, internalSecret, redact, secretMatches, siteUrl } from './util.mjs';

// Uzoq ishlar Netlify background funksiyasida (15 daqiqagacha): ommaviy xabar, cron xabarlari, AI Tutor javobi.
// Background funksiyani faqat TELEGRAM_INTERNAL_SECRET ni biladigan kod (webhook va cron) chaqira oladi.

export const WORKER_PATH = '/.netlify/functions/telegram-worker-background';
export const CRON_HOURS = [8, 14, 19, 21]; // Toshkent vaqti; cron UTC'da: 03, 09, 14, 16.
export const REMINDER_HOURS = [8, 14, 19, 21];
export const MAX_AUTO_PER_DAY = 2;
const SEND_INTERVAL_MS = 40; // sekundiga 25 tadan oshmaydi
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const DAY_MS = 86_400_000;

// Testlar navbatni almashtiradi (tarmoqqa chiqmaslik uchun).
export const jobQueue = {
  async enqueue(job) {
    const response = await fetch(`${siteUrl()}${WORKER_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-internal-secret': internalSecret() },
      body: JSON.stringify(job),
    });
    if (!response.ok) throw new Error(`worker responded ${response.status}`);
  },
};

export const enqueueJob = (job) => jobQueue.enqueue(job);

// Cron UTC soatini Toshkent soatiga o'giradi (UTC+5, yozgi vaqt yo'q).
export const tashkentHour = (now = new Date()) => (now.getUTCHours() + 5) % 24;

const dateOnly = (value) => (value ? String(value instanceof Date ? value.toISOString() : value).slice(0, 10) : null);
const dayDiff = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

const isStreakKind = (kind) => kind.startsWith('streak_');

// Bir o'quvchi uchun shu soatdagi avtomatik xabarlar, muhimlik tartibida: obuna, imtihon, streak, eslatma.
export function planMessages(user, hour, now = Date.now()) {
  const today = tashkentDay(now);
  const yesterday = tashkentDay(now - DAY_MS);
  const lastStudy = dateOnly(user.last_study_date);
  const plan = [];

  if (hour === 8) {
    const access = accessState(user, now);
    if (access.status === 'paid') {
      if (dayDiff(today, tashkentDay(Date.parse(access.paidUntil))) === 3) plan.push('sub_3d');
    } else {
      const trialEndDay = tashkentDay(Date.parse(access.trialEndsAt));
      const left = dayDiff(today, trialEndDay);
      if (left === 2) plan.push('trial_2d');
      else if (left === 0) plan.push('trial_end');
    }
    const exam = dateOnly(user.exam_date);
    if (exam) {
      const days = dayDiff(today, exam);
      if ([30, 7, 1].includes(days)) plan.push(`exam_${days}`);
    }
  }
  // Streak ogohlantirishi: kecha muzlagan bo'lsa ertalab; bugun hali yechilmagan bo'lsa 21:00 da —
  // muzlatish tayyor bo'lsa «muzlaydi», tayyor bo'lmasa «o'chadi».
  if (Number(user.streak) > 0 && lastStudy === yesterday) {
    if (hour === 8 && user.frozen_on === yesterday) plan.push('streak_frozen');
    if (hour === 21) plan.push(user.frozen_on && dayDiff(user.frozen_on, today) < FREEZE_EVERY_DAYS ? 'streak_risk' : 'streak_freeze');
  }
  // Bugun o'qib bo'lgan o'quvchiga eslatma yuborilmaydi; streak xabari ketgan soatda eslatma takrorlanmaydi.
  if (user.reminder_enabled && Number(user.reminder_hour) === hour && lastStudy !== today && !plan.some(isStreakKind)) {
    plan.push('reminder');
  }
  return plan;
}

function autoMessage(kind, user) {
  const lang = user.language;
  if (kind.startsWith('exam_')) return { text: t(lang, 'autoExam', { days: kind.slice(5) }) };
  const access = accessState(user);
  const until = access.endsAt ? new Date(access.endsAt).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' }) : '';
  const text = {
    sub_3d: t(lang, 'autoSub3d', { until }),
    trial_2d: t(lang, 'autoTrial2d', { until }),
    trial_end: t(lang, 'autoTrialEnd'),
    streak_risk: t(lang, 'autoStreakRisk', { streak: user.streak }),
    streak_freeze: t(lang, 'autoStreakFreeze', { streak: user.streak }),
    streak_frozen: t(lang, 'autoStreakFrozen', { streak: user.streak }),
    reminder: t(lang, 'autoReminder'),
  }[kind];
  const keyboard = ['sub_3d', 'trial_2d', 'trial_end'].includes(kind)
    ? new InlineKeyboard().text(t(lang, 'menuPremium'), 'premium')
    : new InlineKeyboard().text(t(lang, 'dailyButton'), 'qd');
  return { text, reply_markup: keyboard };
}

export async function runCron(sql, hour, now = Date.now()) {
  if (!CRON_HOURS.includes(hour)) return { sent: 0 };
  const today = tashkentDay(now);
  // Kecha o'qimaganlarning streak'i avval muzlatiladi: «streak uzilishi mumkin» xabari ularga ham boradi.
  await applyFreezeSafely(sql);
  const users = await sql`
    SELECT ta.chat_id, ta.language, ta.reminder_hour, ta.reminder_enabled,
           u.id, u.role, u.premium_until, u.trial_started_at, u.created_at, u.streak, u.last_study_date, u.exam_date
    FROM telegram_accounts ta
    JOIN app_users u ON u.id = ta.user_id
    WHERE NOT ta.blocked AND u.status = 'active' AND u.role = 'student'
  `;
  // Oxirgi muzlatilgan kun. Ustun hali qo'shilmagan bo'lsa ham boshqa xabarlar ketaveradi.
  const freezes = await sql`SELECT user_id, max(day)::text AS day FROM app_study_days WHERE frozen GROUP BY user_id`.catch(() => []);
  const frozenOn = new Map(freezes.map((row) => [row.user_id, row.day]));
  const counts = await sql`SELECT user_id, count(*)::int AS sent FROM telegram_notifications WHERE day = ${today} GROUP BY user_id`;
  const sentToday = new Map(counts.map((row) => [row.user_id, row.sent]));
  let sent = 0;

  for (const user of users) {
    const plan = planMessages({ ...user, frozen_on: frozenOn.get(user.id) }, hour, now);
    // Streak ogohlantirishi muhim: kunlik limit to'lgan bo'lsa ham bitta ortiqcha xabar bo'lib boradi.
    const room = MAX_AUTO_PER_DAY + (plan.some(isStreakKind) ? 1 : 0) - (sentToday.get(user.id) || 0);
    for (const kind of plan.sort((a, b) => isStreakKind(b) - isStreakKind(a)).slice(0, Math.max(0, room))) {
      // Avval band qilinadi: cron qayta ishga tushsa ham shu xabar shu kuni ikkinchi marta ketmaydi.
      const [claimed] = await sql`
        INSERT INTO telegram_notifications (user_id, kind, day) VALUES (${user.id}, ${kind}, ${today})
        ON CONFLICT DO NOTHING RETURNING kind
      `;
      if (!claimed) continue;
      const { text, reply_markup } = autoMessage(kind, user);
      const result = await safeSend(sql, user.chat_id, (api) => api.sendMessage(user.chat_id, text, { parse_mode: 'HTML', reply_markup }));
      if (result.ok) sent += 1;
      await sleep(SEND_INTERVAL_MS);
      if (result.blocked) break;
    }
  }

  if (hour === WEEKLY_HOUR && isSunday(today)) sent += await sendWeeklyReports(sql, users, today);

  if (hour === 21) {
    await sendDailyReport(sql);
    await sql`DELETE FROM telegram_notifications WHERE day < ${today}::date - 30`;
  }
  return { sent, users: users.length };
}

// 📈 Haftalik hisobot: yakshanba 19:00 (Toshkent), faqat shu hafta bot yoki saytda o'qigan o'quvchilarga.
export const WEEKLY_HOUR = 19;
export const isSunday = (day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 0;

export function weeklyText(lang, { answers, xp = 0, days = 0, streak = 0 }) {
  const correct = answers.filter((row) => row.is_correct).length;
  const lines = [t(lang, 'weeklyTitle'), ''];
  if (answers.length) lines.push(t(lang, 'weeklyAnswers', { total: answers.length, percent: Math.round((correct / answers.length) * 100) }));
  lines.push(t(lang, 'weeklyXp', { xp }), t(lang, 'weeklyDays', { days }), t(lang, 'weeklyStreak', { streak }));
  const [weak] = weakTopics(answers);
  const [best] = topicAccuracy(answers).slice(-1);
  if (best && best.percent >= 70) lines.push(t(lang, 'weeklyBest', { topic: escapeHtml(topicTitle(best.topic)), percent: best.percent }));
  if (weak) lines.push(t(lang, 'weeklyWeak', { topic: escapeHtml(topicTitle(weak.topic)), percent: weak.percent }));
  return { text: lines.join('\n'), weak: Boolean(weak) };
}

export async function sendWeeklyReports(sql, users, today) {
  const answers = await sql`
    SELECT user_id, question_id, is_correct FROM telegram_quiz_answers
    WHERE user_id IS NOT NULL AND answered_at >= now() - interval '7 days'
  `;
  const activity = await sql`
    SELECT user_id, COALESCE(sum(xp), 0)::int AS xp,
           count(DISTINCT (created_at AT TIME ZONE 'Asia/Tashkent')::date)::int AS days
    FROM app_xp_events WHERE created_at >= now() - interval '7 days'
    GROUP BY user_id
  `;
  const byUser = new Map();
  for (const row of answers) byUser.set(row.user_id, [...(byUser.get(row.user_id) || []), row]);
  const activityByUser = new Map(activity.map((row) => [row.user_id, row]));
  let sent = 0;
  for (const user of users) {
    const mine = byUser.get(user.id) || [];
    const act = activityByUser.get(user.id);
    if (!mine.length && !act?.days) continue;
    const [claimed] = await sql`
      INSERT INTO telegram_notifications (user_id, kind, day) VALUES (${user.id}, 'weekly', ${today})
      ON CONFLICT DO NOTHING RETURNING kind
    `;
    if (!claimed) continue;
    const { text, weak } = weeklyText(user.language, { answers: mine, xp: Number(act?.xp || 0), days: Number(act?.days || 0), streak: Number(user.streak || 0) });
    const reply_markup = weak
      ? new InlineKeyboard().text(t(user.language, 'drillButton'), 'qw')
      : new InlineKeyboard().text(t(user.language, 'dailyButton'), 'qd');
    const result = await safeSend(sql, user.chat_id, (api) => api.sendMessage(user.chat_id, text, { parse_mode: 'HTML', reply_markup }));
    if (result.ok) sent += 1;
    await sleep(SEND_INTERVAL_MS);
  }
  return sent;
}

// /stats va kunlik hisobot uchun umumiy raqamlar.
export async function collectStats(sql, trialDays) {
  const [row] = await sql`
    SELECT
      (SELECT count(*)::int FROM app_users WHERE role = 'student') AS students,
      (SELECT count(*)::int FROM app_users WHERE role = 'student'
         AND created_at >= (((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent')) AS new_today,
      (SELECT count(*)::int FROM (
         SELECT user_id FROM app_session_visits WHERE visit_day = (now() AT TIME ZONE 'Asia/Tashkent')::date
         UNION SELECT id FROM app_users WHERE last_study_date = (now() AT TIME ZONE 'Asia/Tashkent')::date
         UNION SELECT user_id FROM telegram_quiz_answers WHERE user_id IS NOT NULL
           AND answered_at >= (((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
       ) active) AS active_today,
      (SELECT count(*)::int FROM app_users WHERE role = 'student' AND status = 'active'
         AND (premium_until IS NULL OR premium_until <= now())
         AND trial_started_at + (${trialDays} * interval '1 day') > now()) AS on_trial,
      (SELECT count(*)::int FROM app_users WHERE role = 'student' AND premium_until > now()) AS subscribers,
      (SELECT COALESCE(sum(amount_tiyin), 0)::bigint FROM payment_transactions WHERE status = 'paid'
         AND paid_at >= (date_trunc('month', now() AT TIME ZONE 'Asia/Tashkent') AT TIME ZONE 'Asia/Tashkent')) AS month_tiyin,
      (SELECT COALESCE(sum(amount_tiyin), 0)::bigint FROM payment_transactions WHERE status = 'paid'
         AND paid_at >= (((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent')) AS today_tiyin,
      (SELECT count(*)::int FROM telegram_accounts) AS bot_linked,
      (SELECT count(*)::int FROM premium_requests WHERE status = 'pending') AS pending_receipts
  `;
  return {
    ...row,
    monthSom: Math.round(Number(row.month_tiyin || 0) / 100),
    todaySom: Math.round(Number(row.today_tiyin || 0) / 100),
  };
}

export function statsText(lang, stats) {
  const money = (value) => Number(value).toLocaleString('ru-RU');
  return t(lang, 'statsAdmin', {
    students: stats.students,
    newToday: stats.new_today,
    activeToday: stats.active_today,
    onTrial: stats.on_trial,
    subscribers: stats.subscribers,
    month: money(stats.monthSom),
    linked: stats.bot_linked,
    pending: stats.pending_receipts,
  });
}

async function sendDailyReport(sql) {
  const stats = await collectStats(sql, trialDays());
  for (const chat of await adminChats(sql)) {
    const text = `${t(chat.language, 'dailyReportTitle')}\n\n${statsText(chat.language, stats)}\n${t(chat.language, 'dailyReportToday', { today: Number(stats.todaySom).toLocaleString('ru-RU') })}`;
    await safeSend(sql, chat.chat_id, (api) => api.sendMessage(chat.chat_id, text, { parse_mode: 'HTML' }));
  }
}

// Ommaviy xabar oluvchilari: botga ulangan, bloklamagan, faol o'quvchilar (sinov/muddati tugagan bo'yicha filtr).
export async function broadcastRecipients(sql, audience) {
  const rows = await sql`
    SELECT ta.chat_id, u.id, u.role, u.premium_until, u.trial_started_at, u.created_at
    FROM telegram_accounts ta
    JOIN app_users u ON u.id = ta.user_id
    WHERE NOT ta.blocked AND u.status = 'active' AND u.role = 'student'
  `;
  if (audience === 'all') return rows;
  return rows.filter((row) => accessState(row).status === audience);
}

export async function runBroadcast(sql, { audience, text, adminChatId, lang }) {
  if (!['all', 'trial', 'expired'].includes(audience) || !text) return { delivered: 0, failed: 0 };
  let delivered = 0;
  let failed = 0;
  for (const recipient of await broadcastRecipients(sql, audience)) {
    // Admin matni oddiy matn sifatida yuboriladi (parse_mode yo'q): HTML/Markdown in'ektsiyasi bo'lmaydi.
    const result = await safeSend(sql, recipient.chat_id, (api) => api.sendMessage(recipient.chat_id, text));
    if (result.ok) delivered += 1; else failed += 1;
    await sleep(SEND_INTERVAL_MS);
  }
  if (adminChatId) {
    await safeSend(sql, adminChatId, (api) => api.sendMessage(adminChatId, t(lang, 'broadcastDone', { delivered, failed })));
  }
  return { delivered, failed };
}

// Background funksiya kirish nuqtasi. Netlify background javobini (202) o'zi qaytaradi; bu yerdagi status faqat testlar uchun.
export async function handleWorkerRequest(request, deps = {}) {
  if (request.method !== 'POST') return new Response('method_not_allowed', { status: 405 });
  if (!secretMatches(internalSecret(), request.headers.get('x-internal-secret') || '')) {
    return new Response('unauthorized', { status: 401 });
  }
  let job;
  try {
    job = await request.json();
  } catch {
    return new Response('invalid_json', { status: 400 });
  }
  try {
    const sql = deps.sql || getDatabase();
    if (job?.job === 'cron') await runCron(sql, Number(job.hour));
    else if (job?.job === 'broadcast') await runBroadcast(sql, job);
    // tutor.mjs jobs.mjs'ni import qiladi, shuning uchun bu yerda dinamik import (aylana bog'lanish bo'lmasin).
    else if (job?.job === 'tutor') await (await import('./tutor.mjs')).runTutorJob(sql, job, deps);
    else return new Response('unknown_job', { status: 400 });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) return new Response('backend_not_configured', { status: 503 });
    console.error('[telegram-worker] job failed:', job?.job, redact(error?.message || error));
    return new Response('failed', { status: 500 });
  }
  return new Response('ok', { status: 200 });
}
