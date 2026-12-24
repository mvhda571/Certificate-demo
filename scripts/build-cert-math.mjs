// Milliy sertifikat (matematika) variantlarini quradi: node scripts/build-cert-math.mjs [variantlar soni]
// Natija server/content/certMathVariants.json ga muzlatiladi: savol id'lari admin qarorlari va xabarlar uchun barqaror.
// Mavjud variantlar o'zgarmasligi uchun qoliplarni o'zgartirgach faqat ongli ravishda qayta ishga tushiring.
import { writeFileSync } from 'node:fs';
import { buildVariants } from './cert/blueprint.mjs';

const variants = buildVariants(Number(process.argv[2]) || 6);
writeFileSync(new URL('../server/content/certMathVariants.json', import.meta.url), `${JSON.stringify({ source: 'https://uzbmb.uz/upload/file/pdf/mtt/Matematika.pdf', note: 'Original savollar; tuzilma, bo‘lim va ballar rasmiy spetsifikatsiyadan.', variants }, null, 1)}\n`);
console.log(`${variants.length} variant, ${variants.reduce((n, v) => n + v.questions.length, 0)} savol`);
