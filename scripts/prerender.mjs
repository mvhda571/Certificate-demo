// Landing matnini dist/index.html ichiga yozadi: qidiruv tizimlari va JS yuklanmagan holat uchun matn HTML'da bo'ladi.
// React (createRoot) yuklangach #root ichini o'zi chizadi. Sessiyasi bor foydalanuvchiga landing emas, yuklanish ekrani ko'rinadi (theme-init.js, src/prerender.jsx).
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const ssrEntry = resolve('dist-ssr/prerender.js');
const { render } = await import(pathToFileURL(ssrEntry).href);
const html = render();
if (!html.includes('<h1')) throw new Error('prerender: landing HTML bo‘sh chiqdi');

const indexPath = resolve('dist/index.html');
const index = readFileSync(indexPath, 'utf8');
const marker = '<div id="root"></div>';
if (!index.includes(marker)) throw new Error('prerender: dist/index.html da #root topilmadi');
const home = index.replace(marker, `<div id="root">${html}</div>`);
writeFileSync(indexPath, home);
// Ilova ichidagi yopiq sahifalar (/subjects, /profile, ...) shu nusxa bilan ochiladi: qidiruvga tushmasin (netlify.toml).
const canonical = /<link rel="canonical"[^>]*>/;
if (!canonical.test(home)) throw new Error('prerender: canonical topilmadi');
writeFileSync(resolve('dist/app.html'), home.replace(canonical, '<meta name="robots" content="noindex">'));
rmSync(resolve('dist-ssr'), { recursive: true, force: true });
console.log(`prerender: ${Math.round(html.length / 1024)} KB landing HTML dist/index.html ga yozildi`);
