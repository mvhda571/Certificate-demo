import { randomBytes } from 'node:crypto';
import { InlineKeyboard } from 'grammy';
import { STREAK_GOAL } from '../../src/utils/streak.js';
import { recordStudySafely } from '../platform/awards.mjs';
import { awardXp, DailyXpLimitError, XP_PER_CORRECT } from '../platform/leaderboard.mjs';
import { tashkentDay } from '../tutor/quota.mjs';
import { dailyQuestions, drillQuestions, questionById, pickQuestions, SUBJECTS, topicTitle, weakTopics } from './questions.mjs';
import { advanceSession, getSession, setSession } from './store.mjs';
import { requireAccount, requireActive, siteButton } from './ui.mjs';
import { escapeHtml, redact, siteUrl } from './util.mjs';

// Test, kunlik test, xatolarim, namuna savollar va "Natijam".
// To'g'ri javob callback_data'ga yozilmaydi: tugmada faqat test nonce'i, savol raqami va tanlangan harf bor.

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const subjectName = (ctx, subject) => ctx.tr(`subject_${subject}`);
const short = (text, max = 90) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function questionText(ctx, question, number, total) {
  const options = question.options.map((option, index) => `<b>${LETTERS[index]})</b> ${escapeHtml(option)}`).join('\n');
  return `<b>${ctx.tr('questionOf', { n: number, total })}</b> · ${subjectName(ctx, question.subject)}\n\n${escapeHtml(question.question)}\n\n${options}`;
}

// Joriy savolni yuboradi. Rasm ochilmasa savol o'tkazib yuboriladi va keyingisi olinadi.
async function sendCurrent(ctx, data) {
  let current = data;
  while (current.index < current.ids.length) {
    const question = questionById(current.ids[current.index]);
    if (question?.image) {
      try {
        await ctx.replyWithPhoto(`${siteUrl()}${question.image}`);
      } catch (error) {
        console.warn('[telegram] question image skipped:', question.id, redact(error?.description || error?.message));
        current = { ...current, index: current.index + 1, skipped: (current.skipped || 0) + 1 };
        await setSession(ctx.sql, ctx.chat.id, 'quiz', current);
        continue;
      }
    }
    if (!question) {
      current = { ...current, index: current.index + 1, skipped: (current.skipped || 0) + 1 };
      await setSession(ctx.sql, ctx.chat.id, 'quiz', current);
      continue;
    }
    const keyboard = new InlineKeyboard();
    question.options.forEach((option, index) => keyboard.text(LETTERS[index], `qa:${current.nonce}:${current.index}:${index}`));
    await ctx.reply(questionText(ctx, question, current.index + 1, current.ids.length), { parse_mode: 'HTML', reply_markup: keyboard });
    return;
  }
  await finishQuiz(ctx, current);
}

async function startQuiz(ctx, mode, questions, extra = {}) {
  if (!questions.length) return ctx.reply(ctx.tr('noQuestions'));
  const data = { nonce: randomBytes(4).toString('hex'), mode, ids: questions.map((q) => q.id), index: 0, correct: 0, wrong: [], skipped: 0, ...extra };
  await setSession(ctx.sql, ctx.chat.id, 'quiz', data);
  if (ctx.lang !== 'uz') await ctx.reply(ctx.tr('questionsUzOnly'));
  return sendCurrent(ctx, data);
}

async function finishQuiz(ctx, data) {
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  const answered = data.ids.length - (data.skipped || 0);
  const percent = answered ? Math.round((data.correct / answered) * 100) : 0;
  const lines = [ctx.tr('quizResult', { correct: data.correct, total: answered, percent })];
  if (data.skipped) lines.push(ctx.tr('quizSkipped', { count: data.skipped }));
  if (data.wrong.length) {
    lines.push('', `<b>${ctx.tr('wrongList')}</b>`);
    for (const id of data.wrong) {
      const question = questionById(id);
      if (question) lines.push(`• ${escapeHtml(short(question.question))}\n  ✅ ${escapeHtml(short(question.options[question.correct], 60))}`);
    }
  }
  // Botdagi har qanday testning to'g'ri javoblari kunlik streak'ga qo'shiladi.
  const study = data.mode !== 'sample' && ctx.account ? await recordStudySafely(ctx.sql, ctx.account.id, data.correct) : null;
  if (data.mode === 'daily' && ctx.account) {
    // Kunlik test: har to'g'ri javob XP_PER_CORRECT (saytdagi bilan bir xil), kuniga bir marta (event_id).
    const xp = data.correct * XP_PER_CORRECT;
    const result = xp > 0
      ? await awardXp(ctx.sql, ctx.account.id, {
        eventId: `tg-daily:${tashkentDay()}`, type: 'test', xp, subjectId: 'telegram', lessonTitle: `Telegram kunlik test · ${percent}%`,
      }).catch((error) => { if (error instanceof DailyXpLimitError) return null; throw error; })
      : null;
    if (result?.awarded) lines.push('', ctx.tr('dailyXp', { xp: result.awarded }));
    lines.push('', ctx.tr('dailyDone', { streak: study?.streak ?? effectiveStreak(ctx.account) }));
  }
  if (study && study.todayCorrect < STREAK_GOAL) lines.push(ctx.tr('streakLeft', { left: STREAK_GOAL - study.todayCorrect }));
  if (data.mode === 'sample') {
    return ctx.reply(`${lines.join('\n')}\n\n${ctx.tr('sampleEnd')}`, { parse_mode: 'HTML', reply_markup: siteButton(ctx.lang, 'startOnSite') });
  }
  return ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
}

async function answer(ctx) {
  const [, nonce, indexText, choiceText] = ctx.callbackQuery.data.split(':');
  const index = Number(indexText);
  const choice = Number(choiceText);
  const session = await getSession(ctx.sql, ctx.chat.id);
  const data = session.data;
  if (session.state !== 'quiz' || data.nonce !== nonce || data.index !== index) {
    return ctx.answerCallbackQuery({ text: ctx.tr('alreadyAnswered') });
  }
  const question = questionById(data.ids[index]);
  if (!question || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length) {
    return ctx.answerCallbackQuery();
  }
  const correct = choice === question.correct;
  const next = {
    ...data,
    index: index + 1,
    correct: data.correct + (correct ? 1 : 0),
    wrong: correct ? data.wrong : [...data.wrong, question.id],
  };
  // Holat faqat shu savolda turgan bo'lsa o'zgaradi: ikkinchi bosish (yoki parallel so'rov) hisoblanmaydi.
  if (!(await advanceSession(ctx.sql, ctx.chat.id, { state: 'quiz', nonce, index }, next))) {
    return ctx.answerCallbackQuery({ text: ctx.tr('alreadyAnswered') });
  }
  await ctx.answerCallbackQuery();
  if (ctx.account && data.mode !== 'sample') {
    await ctx.sql`
      INSERT INTO telegram_quiz_answers (chat_id, user_id, question_id, subject, mode, is_correct)
      VALUES (${ctx.chat.id}, ${ctx.account.id}, ${question.id}, ${question.subject}, ${data.mode}, ${correct})
    `;
  }
  await ctx.editMessageReplyMarkup().catch(() => {});
  const verdict = correct ? ctx.tr('answerCorrect') : ctx.tr('answerWrong', { letter: LETTERS[question.correct], option: escapeHtml(question.options[question.correct]) });
  const explanation = question.explanation ? `\n\n💡 ${escapeHtml(question.explanation)}` : '';
  await ctx.reply(`${ctx.tr('yourAnswer', { letter: LETTERS[choice] })}\n${verdict}${explanation}`, { parse_mode: 'HTML' });
  return sendCurrent(ctx, next);
}

async function mistakeIds(sql, userId, limit = 10) {
  const rows = await sql`
    SELECT question_id FROM (
      SELECT DISTINCT ON (question_id) question_id, is_correct, answered_at
      FROM telegram_quiz_answers
      WHERE user_id = ${userId}
      ORDER BY question_id, answered_at DESC
    ) latest
    WHERE NOT is_correct
    ORDER BY answered_at DESC
  `;
  const ids = rows.map((row) => row.question_id).filter((id) => questionById(id));
  return { ids: ids.slice(0, limit), total: ids.length };
}

async function dailyDoneCount(sql, userId) {
  const [row] = await sql`
    SELECT count(DISTINCT question_id)::int AS done FROM telegram_quiz_answers
    WHERE user_id = ${userId} AND mode = 'daily'
      AND answered_at >= (((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
  `;
  return row?.done || 0;
}

// Oxirgi 30 kundagi bot javoblari: zaif mavzular shu yerdan hisoblanadi.
export async function recentAnswers(sql, userId, days = 30) {
  return sql`
    SELECT question_id, is_correct FROM telegram_quiz_answers
    WHERE user_id = ${userId} AND answered_at >= now() - (${days} * interval '1 day')
  `;
}

async function startDrill(ctx) {
  const topics = weakTopics(await recentAnswers(ctx.sql, ctx.account.id));
  if (!topics.length) return ctx.reply(ctx.tr('drillNone'));
  const list = topics.map((item) => `• ${escapeHtml(topicTitle(item.topic))} — ${item.percent}%`).join('\n');
  await ctx.reply(ctx.tr('drillIntro', { list }), { parse_mode: 'HTML' });
  // Bazadagi mode CHECK'i (quiz/daily/mistakes) o'zgarmasin: mashq xatolar ustida ishlash sifatida yoziladi.
  return startQuiz(ctx, 'mistakes', drillQuestions(topics, 10));
}

export async function openTestMenu(ctx) {
  const { total } = await mistakeIds(ctx.sql, ctx.account.id);
  const keyboard = new InlineKeyboard()
    .text(ctx.tr('dailyButton'), 'qd').row()
    .text(ctx.tr('subject_math'), 'qs:math').text(ctx.tr('subject_ona-tili'), 'qs:ona-tili').row()
    .text(ctx.tr('subject_adabiyot'), 'qs:adabiyot').text(ctx.tr('subject_tarix'), 'qs:tarix').row()
    .text(ctx.tr('subject_fizika'), 'qs:fizika').row()
    .text(ctx.tr('drillButton'), 'qw').text(ctx.tr('cardsButton'), 'cd').row();
  if (total) keyboard.text(ctx.tr('mistakesButton', { count: total }), 'qm');
  return ctx.reply(ctx.tr('testMenu'), { reply_markup: keyboard });
}

function effectiveStreak(account) {
  if (!account.last_study_date) return 0;
  const last = String(account.last_study_date instanceof Date ? account.last_study_date.toISOString() : account.last_study_date).slice(0, 10);
  const today = tashkentDay();
  const yesterday = tashkentDay(Date.now() - 24 * 60 * 60 * 1000);
  return last === today || last === yesterday ? Number(account.streak || 0) : 0;
}

export function daysUntil(date, now = Date.now()) {
  if (!date) return null;
  const target = String(date instanceof Date ? date.toISOString() : date).slice(0, 10);
  return Math.round((Date.parse(`${target}T00:00:00Z`) - Date.parse(`${tashkentDay(now)}T00:00:00Z`)) / 86_400_000);
}

export async function showStats(ctx) {
  const account = ctx.account;
  const [rank] = await ctx.sql`
    SELECT count(*)::int + 1 AS place FROM app_users
    WHERE status = 'active' AND role = 'student' AND xp > ${Number(account.xp || 0)}
  `;
  const subjects = await ctx.sql`
    SELECT subject, count(*)::int AS total, (count(*) FILTER (WHERE is_correct))::int AS correct
    FROM telegram_quiz_answers WHERE user_id = ${account.id}
    GROUP BY subject
  `;
  const lines = [
    `<b>${ctx.tr('statsTitle')}</b>`,
    ctx.tr('statsXp', { xp: Number(account.xp || 0) }),
    ctx.tr('statsStreak', { streak: effectiveStreak(account) }),
  ];
  if (account.role === 'student') lines.push(ctx.tr('statsRank', { place: rank?.place || 1 }));
  const examDays = daysUntil(account.exam_date);
  lines.push(examDays === null ? ctx.tr('statsNoExam') : examDays >= 0 ? ctx.tr('statsExam', { days: examDays }) : ctx.tr('statsExamPassed'));
  // Oxirgi testlar: sayt va bot testlari bitta jadvalda (app_xp_events).
  const recent = await ctx.sql`
    SELECT lesson_title, xp, created_at FROM app_xp_events
    WHERE user_id = ${account.id} AND event_type = 'test'
    ORDER BY created_at DESC LIMIT 5
  `;
  if (recent.length) {
    lines.push('', ctx.tr('statsRecent'));
    for (const row of recent) lines.push(`• ${escapeHtml(row.lesson_title || 'Test')} — +${Number(row.xp)} XP`);
  }
  lines.push('', `<b>${ctx.tr('statsBot')}</b>`);
  if (!subjects.length) lines.push(ctx.tr('statsBotEmpty'));
  for (const subject of SUBJECTS) {
    const row = subjects.find((item) => item.subject === subject);
    if (row) lines.push(`${subjectName(ctx, subject)}: ${Math.round((row.correct / row.total) * 100)}% (${row.correct}/${row.total})`);
  }
  return ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
}

export function registerQuiz(bot) {
  bot.callbackQuery(/^qs:([\w-]+)$/, requireActive(async (ctx) => {
    const subject = ctx.match[1];
    if (!SUBJECTS.includes(subject)) return ctx.answerCallbackQuery();
    await ctx.answerCallbackQuery();
    const keyboard = new InlineKeyboard().text(ctx.tr('count', { n: 5 }), `qc:${subject}:5`).text(ctx.tr('count', { n: 10 }), `qc:${subject}:10`);
    return ctx.reply(ctx.tr('chooseCount', { subject: subjectName(ctx, subject) }), { reply_markup: keyboard });
  }));

  bot.callbackQuery(/^qc:([\w-]+):(5|10)$/, requireActive(async (ctx) => {
    const subject = ctx.match[1];
    if (!SUBJECTS.includes(subject)) return ctx.answerCallbackQuery();
    await ctx.answerCallbackQuery();
    return startQuiz(ctx, 'quiz', pickQuestions(subject, Number(ctx.match[2])), { subject });
  }));

  bot.callbackQuery('qd', requireActive(async (ctx) => {
    await ctx.answerCallbackQuery();
    const questions = dailyQuestions(tashkentDay());
    if (await dailyDoneCount(ctx.sql, ctx.account.id) >= questions.length) {
      return ctx.reply(ctx.tr('dailyAlready', { streak: effectiveStreak(ctx.account) }));
    }
    return startQuiz(ctx, 'daily', questions);
  }));

  bot.callbackQuery('qm', requireActive(async (ctx) => {
    await ctx.answerCallbackQuery();
    const { ids } = await mistakeIds(ctx.sql, ctx.account.id);
    if (!ids.length) return ctx.reply(ctx.tr('noMistakes'));
    return startQuiz(ctx, 'mistakes', ids.map(questionById));
  }));

  bot.callbackQuery('qw', requireActive(async (ctx) => {
    await ctx.answerCallbackQuery();
    return startDrill(ctx);
  }));

  bot.callbackQuery(/^qa:[\da-f]{8}:\d{1,2}:\d$/, answer);
}

export const testMenu = requireActive(openTestMenu);
export const statsMenu = requireAccount(showStats);
