// src/locales/uz.json kalitlarini ru.json va en.json bilan solishtiradi:
//  - yo'q kalitlar (missing),
//  - ortiqcha kalitlar (extra),
//  - o'zbekcha bilan aynan bir xil qolgan qiymatlar (ehtimol tarjima qilinmagan),
//  - {{placeholder}} lari mos kelmaydigan qiymatlar.
// Ishlatish: node scripts/check-locales.mjs [--strict] [--jsx]
//   --strict: muammo bo'lsa exit code 1;  --jsx: komponentlarda i18n'siz yozilgan o'zbekcha matnlarni ham ko'rsatadi.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const localesDir = fileURLToPath(new URL('../src/locales/', import.meta.url));
const load = (lang) => JSON.parse(readFileSync(`${localesDir}${lang}.json`, 'utf8'));

// Ataylab bir xil qoldirilgan kalitlar (masalan, IELTS Speaking doim ingliz tilida boshlanadi).
const SAME_KEYS = new Set(['tutor.speaking.kickoff', 'tutor.model', 'tutor.internetChip']);
const PLURAL = /_(zero|one|two|few|many|other)$/;
// Tarjima qilinmasa ham to'g'ri bo'lgan qiymatlar: brend nomlari, qisqartmalar, raqam/belgi.
const SAME_OK = /^(AI Tutor|Certificate( AI| Academy)?|IELTS.*|SAT|CEFR|DTM|PDF|Google|Telegram|Email|E-mail|OK|A\+?|B\+?|C\+?|B1|B2|C1|UZ|RU|EN|[\d\s.,:/%+–—-]*|\{\{[^}]+\}\}.*)$/i;

function flatten(value, prefix = '', out = {}) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out);
  } else {
    out[prefix] = value;
  }
  return out;
}

const placeholders = (text) => [...String(text).matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((match) => match[1]).sort().join(',');
const stringsOf = (value) => (Array.isArray(value) ? value.map(String) : [String(value)]);

export function compareLocales(base, other) {
  const source = flatten(base);
  const target = flatten(other);
  const report = { missing: [], extra: [], untranslated: [], placeholders: [] };
  const hasKey = (keys, key) => key in keys || Object.keys(keys).some((candidate) => candidate.replace(PLURAL, '') === key.replace(PLURAL, ''));
  for (const [key, value] of Object.entries(source)) {
    if (!hasKey(target, key)) {
      report.missing.push(key);
      continue;
    }
    if (!(key in target)) continue;
    const sourceStrings = stringsOf(value);
    const targetStrings = stringsOf(target[key]);
    if (!SAME_KEYS.has(key) && sourceStrings.some((text, index) => text === targetStrings[index] && /\p{L}{3,}/u.test(text) && !SAME_OK.test(text.trim()))) {
      report.untranslated.push(key);
    }
    if (sourceStrings.some((text, index) => placeholders(text) !== placeholders(targetStrings[index] ?? ''))) {
      report.placeholders.push(key);
    }
  }
  for (const key of Object.keys(target)) if (!hasKey(source, key)) report.extra.push(key);
  return report;
}

// JSX matni yoki satrlarda qolgan o'zbekcha so'zlar (t() orqali o'tmagan). Izohlar hisobga olinmaydi.
const UZBEK_TEXT = /[‘ʻ](?=[a-z])|\b(va|uchun|bilan|qaytish|yakunla\w*|savol\w*|javob\w*|sinf|darslik\w*|natija\w*|saqlash|tayyorgarlik|bosqich\w*|qoldi|kerak|hozircha|ochish|yopish|orqaga|davom)\b/i;
const I18N_KEY = /^[a-z][\w-]*(\.[\w-]+)+$/;

export function findHardcodedUzbek(rootDir) {
  const results = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'data' && entry.name !== 'locales') walk(path);
        continue;
      }
      if (!entry.name.endsWith('.jsx')) continue;
      readFileSync(path, 'utf8').split(/\r?\n/).forEach((line, index) => {
        const code = line.replace(/\{\/\*.*?\*\/\}/g, '').replace(/^\s*\/\/.*$/, '');
        const texts = [
          ...[...code.matchAll(/>([^<>{}]+)</g)].map((match) => match[1]),
          ...[...code.matchAll(/(['"`])((?:(?!\1).){3,}?)\1/g)].map((match) => match[2]),
        ].filter((text) => UZBEK_TEXT.test(text) && !I18N_KEY.test(text.trim()));
        if (texts.length) results.push({ file: path, line: index + 1, text: texts[0].trim().slice(0, 80) });
      });
    }
  };
  walk(rootDir);
  return results;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const base = load('uz');
  let problems = 0;
  for (const lang of ['ru', 'en']) {
    const report = compareLocales(base, load(lang));
    problems += report.missing.length + report.untranslated.length + report.placeholders.length;
    console.log(`\n[${lang}] yo'q: ${report.missing.length}, o'zbekcha qolgan: ${report.untranslated.length}, placeholder farqi: ${report.placeholders.length}, ortiqcha: ${report.extra.length}`);
    for (const [label, keys] of [['yo‘q', report.missing], ['o‘zbekcha', report.untranslated], ['placeholder', report.placeholders], ['ortiqcha', report.extra]]) {
      for (const key of keys) console.log(`  ${label}: ${key}`);
    }
  }
  if (process.argv.includes('--jsx')) {
    const hardcoded = findHardcodedUzbek(fileURLToPath(new URL('../src/', import.meta.url)));
    const byFile = Object.groupBy(hardcoded, (item) => item.file);
    console.log(`\n[jsx] i18n'siz o'zbekcha matnli qatorlar: ${hardcoded.length} (${Object.keys(byFile).length} fayl)`);
    for (const [file, items] of Object.entries(byFile)) {
      const name = file.slice(file.lastIndexOf('src'));
      console.log(`  ${name}: ${items.length} — ${items.slice(0, 3).map((item) => `${item.line}: «${item.text}»`).join('; ')}`);
    }
  }
  if (problems && process.argv.includes('--strict')) process.exitCode = 1;
}
