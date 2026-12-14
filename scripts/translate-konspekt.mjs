// Konspekt kurslarini tarjima qilish uchun yordamchi skript.
// Tarjimaning o'zi (matn) tarjimon tomonidan bundle faylda yoziladi; skript tuzilmani yaratadi va tekshiradi.
//
//   node scripts/translate-konspekt.mjs status
//       — har bir kurs uchun ru/en tarjimasi holati (mavzu, test, karta soni).
//   node scripts/translate-konspekt.mjs export <kurs> <chiqish-fayli>
//       — o'zbekcha kursni bitta bundle faylga yozadi (tarjimon shu faylni tarjima qiladi).
//   node scripts/translate-konspekt.mjs apply <kurs> <til> <bundle-fayli>
//       — tarjima qilingan bundle'ni src/data/konspekt/<kurs>/<til>/ ga yozadi
//         (*.md, quiz.json, exams.json, flashcards.json, index.js) va tekshiradi.
//   node scripts/translate-konspekt.mjs check [<kurs> [<til>]]
//       — mavjud tarjimalarni o'zbekcha manba bilan solishtiradi.
//
// Qoidalar (apply buni majburan ta'minlaydi): fayl nomlari, frontmatter'dagi tartib/sinf/sinf_tartib/slug,
// test javob indekslari (a) va mavzu raqamlari (t, topic id) o'zbekcha manbadagidek qoladi — progress kalitlari
// buzilmaydi. Tekshiruv ogohlantiradi: bo'limlar soni, sanalar/raqamlar va KaTeX formulalari ($...$) farq qilsa.
//
// Bundle formati (UTF-8 matn):
//   @@@ file 01-mavzu.md        — keyin to'liq markdown (frontmatter bilan)
//   @@@ quiz                    — keyin JSON: { "topics": { "1": [{ "q", "o", "a", "e" }] } }
//   @@@ exams                   — keyin JSON: { "midterm": [...], "final": [...] }
//   @@@ flashcards              — keyin JSON: { "1": [["savol", "javob"]] }
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../src/data/konspekt/', import.meta.url));
const LANGS = ['ru', 'en'];
const LANG_NAMES = { ru: 'русский перевод', en: 'English translation' };
const FIXED_FRONTMATTER = ['tartib', 'sinf', 'sinf_tartib', 'slug'];

const readJson = (path, fallback) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback);
const courseDirs = () => readdirSync(ROOT, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
const mdFiles = (dir) => (existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.md')).sort() : []);

export function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, lines: [], body: raw };
  const lines = match[1].split(/\r?\n/);
  const meta = Object.fromEntries(lines.map((line) => {
    const [key, ...rest] = line.split(':');
    return [key.trim(), rest.join(':').trim().replace(/^"(.*)"$/, '$1')];
  }));
  return { meta, lines, body: raw.slice(match[0].length) };
}

// O'zbekcha kurs: md fayllar, quiz, exams va (bir nechta fayldagi) flashcards.
export function loadSource(course) {
  const dir = join(ROOT, course);
  if (!existsSync(dir)) throw new Error(`Kurs topilmadi: ${course}`);
  const files = Object.fromEntries(mdFiles(dir).map((name) => [name, readFileSync(join(dir, name), 'utf8')]));
  const flashcards = Object.assign({}, ...readdirSync(dir).filter((name) => /^flashcards.*\.json$/.test(name)).sort().map((name) => readJson(join(dir, name), {})));
  return { files, quiz: readJson(join(dir, 'quiz.json'), { topics: {} }), exams: readJson(join(dir, 'exams.json'), { midterm: [], final: [] }), flashcards };
}

export function loadTranslation(course, lang) {
  const dir = join(ROOT, course, lang);
  if (!existsSync(dir)) return null;
  const files = Object.fromEntries(mdFiles(dir).map((name) => [name, readFileSync(join(dir, name), 'utf8')]));
  return { files, quiz: readJson(join(dir, 'quiz.json'), { topics: {} }), exams: readJson(join(dir, 'exams.json'), { midterm: [], final: [] }), flashcards: readJson(join(dir, 'flashcards.json'), {}) };
}

// Ixcham JSON: har savol yoki karta alohida qatorda (tarjimon uchun qulay, git diff ham o'qiladi).
const listLines = (items) => `[\n${items.map((item) => `  ${JSON.stringify(item)}`).join(',\n')}\n ]`;
const groupLines = (groups) => `{\n${Object.entries(groups).map(([key, items]) => ` ${JSON.stringify(key)}: ${listLines(items)}`).join(',\n')}\n}`;

export function toBundle({ files, quiz, exams, flashcards }) {
  const parts = Object.entries(files).map(([name, text]) => `@@@ file ${name}\n${text.replace(/\r\n/g, '\n').trimEnd()}\n`);
  parts.push(
    `@@@ quiz\n{"topics": ${groupLines(quiz.topics || {})}}\n`,
    `@@@ exams\n${groupLines({ midterm: exams.midterm || [], final: exams.final || [] })}\n`,
    `@@@ flashcards\n${groupLines(flashcards)}\n`,
  );
  return parts.join('\n');
}

export function parseBundle(text) {
  const result = { files: {}, quiz: null, exams: null, flashcards: null };
  const chunks = text.replace(/\r\n/g, '\n').split(/^@@@ /m).filter((chunk) => chunk.trim());
  for (const chunk of chunks) {
    const newline = chunk.indexOf('\n');
    const header = chunk.slice(0, newline).trim();
    const body = chunk.slice(newline + 1).trim();
    if (header.startsWith('file ')) result.files[header.slice(5).trim()] = `${body}\n`;
    else if (['quiz', 'exams', 'flashcards'].includes(header)) {
      try {
        result[header] = JSON.parse(body);
      } catch (error) {
        throw new Error(`Bundle: "${header}" bo'limidagi JSON noto'g'ri — ${error.message}`);
      }
    } else throw new Error(`Bundle: noma'lum bo'lim "${header}"`);
  }
  return result;
}

// Tarjimadagi o'zgarmas maydonlarni manbadan tiklaydi (id, tartib, javob indekslari).
export function normalizeTranslation(source, translated) {
  const files = {};
  for (const [name, text] of Object.entries(translated.files)) {
    const original = source.files[name];
    if (!original) {
      files[name] = text;
      continue;
    }
    const fixed = parseFrontmatter(original).meta;
    const { lines, body } = parseFrontmatter(text);
    const seen = new Set();
    const metaLines = lines.map((line) => {
      const key = line.split(':')[0].trim();
      seen.add(key);
      return FIXED_FRONTMATTER.includes(key) && key in fixed ? `${key}: ${fixed[key]}` : line;
    });
    for (const key of FIXED_FRONTMATTER) if (key in fixed && !seen.has(key)) metaLines.push(`${key}: ${fixed[key]}`);
    files[name] = `---\n${metaLines.join('\n')}\n---\n\n${body.replace(/^\n+/, '')}`;
  }
  const fixQuestion = (question, original) => (original ? { ...question, a: original.a, ...(original.t !== undefined ? { t: original.t } : {}) } : question);
  const quiz = { topics: Object.fromEntries(Object.entries(translated.quiz?.topics || {}).map(([id, questions]) => [id, questions.map((question, index) => fixQuestion(question, source.quiz.topics?.[id]?.[index]))])) };
  const exams = Object.fromEntries(['midterm', 'final'].map((kind) => [kind, (translated.exams?.[kind] || []).map((question, index) => fixQuestion(question, source.exams?.[kind]?.[index]))]));
  return { files, quiz, exams, flashcards: translated.flashcards || {} };
}

const sections = (text) => (text.match(/^## .+$/gm) || []).length;
const formulas = (text) => (text.match(/\$\$[\s\S]+?\$\$|\$[^$\n]+\$/g) || []).sort();
const numbers = (text) => (text.match(/\d{2,}/g) || []).sort();
const sameList = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);

// Tarjimani manba bilan solishtiradi. errors — tuzilma buzilgan; warnings — ko'zdan kechirish kerak.
export function validateTranslation(source, translated) {
  const errors = [];
  const warnings = [];
  for (const name of Object.keys(translated.files)) {
    if (!source.files[name]) errors.push(`${name}: o'zbekcha manbada bunday fayl yo'q`);
  }
  for (const [name, text] of Object.entries(translated.files)) {
    const original = source.files[name];
    if (!original) continue;
    const { meta } = parseFrontmatter(text);
    const fixed = parseFrontmatter(original).meta;
    for (const key of FIXED_FRONTMATTER) if (key in fixed && meta[key] !== fixed[key]) errors.push(`${name}: frontmatter ${key} o'zgargan`);
    if (!meta.title) errors.push(`${name}: title yo'q`);
    const sourceSections = sections(original);
    const translatedSections = sections(text);
    if (translatedSections < sourceSections - 1 || translatedSections > sourceSections) warnings.push(`${name}: bo'limlar soni ${sourceSections} → ${translatedSections}`);
    if (!sameList(formulas(original), formulas(text))) warnings.push(`${name}: KaTeX formulalari farq qiladi`);
    const lost = numbers(original).filter((value) => !text.includes(value));
    if (lost.length) warnings.push(`${name}: tarjimada yo'q raqamlar: ${[...new Set(lost)].slice(0, 6).join(', ')}`);
  }
  const checkQuestions = (label, sourceList = [], translatedList = []) => {
    if (!translatedList.length) return;
    if (translatedList.length !== sourceList.length) errors.push(`${label}: savollar soni ${sourceList.length} → ${translatedList.length}`);
    translatedList.forEach((question, index) => {
      const original = sourceList[index];
      if (!question || typeof question.q !== 'string' || !Array.isArray(question.o)) return errors.push(`${label}[${index}]: q/o maydoni yo'q`);
      if (original && question.o.length !== original.o.length) errors.push(`${label}[${index}]: variantlar soni ${original.o.length} → ${question.o.length}`);
      if (original && (question.a !== original.a || question.t !== original.t)) errors.push(`${label}[${index}]: javob indeksi yoki mavzu raqami o'zgargan`);
      if (new Set(question.o).size !== question.o.length) warnings.push(`${label}[${index}]: bir xil variantlar bor`);
    });
  };
  for (const [id, questions] of Object.entries(translated.quiz?.topics || {})) checkQuestions(`quiz.${id}`, source.quiz.topics?.[id], questions);
  for (const id of Object.keys(translated.quiz?.topics || {})) if (!source.quiz.topics?.[id]) errors.push(`quiz: manbada ${id}-mavzu testi yo'q`);
  for (const kind of ['midterm', 'final']) checkQuestions(`exams.${kind}`, source.exams?.[kind], translated.exams?.[kind]);
  for (const [id, cards] of Object.entries(translated.flashcards || {})) {
    const original = source.flashcards[id];
    if (!original) errors.push(`flashcards: manbada ${id}-mavzu kartalari yo'q`);
    else if (cards.length !== original.length) warnings.push(`flashcards.${id}: kartalar soni ${original.length} → ${cards.length}`);
    if (cards.some((card) => !Array.isArray(card) || card.length !== 2 || card.some((side) => typeof side !== 'string' || !side.trim()))) errors.push(`flashcards.${id}: karta [savol, javob] ko'rinishida emas`);
  }
  return { errors, warnings };
}

function coverage(source, translated) {
  const topics = Object.keys(source.files).length;
  if (!translated) return { topics: 0, of: topics, quiz: 0, cards: 0, exams: 0 };
  return {
    topics: Object.keys(translated.files).filter((name) => source.files[name]).length,
    of: topics,
    quiz: Object.keys(translated.quiz.topics || {}).length,
    cards: Object.keys(translated.flashcards || {}).length,
    exams: (translated.exams.midterm?.length ? 1 : 0) + (translated.exams.final?.length ? 1 : 0),
  };
}

function writeTranslation(course, lang, data) {
  const dir = join(ROOT, course, lang);
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(data.files)) writeFileSync(join(dir, name), text);
  writeFileSync(join(dir, 'quiz.json'), `{"topics": ${groupLines(data.quiz.topics)}}\n`);
  writeFileSync(join(dir, 'exams.json'), `${groupLines(data.exams)}\n`);
  writeFileSync(join(dir, 'flashcards.json'), `${groupLines(data.flashcards)}\n`);
  writeFileSync(join(dir, 'index.js'), `// ${course}: ${LANG_NAMES[lang]} — konspektlar, testlar va flesh-kartalar (scripts/translate-konspekt.mjs).
import quiz from './quiz.json'
import exams from './exams.json'
import flashcards from './flashcards.json'

const files = import.meta.glob('./*.md', { query: '?raw', import: 'default', eager: true })

export default { files, quiz, exams, flashcards }
`);
}

function report(label, { errors, warnings }) {
  for (const error of errors) console.log(`  ✖ ${label}: ${error}`);
  for (const warning of warnings) console.log(`  ⚠ ${label}: ${warning}`);
  return errors.length;
}

function main([command, course, ...rest]) {
  if (command === 'status') {
    console.log('kurs'.padEnd(16), LANGS.map((lang) => `${lang}: mavzu  test  karta  imtihon`).join('   '));
    for (const name of courseDirs()) {
      const source = loadSource(name);
      const cells = LANGS.map((lang) => {
        const c = coverage(source, loadTranslation(name, lang));
        return `${lang}: ${`${c.topics}/${c.of}`.padEnd(6)} ${String(c.quiz).padEnd(5)} ${String(c.cards).padEnd(6)} ${c.exams}/2    `;
      });
      console.log(name.padEnd(16), cells.join('   '));
    }
    return 0;
  }
  if (command === 'export') {
    const [output] = rest;
    if (!course || !output) throw new Error('Ishlatish: export <kurs> <chiqish-fayli>');
    writeFileSync(output, toBundle(loadSource(course)));
    console.log(`${course}: ${Object.keys(loadSource(course).files).length} ta mavzu → ${output}`);
    return 0;
  }
  if (command === 'apply') {
    const [lang, bundlePath] = rest;
    if (!course || !LANGS.includes(lang) || !bundlePath) throw new Error('Ishlatish: apply <kurs> <ru|en> <bundle-fayli>');
    const source = loadSource(course);
    const data = normalizeTranslation(source, parseBundle(readFileSync(bundlePath, 'utf8')));
    const errors = report(`${course}/${lang}`, validateTranslation(source, data));
    if (errors) {
      console.log(`${course}/${lang}: ${errors} ta xato — fayllar yozilmadi.`);
      return 1;
    }
    writeTranslation(course, lang, data);
    const c = coverage(source, loadTranslation(course, lang));
    console.log(`${course}/${lang}: yozildi — mavzu ${c.topics}/${c.of}, test ${c.quiz}, karta ${c.cards}, imtihon ${c.exams}/2`);
    return 0;
  }
  if (command === 'check') {
    const [onlyLang] = rest;
    let errors = 0;
    for (const name of course ? [course] : courseDirs()) {
      const source = loadSource(name);
      for (const lang of onlyLang ? [onlyLang] : LANGS) {
        const translated = loadTranslation(name, lang);
        if (translated) errors += report(`${name}/${lang}`, validateTranslation(source, translated));
      }
    }
    console.log(errors ? `${errors} ta xato.` : 'Tarjimalar tuzilmasi to‘g‘ri.');
    return errors ? 1 : 0;
  }
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((line) => line.startsWith('//')).slice(0, 14).join('\n'));
  return command ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
