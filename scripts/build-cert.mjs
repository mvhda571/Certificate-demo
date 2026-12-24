// Milliy sertifikat variantlarini quradi: node scripts/build-cert.mjs [fan]   (fan yozilmasa — hammasi)
// Natija server/content/cert/<fan>.json ga muzlatiladi: savol id'lari admin qarorlari va xabarlar uchun barqaror.
// Mavjud variantlar o'zgarmasligi uchun qoliplarni o'zgartirgach faqat ongli ravishda qayta ishga tushiring.
import { writeFileSync } from 'node:fs';
import { buildVariants, SUBJECTS } from './cert/blueprint.mjs';

for (const subject of process.argv[2] ? [process.argv[2]] : Object.keys(SUBJECTS)) {
  const variants = buildVariants(subject);
  writeFileSync(new URL(`../server/content/cert/${subject}.json`, import.meta.url), `${JSON.stringify({ note: 'Original savollar; tuzilma va manbalar: docs/milliy-sertifikat-reja.md', variants }, null, 1)}\n`);
  console.log(`${subject}: ${variants.length} variant, ${variants.reduce((n, v) => n + v.questions.length, 0)} savol`);
}
