import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { InlineKeyboard } from 'grammy';
import manifest from '../../src/data/konspekt/manifest.json' with { type: 'json' };
import { notesRoot } from '../tutor/knowledge.mjs';
import { courseSubject, topicTitle } from './questions.mjs';
import { advanceSession, getSession, setSession } from './store.mjs';
import { requireActive } from './ui.mjs';
import { escapeHtml } from './util.mjs';

// 🃏 Kartalar: saytdagi flashcards (konspekt papkalaridagi flashcards*.json, faqat o'zbekcha).
// Karta old tomoni → "Javobni ko'rish" → orqa tomoni → Bildim / Bilmadim. "Bilmadim" kartasi oxirida bir marta qaytadi.

export const CARD_SUBJECTS = ['math', 'ona-tili', 'adabiyot', 'tarix', 'fizika', 'biologiya', 'kimyo'];
const DECK_SIZE = 10;

let decks = null;

// { course: [{ id: 'topic:index', topic, front, back }] }. Fayllar birinchi so'rovda o'qiladi va xotirada qoladi.
export function loadDecks() {
  if (decks) return decks;
  decks = {};
  for (const course of Object.keys(manifest.courses)) {
    if (course.startsWith('pro-')) continue; // Pro kartalar faqat saytda, mavzu huquqi tekshirilib beriladi
    const folder = path.join(notesRoot, course);
    let names = [];
    try {
      names = readdirSync(folder).filter((name) => /^flashcards.*\.json$/.test(name)).sort();
    } catch {
      continue;
    }
    const cards = [];
    for (const name of names) {
      const data = JSON.parse(readFileSync(path.join(folder, name), 'utf8'));
      for (const [topic, list] of Object.entries(data)) {
        (list || []).forEach((card, index) => {
          if (Array.isArray(card) && String(card[0] || '').trim() && String(card[1] || '').trim()) {
            cards.push({ id: `${topic}:${index}`, topic: `${course}:${topic}`, front: String(card[0]), back: String(card[1]) });
          }
        });
      }
    }
    if (cards.length) decks[course] = cards;
  }
  return decks;
}

const grade = (course) => Number(course.match(/(\d+)$/)?.[1] || 0);

export function coursesFor(subject) {
  return Object.keys(loadDecks()).filter((course) => courseSubject(course) === subject)
    .sort((a, b) => grade(a) - grade(b) || a.localeCompare(b));
}

const cardById = (course, id) => loadDecks()[course]?.find((card) => card.id === id) || null;

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function courseLabel(ctx, course) {
  const icon = course.startsWith('ozbekiston') ? '🇺🇿 ' : course.startsWith('jahon') || course.startsWith('tarix') ? '🌍 '
    : course.startsWith('algebra') ? '🔢 ' : course.startsWith('geometriya') ? '📐 ' : '';
  return `${icon}${ctx.tr('cardsGrade', { grade: grade(course) })}`;
}

function cardText(ctx, data, card, showBack) {
  const head = `🃏 <b>${ctx.tr('cardOf', { n: data.index + 1, total: data.ids.length })}</b> · ${escapeHtml(topicTitle(card.topic))}`;
  const back = showBack ? `\n\n💡 ${escapeHtml(card.back)}` : '';
  return `${head}\n\n<b>${escapeHtml(card.front)}</b>${back}`;
}

async function sendCard(ctx, data) {
  if (data.index >= data.ids.length) return finishCards(ctx, data);
  const card = cardById(data.course, data.ids[data.index]);
  if (!card) return finishCards(ctx, data);
  const keyboard = new InlineKeyboard().text(ctx.tr('cardShow'), `cf:${data.nonce}:${data.index}`);
  return ctx.reply(cardText(ctx, data, card, false), { parse_mode: 'HTML', reply_markup: keyboard });
}

async function finishCards(ctx, data) {
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  const total = data.ids.length - data.again.length;
  const lines = [ctx.tr('cardsResult', { known: data.known, total })];
  if (data.again.length) lines.push(ctx.tr('cardsRepeat', { count: data.again.length }));
  const keyboard = new InlineKeyboard().text(ctx.tr('cardsMore'), `cc:${data.course}`);
  return ctx.reply(lines.join('\n'), { parse_mode: 'HTML', reply_markup: keyboard });
}

// Tugma joriy kartaga tegishli bo'lsagina sessiya qaytariladi (eski xabardagi tugma ishlamaydi).
async function currentCard(ctx, nonce, index) {
  const session = await getSession(ctx.sql, ctx.chat.id);
  if (session.state !== 'cards' || session.data.nonce !== nonce || session.data.index !== index) return null;
  const card = cardById(session.data.course, session.data.ids[index]);
  return card ? { data: session.data, card } : null;
}

async function flip(ctx) {
  const [, nonce, indexText] = ctx.callbackQuery.data.split(':');
  const current = await currentCard(ctx, nonce, Number(indexText));
  if (!current) return ctx.answerCallbackQuery({ text: ctx.tr('alreadyAnswered') });
  await ctx.answerCallbackQuery();
  const keyboard = new InlineKeyboard()
    .text(ctx.tr('cardKnown'), `ck:${nonce}:${current.data.index}:1`)
    .text(ctx.tr('cardUnknown'), `ck:${nonce}:${current.data.index}:0`);
  return ctx.editMessageText(cardText(ctx, current.data, current.card, true), { parse_mode: 'HTML', reply_markup: keyboard }).catch(() => {});
}

async function mark(ctx) {
  const [, nonce, indexText, knownText] = ctx.callbackQuery.data.split(':');
  const index = Number(indexText);
  const current = await currentCard(ctx, nonce, index);
  if (!current) return ctx.answerCallbackQuery({ text: ctx.tr('alreadyAnswered') });
  const { data, card } = current;
  const known = knownText === '1';
  // Bilmagan karta oxiriga bir marta qo'shiladi; qaytgan kartada ham bilmasa, boshqa qaytmaydi.
  const repeat = !known && !data.again.includes(card.id);
  const next = {
    ...data,
    index: index + 1,
    known: data.known + (known && !data.again.includes(card.id) ? 1 : 0),
    ids: repeat ? [...data.ids, card.id] : data.ids,
    again: repeat ? [...data.again, card.id] : data.again,
  };
  if (!(await advanceSession(ctx.sql, ctx.chat.id, { state: 'cards', nonce, index }, next))) {
    return ctx.answerCallbackQuery({ text: ctx.tr('alreadyAnswered') });
  }
  await ctx.answerCallbackQuery();
  await ctx.editMessageReplyMarkup().catch(() => {});
  return sendCard(ctx, next);
}

export async function openCards(ctx) {
  const keyboard = new InlineKeyboard();
  CARD_SUBJECTS.forEach((subject, i) => {
    keyboard.text(ctx.tr(`subject_${subject}`), `cs:${subject}`);
    if (i % 2) keyboard.row();
  });
  return ctx.reply(ctx.tr('cardsMenu'), { reply_markup: keyboard });
}

export function registerCards(bot) {
  bot.callbackQuery('cd', requireActive(async (ctx) => {
    await ctx.answerCallbackQuery();
    return openCards(ctx);
  }));

  bot.callbackQuery(/^cs:([\w-]+)$/, requireActive(async (ctx) => {
    await ctx.answerCallbackQuery();
    const courses = CARD_SUBJECTS.includes(ctx.match[1]) ? coursesFor(ctx.match[1]) : [];
    if (!courses.length) return ctx.reply(ctx.tr('cardsEmpty'));
    const keyboard = new InlineKeyboard();
    courses.forEach((course, i) => {
      keyboard.text(courseLabel(ctx, course), `cc:${course}`);
      if (i % 3 === 2) keyboard.row();
    });
    return ctx.reply(ctx.tr('cardsChooseGrade', { subject: ctx.tr(`subject_${ctx.match[1]}`) }), { reply_markup: keyboard });
  }));

  bot.callbackQuery(/^cc:([\w-]+)$/, requireActive(async (ctx) => {
    await ctx.answerCallbackQuery();
    const course = ctx.match[1];
    const deck = loadDecks()[course];
    if (!deck) return ctx.reply(ctx.tr('cardsEmpty'));
    const data = {
      nonce: randomBytes(4).toString('hex'), course, ids: shuffle(deck).slice(0, DECK_SIZE).map((card) => card.id), index: 0, known: 0, again: [],
    };
    await setSession(ctx.sql, ctx.chat.id, 'cards', data);
    if (ctx.lang !== 'uz') await ctx.reply(ctx.tr('questionsUzOnly'));
    return sendCard(ctx, data);
  }));

  bot.callbackQuery(/^cf:[\da-f]{8}:\d{1,2}$/, requireActive(flip));
  bot.callbackQuery(/^ck:[\da-f]{8}:\d{1,2}:[01]$/, requireActive(mark));
}
