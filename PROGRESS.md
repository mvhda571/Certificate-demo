# PROGRESS — to'liq audit va tuzatish (branch `fix/full-audit`)

Qoidalar: har bosqichdan keyin `npm test` + `npm run build` + commit. `main`ga push va production DB o'zgarishi — faqat egasining ruxsati bilan. Payme/Click'ga tegilmaydi.
Sessiya uzilsa: shu fayldagi birinchi belgilanmagan banddan davom eting.

## 1. Testlar
- [x] 1.1 Test API'lari (`/api/content/exam`, `/api/content/konspekt` quiz/exams, `/api/tests/mock`) javob va izohni yubormaydi; server test sessiyasi (`/api/tests/start`, `/api/tests/submit`)
- [x] 1.2 Tekshirish, ball, XP faqat serverda (klient `percent` yuborib XP olmaydi); izoh faqat yakunlangach
- [x] 1.3 Natija: to'g'ri variant yashil, tanlangan xato qizil, "nega" izohi
- [x] 1.4 Taymer: fan bo'yicha rasmiy vaqt, server vaqti (deadline serverda), tugasa avtomatik yakunlash
- [x] 1.5 Mock milliy sertifikat formatida 6 fan (23 variant); fizika, tarix, ona tili tuzilmasi ikkilamchi manbadan
- [x] 1.6 Barcha savollar auditi: noto'g'ri javob, takror, buzuq matn, izohsiz; matematika mustaqil qayta yechish; shubhalilar `needs_review` (o'quvchiga ko'rinmaydi)
- [x] 1.7 Daraja prognozi "Taxminiy" (Rasch eslatmasi)

## 2. Yangi savollar
- [~] 2.1 Rasmiy manbalarni ochish (uzbmb.uz, gov.uz/oz/uzbmb; talimxabarlari.uz/84338, /84398 faqat fayl topish uchun)
- [x] 2.2 Savol sxemasi: fan, sinf, mavzu, tur, javob, izoh, source_url, status; yangi savol `needs_review`
- [x] 2.3 Admin tasdiqlash oqimi (tasdiqlangach o'quvchiga chiqadi)
- [~] 2.4 Rasmiy namuna formatida original savollar (matematika, tarix), javoblar ikki marta mustaqil tekshirilgan

## 3. Bosh sahifa
- [x] 3.1 Matn: kimga, nima beradi, qanday ishlaydi, fanlar, imtihon formati, narx, FAQ (faqat ishlaydigan funksiyalar)
- [x] 3.2 Prerender (matn HTML'da), SEO/OG teglar, mobil
- [x] 3.3 Logo 1.2MB -> <50KB

## 4. Boshqa xatolar
- [x] 4.1 AI Tutor: imtihon faktlari tekshirilgan bazadan, bilmasa "bilmayman"
- [x] 4.2 AI Tutor kunlik limiti DB'da; "Limit vaqtinchalik xotirada" xabari olib tashlandi
- [x] 4.3 XP faqat to'g'ri javobga; XP/dars/test/streak bitta manbadan
- [x] 4.4 Reytingda ism-familiya o'rniga standart taxallus
- [x] 4.5 Buzilgan konspektlarni topish va tuzatish (5-sinf tarix 1-darsdan)
- [x] 4.6 "Tez orada" fanlar yashirin, "Barcha fanlar" va'dasi realga mos; A+..C va B1..C1 ajratilgan
- [x] 4.7 Darslik PDF'lari login'siz ochilmaydi; ro'yxat egasiga
- [!] 4.8 Oferta, maxfiylik, pul qaytarish — "Qoralama, yurist tekshiruvi kerak"
- [x] 4.9 Analitika va xatolik monitoringi
- [x] 4.10 Yakuniy qayta tekshiruv: test, build, brauzer; API'da javob yo'qligini real so'rov bilan isbotlash

## To'siqlar va eslatmalar
Belgilar: [x] — kod + avtomatik test (`npm test`) + build o'tdi; brauzerda real sinov 4.10 da qilinadi. [~] — qisman, sababi pastda.

- **1.5 / 2.1 / 2.4 yangilandi (2026-12-24):** matematika bo'yicha rasmiy spetsifikatsiya va namunaviy test PDF'i o'qildi, 6 ta to'liq variant tuzildi (`docs/milliy-sertifikat-reja.md`). Boshqa fanlar hali qolgan. Quyidagi yozuv — eski holat.
- **2026-12-24, davomi:** fizika, kimyo, biologiya, tarix, ona tili va adabiyot variantlari qo'shildi (`scripts/cert/`, `server/content/cert/`). `authoredQuestions.json` olib tashlandi, uning o'rnini shu variantlar egalladi.
- **1.5 / 2.1 — rasmiy spetsifikatsiya ochilmadi.** uzbmb.uz: ECONNRESET (www/http variantlari ham); gov.uz/oz/uzbmb — sahifalar faqat JS bilan chiziladi, fayl ro'yxati yo'q; talimxabarlari.uz/84338, /84398 faqat t.me/talimxabarlari_fayllar ga yo'naltiradi (rasmiy emas, ochilmadi); Chrome kengaytmasi ulanmagan. Shuning uchun: matematika 45 savol/150 daqiqa, tarix 45/90 — egasi bergan raqamlar bilan; yopiq/moslashtirish/ochiq **nisbati to'qilmadi** (kodda moslashtirish ≤ yarmi, faqat admin tasdiqlagan savollar). Boshqa fanlar mock formati qo'shilmadi. Egasi rasmiy PDF'ni yuborsa, `server/content/questionBank.mjs` → `MOCK_FORMATS` yangilanadi.
- **1.6 natija** (`npm run audit:questions`, 2026-12-23): 7547 savol tekshirildi, 78 tasi `needs_review` (o'quvchiga ko'rinmaydi):
  - matematika mock 479 tasi qo'lda mustaqil yechildi (`test/fixtures/mock-checks.json`): **4 ta kalit xato** (MATH-8001710-43, MATH-8010025-49 — shartda «x butun» yo'q; MATH-8033215-51 — to'g'ri javob 0; MATH-9044419-MAJ-11 — to'g'ri javob 6789); 43 tasi rasm/diagrammasiz tekshirib bo'lmadi; 2 tasi taxminiy-ildizli (matn buzilgan bo'lishi mumkin); 1 tasida ikkita bir xil variant.
  - tarix konspektlarida 28 ta izoh faqat mnemonika (sabab tushuntirilmagan).
  - Konspekt savollari (matematika ham) faqat tuzilma bo'yicha tekshirildi (javob indeksi, takror, buzuq matn, izoh) — mazmunan qayta yechilmagan.
  - Matematika mock bazasi `scripts/scrape-test-uz-math.mjs` orqali uchinchi tomon saytidan olingan — kelib chiqishi va litsenziyasini egasi tekshirishi kerak.
- **2.2–2.4:** `server/content/authoredQuestions.json` — 18 ta original savol (matematika: 4 moslashtirish + 6 ochiq; tarix: 5 moslashtirish + 3 ochiq), har birida subject, grade, topic, type, answer, explanation, source_url, source_note, status=`needs_review`. Matematika javoblari qo'lda va `test/authored-questions.test.mjs` da kod bilan mustaqil qayta hisoblangan; tarix faktlari konspekt fayllaridan iqtibos bilan tekshirilgan (source_url — o'sha fayl). Admin → «Savollar» bo'limida tasdiqlash/rad etish (`/api/admin/questions`); tasdiqlangach mock'ga qo'shiladi. **2.4 qisman:** rasmiy namuna ochilmagani uchun format rasmiy deb da'vo qilinmaydi; savollar soni kichik — egasi rasmiy PDF bersa ko'paytiriladi.
- **3.1:** landing matni haqiqatga moslandi (uz/ru/en): «konspektlar 3 tilda» → faqat bir qismi tarjima qilingani aniq yozildi; «real formatdagi mock» → matematika 45/150, tarix 45/90 va «daraja taxminiy, rasmiy imtihonda Rasch»; «850+» → 1100+ (manifest bo'yicha 1111 mavzu); 5–11-sinf; FAQ'ga imtihon formati va daraja haqida 2 savol. Narxlar o'zgarmadi (30 000 so'm, 10 kun bepul — kodda shunday).
- **3.2:** `npm run build` endi landing'ni `renderToString` bilan `dist/index.html` ichiga yozadi (`src/prerender.jsx`, `scripts/prerender.mjs`); sessiyasi bor foydalanuvchiga u ko'rsatilmaydi (`theme-init.js` → `.has-session`). OG/Twitter/JSON-LD teglar avvaldan bor edi. Mobil ko'rinish — brauzer sinovi 4.10 da.
- **3.3:** logo 1 236 649 B → 26 963 B (`public/brand/certificate-logo.png`, 216×144; ko'rsatilish o'lchami ≤48px).
- **4.1:** AI Tutor system prompt'iga «VERIFIED EXAM FACTS» bloki (`server/content/examFormats.mjs` — mock bilan bitta manba) va qoida: imtihon faktlari (narx, sana, chegara ball, tur bo'yicha taqsimot) faqat shu blokdan yoki ochilgan veb-sahifadan; yo'q bo'lsa birinchi gapda «Bilmayman» + uzbmb.uz. Internet ishlamaganda «o'z bilimingdan javob ber» ko'rsatmasi olib tashlandi. Haqiqiy Groq javobi sinalmadi (kalit kerak) — faqat prompt testi.
- **4.2:** kunlik limit Postgres'da (`app_ai_usage`, migratsiya `db/migrations/019-ai-usage.sql`); atomik band qilish; «Limit vaqtinchalik xotirada» xabari va admin'dagi «xotirada» yozuvi olib tashlandi; `@upstash/redis` bog'liqligi o'chirildi. DB ishlamasa limit «yopiq» ishlaydi (503).
- **4.3:** XP faqat to'g'ri javobga: sayt testlari (server sessiyasi) va Telegram kunlik testi bitta `XP_PER_CORRECT = 10` (`server/platform/leaderboard.mjs`; bot avval 20 berardi); dars yakunlash 0 XP (progress va streak uchun yoziladi); brauzer test XP'sini da'vo qila olmaydi. Manba: XP/streak — `app_users`, darslar — `app_xp_events`, testlar — `app_test_attempts` (profil, natijalar, reyting, admin shu ma'lumotdan). «O'qib XP to'plang» kabi matnlar tuzatildi. Telegram bot ham `needs_review` savollarni bermaydi (admin tasdiqlagani botda qayta ko'rinmaydi — bot DB qarorlarini o'qimaydi).
- **4.4:** saytdagi jonli reyting va Telegram «🏆 Reyting» endi `O‘quvchi-XXXXX` taxallusini ko'rsatadi (id md5'idan, doimiy), Google rasmi ham ko'rsatilmaydi. O'quvchi o'zini «Bu siz» belgisi bilan taniydi. Admin panel va adminga keladigan xabarlarda ism qoladi (yopiq).
- **4.5:** 5-sinf tarix (49 dars, `historyPdfNotes.json`): «Kalit iboralar» jadvali har darsda bitta yopishgan satr edi (build skripti qator ko'chishlarini o'chirgan) — matn o'zgartirilmay 3–7 ta alohida faktga bo'lindi; 1, 21, 48-darslardagi uzilgan mnemonika harflari tuzatildi («M oddiy manba» → «Moddiy manba»); noto'g'ri «Sana yoki davr / Shaxs yoki joy» yorliqlari olib tashlandi. Avtomatik yasalgan Progress Test va «Yakuniy Mock Exam» o'chirildi: barcha variantlar to'g'ri fakt edi, mock'da javob doim A, javoblar bundle'da. Bosqich testlari (`milestoneTests.js`): savol «Qaysi ma'lumot «X» mavzusiga tegishli?» bo'ldi, chalg'ituvchilar faqat boshqa mavzudan. Qolgan 48 konspekt kursi skan qilindi (mojibake, bo'sh mavzu, yo'q rasm, toq `$`, takror/oraliqdan tashqari javob) — muammo topilmadi. Eslatma: 5-sinf konspektining asl `.txt` manbasi repoda yo'q, shuning uchun `build-history-notes.mjs` qayta ishga tushirilmadi.
- **4.6:** «Tez orada» kartalari olib tashlandi (Fanlar sahifasi faqat faol fanlarni chiqaradi; Ona tili va adabiyot sinf/bo'lim tanlashda konspekti yo'q sinf va bo'limlar ko'rinmaydi), ishlatilmay qolgan `soon` matnlari o'chirildi. «Barcha fanlar...» (sinov obunasi matni) → «Platformadagi 5 fan (ona tili va adabiyot, matematika, tarix, fizika, biologiya)...» (uz/ru/en). Daraja shkalalari: profilda A+…C va B1…C1 alohida guruh (optgroup); onboardingda CEFR guruhi faqat «Ingliz tili» tanlanganda chiqadi, aks holda B1–C1 tanlab bo'lmaydi.
- **4.7:** `netlify/edge-functions/textbooks.mjs` (`/textbooks/*`): sessiya cookie'si `app_sessions` bo'yicha tekshiriladi (API bilan bir xil sha256 xesh), yo'q/eskirgan bo'lsa 401, DB ishlamasa 503 (yopiq holatda qoladi), to'g'ri bo'lsa fayl `context.next()` bilan beriladi va `Cache-Control: private`. Testlar: `test/textbook-gate.test.mjs` (4/4). **Tekshirilmagan:** Netlify CLI o'rnatilmagan, edge bundle faqat deploy'da sinaladi — deploy'dan keyin `curl -I https://certificate-academy.uz/textbooks/tarix-5.pdf` 401 qaytarishi kerak. Eslatma: bir marta ochilgan PDF service worker keshida (`media-cache`) qoladi. Himoyalangan darsliklar (28 ta):
  - `adabiyot-10-1.pdf` — 2.3 MB
  - `adabiyot-10-2.pdf` — 1.6 MB
  - `adabiyot-11-1.pdf` — 4.5 MB
  - `adabiyot-11-2.pdf` — 3.3 MB
  - `adabiyot-6-1.pdf` — 1.8 MB
  - `adabiyot-6-2.pdf` — 1.5 MB
  - `adabiyot-7.pdf` — 1.7 MB
  - `adabiyot-9.pdf` — 4.0 MB
  - `algebra-7-uzb.pdf` — 3.2 MB
  - `geometriya-7-uzb.pdf` — 9.7 MB
  - `geometriya-8-uzb.pdf` — 2.8 MB
  - `geometriya-9-uzb.pdf` — 7.5 MB
  - `matematika-2qism-11-uzb.pdf` — 3.9 MB
  - `matematika-6-uzb.pdf` — 3.2 MB
  - `matematika-6.pdf` — 3.2 MB
  - `ona-tili-10.pdf` — 5.3 MB
  - `ona-tili-11-2.pdf` — 2.3 MB
  - `ona-tili-6.pdf` — 1.3 MB
  - `ona-tili-7.pdf` — 0.9 MB
  - `ona-tili-8.pdf` — 1.8 MB
  - `ona-tili-9.pdf` — 1.5 MB
  - `tarix-10.pdf` — 1.8 MB
  - `tarix-11.pdf` — 2.4 MB
  - `tarix-5.pdf` — 6.9 MB
  - `tarix-6.pdf` — 7.9 MB
  - `tarix-7.pdf` — 1.2 MB
  - `tarix-8.pdf` — 45.4 MB
  - `tarix-9.pdf` — 6.2 MB
- **4.8 — TO'SIQ:** Oferta, maxfiylik siyosati va pulni qaytarish sahifalari loyihada umuman yo'q: `src/App.jsx` route'larida, landing footer'ida, locale matnlarida, `public/` HTML'larida va git tarixida (`git log --all`) topilmadi; jonli sayt bosh sahifasida ham havola yo'q. «Qoralama» deb belgilaydigan sahifa yo'q. Huquqiy matnni (yuridik shaxs, STIR, narx, qaytarish muddati) o'zim yozsam to'qima bo'ladi — yozilmadi. Kerak: yurist tayyorlagan matn → keyin `/oferta`, `/maxfiylik`, `/qaytarish` sahifalari «Qoralama, yurist tekshiruvi kerak» belgisi bilan qo'shiladi. Eslatma: Payme/Click odatda ommaviy oferta havolasini talab qiladi.
- **4.9:** Birinchi tomon analitika va xato monitoringi (tashqi xizmat/hisob kerak emas). Brauzer: `src/utils/monitoring.js` — sahifa ko'rishlari (route o'zgarganda), `window.onerror`, `unhandledrejection`, React 19 `onUncaughtError/onCaughtError`; navbat bilan `/api/events`ga (`keepalive`), bir yuklanishda ko'pi bilan 10 xil xato, dev rejimda yuborilmaydi; build versiyasi `COMMIT_REF`dan. Server: `server/platform/events.mjs` — faqat o'z origin, IP bo'yicha 30/daq limit, zod tekshiruvi, `app_client_events` jadvali (IP, user id, query/hash saqlanmaydi; uuid/uzun raqamlar `:id`), 90 kunlik saqlash. Admin → «Monitoring» tabi: 7 kunlik top sahifalar va guruhlangan xatolar (stack bilan). Migratsiya `020-client-events.sql` (prod'ga qo'llanmagan). Testlar: `test/client-events.test.mjs` (3/3). Server xatolari hozircha Netlify function log'larida. Ixtiyoriy: Sentry kerak bo'lsa — hisob va DSN siz tomondan.
- **4.10 (2026-12-24):** `npm test` 159/159, `npx eslint .` toza, `npm run build` muvaffaqiyatli (prerender 61 KB). Real sinov: lokal server (`vite --mode demo`) Neon `br-little-hat` (demo) branch'iga ulangan — prod (`br-odd-cell`, production) tegilmadi. Real so'rov: `POST /api/tests/start` (matematika 8001710) → 37 savol, savol maydonlari `index,id,type,text,topic,image,imageAlt,options`; `answer/correct/explanation/solution` yo'q; `durationSeconds: 9000` (150 daq), `deadline`/`serverNow` serverdan. `POST /api/tests/submit` → har savolda `selected, answer, explanation`, XP = 11 to'g'ri × 10 = 110. Brauzer (Chrome DevTools, 390×844 mobil): landing gorizontal skrollsiz, h1/OG/description bor; onboarding faqat «Tarix» bilan — CEFR guruhi chiqmadi, sinov matni «Platformadagi 5 fan...»; 5-sinf tarix 1-dars 5 ta alohida fakt va tuzatilgan mnemonika bilan; tarix mock: taymer 1:29:59, yakunlagach to'g'ri javoblar yashil (45), tanlangan xatolar qizil (5), har birida «Nega:» izohi, «Taxminiy … Rasch» yozuvi. Konsolda faqat kirishdan oldingi `/api/auth/me` 401. **Sinovda topilgan va tuzatilgan xato:** yangi bazada `submit` 500 berardi (`app_test_attempts` hali yaratilmagan), va sessiya «topshirilgan» bo'lib qolib natija yo'qolardi — endi jadval oldin yaratiladi, xato bo'lsa da'vo bo'shatiladi, natijasiz qolgan da'vo 60 soniyadan keyin qayta olinadi (`test/content-access.test.mjs` regressiya testi). Sinovda «yo'qolgan» o'sha sessiya tuzatishdan keyin muvaffaqiyatli qayta topshirildi. **Tekshirilmagan:** edge function (`/textbooks/*`) va `/api/events` faqat deploy'da (Vite dev ularni ishga tushirmaydi; events dev'da yuborilmaydi); admin «Monitoring» tabi brauzerda ochilmadi (admin hisob yo'q), server qismi testda.
