import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Lokal dev'da cwd = loyiha ildizi; serverless funksiyada fayllar boshqa joyda bo'lishi mumkin.
const notesRootCandidates = [
  path.resolve(process.cwd(), 'src', 'data', 'konspekt'),
  fileURLToPath(new URL('../../src/data/konspekt', import.meta.url)),
  path.resolve(process.env.LAMBDA_TASK_ROOT || '/var/task', 'src', 'data', 'konspekt'),
];
export const notesRoot = notesRootCandidates.find((candidate) => existsSync(candidate)) || notesRootCandidates[0];
// Aloqasiz savollarga (salomlashish, IELTS narxi va h.k.) konspekt biriktirilmasligi uchun.
const MIN_SCORE = 0.2;
// So'rovda bitta ma'noli so'z bo'lsa, tasodifiy moslik ehtimoli yuqori — chegara qattiqroq.
const MIN_SCORE_SINGLE_TERM = 0.35;
const MIN_MATCHED_TERMS = 2;
const STOP_WORDS = new Set([
  // o'zbekcha
  'va', 'bilan', 'uchun', 'haqida', 'nima', 'nimalar', 'qanday', 'qaysi', 'kim', 'bu', 'shu', 'ham', 'esa',
  'emas', 'edi', 'bor', "yo'q", 'menga', 'iltimos', 'salom', 'assalomu', 'alaykum', 'rahmat', 'qalaysan',
  'qalaysiz', 'yaxshi', 'nega', 'qachon', 'qayerda', 'nechta', 'qancha', 'tushuntir', 'tushuntiring',
  'tushuntirib', 'ber', 'bering', 'ayt', 'ayting', 'aytib', 'misol', 'savol', 'javob', 'mavzu', 'mavzusi',
  'yoz', 'yozing', 'yozib', 'qisqacha', 'batafsil', 'manba', 'manbasi', 'manbalar', 'test', 'testlar',
  // English
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'is', 'are', 'what', 'how', 'why', 'tips',
  'please', 'explain', 'hello', 'hi', 'me', 'about',
  // русский
  'и', 'в', 'на', 'с', 'что', 'как', 'это', 'по', 'для', 'не', 'привет', 'объясни', 'про',
]);
let knowledgePromise;

export function normalizeApostrophes(value) {
  return value.replace(/[‘’ʻ]/g, "'");
}

function metadataValue(frontmatter, key) {
  const match = frontmatter.match(new RegExp(`^${key}:\\s*(.*?)\\s*$`, 'mi'));
  return match ? match[1].replace(/^["']|["']$/g, '').trim() : '';
}

function parseDocument(file, raw) {
  const normalized = normalizeApostrophes(raw.replace(/^\uFEFF/, ''));
  const frontmatterMatch = normalized.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/);
  const frontmatter = frontmatterMatch?.[1] || '';
  const body = frontmatterMatch ? normalized.slice(frontmatterMatch[0].length) : normalized;
  const metadata = {
    title: metadataValue(frontmatter, 'title') || path.basename(file, '.md'),
    fan: metadataValue(frontmatter, 'fan'),
    sinf: metadataValue(frontmatter, 'sinf'),
  };
  const document = body.trim();
  const sections = body.split(/(?=^##\s+)/m);

  return sections.map((section, index) => {
    const heading = section.match(/^##\s+(.+)$/m)?.[1]?.trim() || metadata.title;
    const content = section.trim();
    if (!content) return null;
    return {
      ...metadata,
      heading,
      content: content.slice(0, 7000),
      // Modelga bo'lak emas, butun konspekt beriladi (qidiruv baribir bo'laklar bo'yicha).
      document,
      file: file.split(path.sep).join('/'),
      id: `${file}:${index}`,
    };
  }).filter(Boolean);
}

async function collectMarkdown(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const files = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory()
      ? collectMarkdown(entryPath)
      : entry.isFile() && entry.name.toLowerCase().endsWith('.md')
        ? [entryPath]
        : [];
  }));
  return files.flat();
}

async function loadKnowledge() {
  // Pro darsliklar kiritilmaydi: AI Tutor sinovdagi o'quvchiga ham ochiq, yopiq mavzu matni javobga chiqib ketardi.
  const files = (await collectMarkdown(notesRoot)).filter((file) => !path.relative(notesRoot, file).startsWith('pro-'));
  // Tarjimalar bilan 1600+ fayl bor: hammasini birdan ochish Netlify'da EMFILE (too many open files) beradi.
  const documents = [];
  for (let index = 0; index < files.length; index += 50) {
    documents.push(...await Promise.all(files.slice(index, index + 50).map(async (file) => ({
      file: path.relative(notesRoot, file),
      text: await readFile(file, 'utf8'),
    }))));
  }
  const chunks = documents.flatMap(({ file, text }) => parseDocument(file, text));
  console.info(`[knowledge] ${documents.length} ta konspekt yuklandi (${notesRoot})`);
  if (!documents.length) console.warn(`[knowledge] konspekt topilmadi. Sinalgan yo'llar: ${notesRootCandidates.join(', ')}`);
  return chunks;
}

function tokenize(value) {
  return normalizeApostrophes(value.toLocaleLowerCase())
    .match(/[\p{L}\p{N}']+/gu) || [];
}

// O'zbekcha konspektlardagi so'zlar soni: AI "imlo xatosi" degan so'z darsliklarda to'g'ri shakl sifatida uchrasa, da'vo rad etiladi.
let lexiconPromise;
export function loadLexicon() {
  lexiconPromise ||= (async () => {
    knowledgePromise ||= loadKnowledge().catch((error) => { knowledgePromise = null; throw error; });
    const counts = new Map();
    const seen = new Set();
    for (const { file, document } of await knowledgePromise) {
      if (seen.has(file) || /\/(ru|en)\//.test(file)) continue;
      seen.add(file);
      // "❌ noto'g'ri → ✅ to'g'ri" qatorlarida ataylab noto'g'ri shakllar bor.
      for (const line of document.split('\n')) if (!line.includes('❌')) for (const word of tokenize(line)) counts.set(word, (counts.get(word) || 0) + 1);
    }
    return counts;
  })().catch((error) => { lexiconPromise = null; throw error; });
  return lexiconPromise;
}

// Eng mos konspekt fayllarini (takrorlanmasdan) to'liq matni bilan qaytaradi.
export async function findRelevantNotes(question, limit = 3) {
  // Yuklash yiqilsa, xato keshda qolmasin — keyingi savolda qayta urinadi.
  knowledgePromise ||= loadKnowledge().catch((error) => { knowledgePromise = null; throw error; });
  const chunks = await knowledgePromise;
  const queryTerms = [...new Set(tokenize(question))]
    .filter((term) => term.length > 1 && !STOP_WORDS.has(term));
  if (!chunks.length || !queryTerms.length) return [];
  const requiredMatches = Math.min(MIN_MATCHED_TERMS, queryTerms.length);
  const minScore = queryTerms.length === 1 ? MIN_SCORE_SINGLE_TERM : MIN_SCORE;

  const documents = chunks.map((chunk) => {
    const counts = new Map();
    for (const term of tokenize(`${chunk.heading} ${chunk.content}`)) {
      counts.set(term, (counts.get(term) || 0) + 1);
    }
    return counts;
  });
  const documentFrequency = new Map();
  for (const counts of documents) {
    for (const term of counts.keys()) {
      documentFrequency.set(term, (documentFrequency.get(term) || 0) + 1);
    }
  }

  const queryWeights = new Map(queryTerms.map((term) => [
    term,
    Math.log(1 + chunks.length / (1 + (documentFrequency.get(term) || 0))),
  ]));
  const queryNorm = Math.sqrt([...queryWeights.values()].reduce((sum, weight) => sum + weight ** 2, 0));
  const scored = documents.map((counts, index) => {
    let score = 0;
    let documentNorm = 0;
    let matchedTerms = 0;
    for (const [term, count] of counts) {
      const idf = Math.log(1 + chunks.length / (1 + (documentFrequency.get(term) || 0)));
      const documentWeight = (1 + Math.log(count)) * idf;
      documentNorm += documentWeight ** 2;
      const queryWeight = queryWeights.get(term);
      if (queryWeight) {
        score += queryWeight * documentWeight;
        matchedTerms += 1;
      }
    }
    return {
      chunk: chunks[index],
      matchedTerms,
      score: queryNorm && documentNorm ? score / (queryNorm * Math.sqrt(documentNorm)) : 0,
    };
  });

  return scored
    .filter(({ score, matchedTerms }) => score >= minScore && matchedTerms >= requiredMatches)
    .sort((a, b) => b.score - a.score)
    .filter(({ chunk }, index, list) => list.findIndex((item) => item.chunk.file === chunk.file) === index)
    .slice(0, limit)
    .map(({ chunk }) => ({
      title: chunk.title,
      fan: chunk.fan,
      sinf: chunk.sinf,
      heading: chunk.heading,
      file: chunk.file,
      content: chunk.document,
    }));
}
