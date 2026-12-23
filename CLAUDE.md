Yangi sessiya boshlanganda birinchi javobingda shu bo'limga qarab qayerda qolganimizni 3-4 qatorda eslat va keyingi qadamni taklif qil. Har bir vazifa oxirida bu bo'limni yangila.

## Joriy holat (2026-12-23)

**2026-12-23 (kimyo 3D laboratoriya, main'da, saytga chiqqan):** Fanlar → Kimyo (`/subjects/kimyo`, `ChemistrySubjectPage.jsx`: Laboratoriya kartasi + "Darslar tez orada") → Laboratoriya (`/subjects/kimyo/laboratoriya` — sinflar bo'yicha mavzu kartalari, `ChemistryLabListPage.jsx`, three yuklanmaydi; mavzu tanlansa `/subjects/kimyo/laboratoriya/:expId` yoki `/erkin` — `ChemistryLabPage.jsx`, `key={expId}` bilan qayta yaratiladi, tugagach «Keyingi mavzu»; `/lab` ro'yxatga yo'naltiradi; `curriculum.js` `lab: true`). Laboratoriya sahifasida: «To'liq ekran» (sahna+tugmalar+moddalar paneli `.lab-root` bilan birga, Fullscreen API), «Moddalar» paneli (ochish/«Yashirish»; erkin rejimda idish va javon, tajribada faqat shu tajriba moddalari — tanlansa shisha tanlanadi, `LabScene.selectId`). Ranglar saytning emerald/slate ranglarida. Katalog backendda: `server/content/kimyoLab.json` — 3 idish, 7 asbob, 26 reaktiv, 20 reaksiya qoidasi, 12 tajriba (vazifa qadamlari, maqsad, xato shartlari shart tilida). Yangi tajriba/reaktiv qo'shish faqat shu JSON'ni tahrirlash. Umumiy mexanizm `src/lab/engine.js` (brauzer ham, server ham): `pour`, `react` (tez ion reaksiyalari oxirigacha, sekinlari `k` bilan vaqtga bog'liq, `heat`, katalizator `cat`), `phOf`, `colorOf`, `evalCond`, `replay`. Server natijani harakatlar ro'yxatidan qayta hisoblaydi (`server/platform/lab.mjs`, `netlify/functions/lab.mjs`): `GET /api/lab/catalog`, `GET/POST /api/lab/attempts` (kirish + obuna kerak), jadval `app_lab_attempts` (migratsiya 018, server o'zi IF NOT EXISTS bilan yaratadi), XP har yulduz darajasiga 40 (`lab:<tajriba>:s1..s3`, `type: 'test'`). 3D: `src/lab/LabScene.js` (three 0.170, sahifa lazy chunk ~550 KB), `src/pages/ChemistryLabPage.jsx`, `src/lab/lab.css`; i18n `lab` bloki (uz/ru/en). Boshqaruv: shishani sudrab idishga olib borish yoki teginib «Quyish»ni bosib turish, idishni aylantirib/«Aralashtirish» bilan aralashtirish, spirtovka (teginish yoki tugma) bilan qizdirish, erkin rejimda «Moddalar» panelidan idish tanlash va javondan 4 tagacha reaktiv. Testlar: `test/kimyo-lab.test.mjs` (har tajriba xatosiz yo'li 3 yulduz, ortiqcha qo'shish, kimyoviy xossalar), `test/kimyo-lab-api.test.mjs`. Sinalmagan: haqiqiy telefon brauzeri (faqat jsdom'da 12 tajriba avtomatik o'ynab tekshirilgan), production baza. Prototip sahifa: claude.ai artifact "Kimyo laboratoriyasi dizayni". Keyingi g'oya: boshqa fanlar (fizika, biologiya) laboratoriyalari shu `engine`/katalog uslubida.

**2026-12-22 (biologiya konspekt, `feat/biologiya-konspekt` branch, 2026-12-22 main'ga merge qilingan):** manba `~/Downloads/biologiya-konspekt-v2.zip` (6–11-sinf, 109 mavzu: 13/37/15/16/14/14, .md matni o'zgartirilmagan). Format fizika bilan bir xil: `quiz.json` (har mavzu 10), `flashcards-1.json` (8–10), `exams.json` (oraliq 30 — birinchi yarim mavzular, yakuniy 30, `t` bilan, teng qamrov). `index.js`: kalit = papka nomi (`biologiya-6`), `subject: 'biologiya'`. Sahifa: `PhysicsPage.jsx` endi umumiy (`KonspektGradesPage`/`KonspektGradePage`, fizika va biologiya sozlamalari), route `/subjects/biologiya[/grade/:gradeId]`, faqat kursi bor sinflar chiqadi. Fanlar ro'yxati (`curriculum.js`), xatolar daftari, progress diagrammasi, ru/en nomlar (`biology` locale bloki). Bot: `SUBJECTS`/`CARD_SUBJECTS` ga `biologiya`, kunlik test endi 6 savol. `MarkdownBlock` `> ` iqtibosni ko'rsatadi (biologiya konspektlarida bor). Test: `test/biology-konspekt.test.mjs` (son, `t`, bitta to'g'ri javob; masalalar `test/fixtures/bio-checks/<kurs>.json` ifodasi bilan qayta hisoblanadi; 9–11-sinfda ≥20 masala shart). Mualliflik manbasi scratchpad `author/biologiya-<sinf>.mjs` + `build.mjs <kurs> <repo> bio-checks`. Holat: **biologiya-6..11 hammasi tayyor** (109 mavzu; commitlar: 6 — `0126ab1`, 7 — `0e3edc8`, 8 — `fbe35e2`, 9 — `1eed5d5`, 10 — `5d6d4f7`, 11 — `9e86cfa`). Yangi kurs qo'shish: papkani `src/data/konspekt/` ga ko'chiring, `build.mjs` ni ishga tushiring, `index.js` + `server/telegram/questions.mjs` (import va `KONSPEKT`) ga yozing, so'ng `build-konspekt-manifest.mjs` va `build-reward-catalog.mjs`. Dublikat tekshiruvi katta-kichik harfni farqlamaydi (`AA`/`Aa` variantlari takror hisoblanadi). main'ga merge egasi aytganda. Matematika ham tayyor (pastga qarang).
**2026-12-22 (matematika konspekt, `feat/math-konspekt` branch, 2026-12-22 main'ga merge qilingan):** manba `~/Downloads/matematika-konspekt-final.zip` (11 kurs, 86 .md, matni o'zgartirilmagan). Format fizika bilan bir xil: `src/data/konspekt/<kurs>/` → `quiz.json` (har mavzu 10 savol), `flashcards-1.json` (8–10 karta), `exams.json` (midterm 30 + final 30, har savolda `t`, mavzular teng). `index.js`: `subject: 'matematika'`, `midterm` = mavzular sonining yarmi; kalitlar eski `mathCurriculum` darslari bilan aralashmaydi (`matematika-6-konspekt`; 7–11 uchun `track: 'algebra' | 'geometriya'`). UI: `/subjects/matematika/grades` → sinf → (7–11 da yo'nalish) → `HistoryProgram` (`MathGradesPage.jsx`, route `/subjects/matematika/grade/:gradeId/:track`); kursi hali yo'q sinfda eski darslar ochiladi. Bot: `questions.mjs` KONSPEKT ro'yxati (fan `math`), `cards.mjs` CARD_SUBJECTS. Har hisoblanadigan javob `test/fixtures/math-checks/<kurs>.json` dagi ifoda bilan `test/math-konspekt.test.mjs` da qayta hisoblanadi (bitta to'g'ri variant, `t`, sonlar, ≥70% hisoblanadigan, javob o'rni aralash). Mualliflik manbasi scratchpad'da (`author/<kurs>.mjs` + `build.mjs`), repoda faqat natija. Holat: **11 kursning hammasi tayyor** (matematika-6, algebra-7..11, geometriya-7..11; commitlar main'da: algebra-7 `02638ed`, algebra-8 `2601497`, geometriya-7 `b459dcf`, algebra-9 `c735c34`, geometriya-8 `fe7cd60`, algebra-10 `396c885`, algebra-11 `6bba7ca`, geometriya-9 `8ec538a`, geometriya-10 `1d42a2d`, geometriya-11 `5b632ab`). 7–11 savollari generator bilan yozilgan: scratchpad `author/mathgen.mjs` (`course(T)` — har mavzu `cards`, `fix`, `gen[k => {q, o:[to'g'ri, ...xato], e}]`; javob va chalg'ituvchilar kodda hisoblanadi, test qoidalari bilan o'zini tekshiradi), `author/regmath.cjs` (index.js + bot ro'yxati), `author/runmath.sh <kurs> <sinf> <track> uz ru en` (nusxa → build → manifest → test/lint/build). QOLDI (ixtiyoriy, egasi bilan kelishib): eski `mathCurriculum` fallback'ini olib tashlash. Bot DTM mock savollariga tegilmagan.

**2026-12-21 (link preview / brend):** Telegram va boshqa joylarda havola ko'rinishi: `public/og-image.png` (1200×630, logo + "Milliy sertifikatga ishonchli tayyorgarlik" + 10 kun bepul), `summary_large_image`, og:image o'lchamlari/alt, JSON-LD (EducationalOrganization). Eski chaqmoq (Vite) ikonkalari o'rniga haqiqiy logo: `public/icons/*`, `apple-touch-icon.png`, `certificate-favicon.png` (to'q fon, oq tabda ko'rinadi), `favicon-48.png`. Netlify: HSTS header. Telegram keshini yangilash: @WebpageBot ga `https://certificate-academy.uz` yuborish.

**2026-12-21 (profil/progress tuzatish):** olib tashlangan profil rasmi Google bilan qayta kirganda qaytib kelardi (`upsertGoogleAccount` endi `photo_url = ''` bo'lsa Google rasmini qo'ymaydi). Dars progressi faqat localStorage'da edi va akkauntlar o'rtasida aralashardi: yangi `GET /api/auth/progress` (`readLearningProgress`, `app_xp_events` dan) + `useLearningStore` `ownerId` bilan har akkauntga alohida, kirganda serverdan to'ldiriladi. Test: `test/learning-progress.test.mjs`. Keyin: test natijalari (`ncp-tests`), xatolar (`ncp-mistakes`), kartochkalar (`certificate-academy`) ham serverda — `app_user_state` jadvali (migratsiya 015; server o'zi IF NOT EXISTS bilan yaratadi), `GET/PUT /api/auth/state`, klientda `src/utils/cloudState.js` (`registerCloudStore`, `startCloudSync` main.jsx'da). Test: `test/user-state.test.mjs`.

**2026-12-21 (bot, commit qilinmagan):** 4 ta yangi funksiya. (1) 📈 Haftalik hisobot: yakshanba 19:00 cron'da (`jobs.mjs` → `sendWeeklyReports`, `telegram_notifications` kind `weekly`), faqat shu hafta o'qiganlarga. (2) 🎯 Zaif mavzular: Test menyusi → `qw`, oxirgi 30 kunda 70% dan past mavzulardan 10 savol (`questions.mjs` → `topic`, `weakTopics`, `drillQuestions`; bazaga `mode='mistakes'` bilan yoziladi, migratsiya kerak emas). (3) 📷 AI Tutor'ga rasm: tutor holatida rasm → background'ga faqat `file_id` → `runTutorJob` yuklab, `images` bilan yuboradi (≤1.15 MB). Fayl yuklash `util.mjs` → `downloadTelegramFile`/`pickImage` (chek ham shuni ishlatadi). (4) 🃏 Kartalar: `server/telegram/cards.mjs`, Test menyusi → `cd` → fan → sinf → 10 karta, Bildim/Bilmadim. Testlar: `test/telegram-features.test.mjs`. Haqiqiy Telegram'da sinalmagan.

**2026-12-19:** Fizika 6–11-sinf qo'shildi (41 bob): manba `content/fizika.md`, kurslar `src/data/konspekt/fizika-*`, sahifa `src/pages/PhysicsPage.jsx` (`/subjects/fizika`), platforma mock testi, xatolar, progress; test `test/physics-konspekt.test.mjs`. Botda ham bor (kunlik test: 5 fandan bittadan). QOLDI: fizikaning ru/en tarjimasi (hozircha shart emas).

**2026-12-19 (kontent serverda):** konspekt, karta, test va eski darslik darslari bundle'dan olib tashlandi: `/api/content/{konspekt,curriculum,exam}` (`server/content/lessons.mjs`, `examGenerator.mjs`; 401/402 tekshiruvi). Brauzerda faqat `src/data/konspekt/manifest.json` (mavzu nomlari, `npm run build` yangilaydi) va `useContent` hook. Offline: ochilgan darslar `lesson-cache` da. Yangi kurs: papka + `index.js` ga yozuv (`midterm` bilan) + `npm run build`. SEO teglar, robots/sitemap, zod 4. QOLDI: GitHub repo ochiq (public) — matnlar u yerda ko'rinadi; mavzu testini hali brauzer baholaydi; 5-sinf tarix bundle'da; Vercel'da `/api/content/*` yo'q. Bot faqat Netlify webhook'da ishlaydi; Railway'dan voz kechildi (servis o'chirilgan).

**2026-12-18 (e666072, 7ba99c7):** DTM uslubidagi mashq testlari serverda (`server/content/`, `/api/tests/mock`: obuna serverda tekshiriladi, javoblar faqat topshirgandan keyin, server baholaydi). `question_reports` + `subject_requests` (migratsiya 014 production'da). Profil → Obuna: tarif, muddat, to'lovlar tarixi. Admin → "Xatolar". AI Tutor ostida ogohlantirish + "Yomon javob". "Tez orada" kartalari va PRO yashirildi. Landing: fanlar, fan so'rash, aloqa (@certificate_academy_bot).

**Hosting:** Netlify `certificate-demoo` (https://certificate-academy.uz), `main` dan avtomatik deploy. **Baza:** Neon `certificate-demo` (`delicate-violet-56578556`); migratsiyalar 001–011 production'ga qo'llangan. `012-telegram.sql` faqat test branch'da (`br-little-hat-befcksx7`) — production'ga hali QO'LLANMAGAN.

### Telegram bot — `feat/telegram-bot` branch (GitHub'ga push qilingan; PR: https://github.com/mvhda571/Certificate-demo/pull/new/feat/telegram-bot ; main'ga qo'shilmagan)
Kod: `server/telegram/*`, funksiyalar `netlify/functions/telegram-*.mjs`, testlar `test/telegram*.test.mjs`.
- 1: `/api/telegram/webhook` (sir sarlavhasi → 401, `update_id` bir marta, faqat shaxsiy chat, chat limiti 30/daq, `suspended` bloklanadi); Profil → "Telegram bot" kartasi (`/api/telegram/link`, 10 daqiqalik bir martalik kod, Uzish).
- 2: Test (4 fan, 5/10 savol), kunlik test (hamma uchun bir xil, tugatsa sayt streak'i, XP yo'q), Xatolarim, Natijam, akkauntsizlarga 3 namuna savol.
- 3: 💎 Obuna (sayt bilan umumiy `submitPremiumRequest`/`reviewPremiumRequest`), adminga chek + Tasdiqlash/Rad etish, o'quvchiga natija (saytdan ko'rilsa ham).
- 4: Eslatma (08/14/19/21), cron `0 3,9,14,16 * * *` UTC → background (`TELEGRAM_INTERNAL_SECRET`), kuniga ≤2 avto-xabar, `/stats`, `/broadcast`, 21:00 kunlik hisobot.
- 5: 🤖 AI Tutor (`handleTutorRequest` + `internal.student`, limit sayt bilan umumiy, LaTeX → matn), `/feedback` va admin javobi botda (`createFeedback`/`replyToFeedback` sayt bilan umumiy), uz/ru/en.

**Egasi qilishi kerak (tartib bilan):**
1. BotFather: `/newbot` → nom va `..._bot` username → tokenni oling (chatga yozmang). `/setjoingroups` → Disable. Ixtiyoriy: `/setdescription`, `/setuserpic`.
2. Ikkita alohida tasodifiy sir: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Netlify → Project configuration → Environment variables, Scopes: **Functions**: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_USERNAME` (`@` siz), `TELEGRAM_INTERNAL_SECRET`.
4. Production bazaga `012-telegram.sql` (Claude'dan so'rang yoki `npm run db:migrate` prod URL bilan; faqat yangi jadvallar yaratadi).
5. PR'ni `main` ga qo'shing → deploy tugagach lokal `.env` ga `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `SITE_URL=https://certificate-academy.uz` yozib `npm run telegram:setup` ("Webhook: …/api/telegram/webhook" chiqishi kerak).
6. Admin akkaunt bilan saytda Profil → "Telegram botni ulash" (cheklar va fikrlar shu chatga keladi).

**Telegramda sinash:** (a) Profil → ulash → botda Start → "Akkaunt ulandi", saytda "Ulangan"; havolani 2-marta ochish → "ishlatilgan". (b) Boshqa Telegram'dan `/start` → 3 namuna savol → "Saytda bepul boshlash". (c) 📝 Test → fan → 5 ta; tugmani 2 marta bosish → bir marta sanaladi; Matematikada rasmli savol. (d) Kunlik test → streak (saytda ham); Xatolarim. (e) 💎 Obuna → karta → chek rasmi → admin chatida tugmalar → Tasdiqlash → o'quvchiga xabar; Rad etish → sabab → o'quvchiga sabab; saytdan tasdiqlansa ham xabar keladi. (f) ⏰ Eslatma vaqti (natija keyingi cron'da). (g) Admin: `/stats`, `/broadcast` → auditoriya → matn → Yuborish → "Yetdi/yetmadi". (h) 🤖 AI Tutor: formulali savol → javob + "Bugun qolgan savollar". (i) ⚙️ Sozlamalar → Русский/English. (j) `/feedback` → admin chatida "Javob yozish" → o'quvchiga javob.

**Sinalmagan (faqat avtomatik testlar + lokal import bilan tekshirilgan):** haqiqiy Telegram API/webhook (token yo'q), Netlify'da scheduled/background funksiyalar va bundle, bot orqali haqiqiy Groq javobi, Upstash'dagi umumiy limit, chek faylini Telegram'dan yuklab olish, 429 `retry_after`, katta broadcast vaqti (background 15 daqiqa chegarasi), Profil kartasi brauzerda (faqat build).

**Cheklovlar:** botdagi AI Tutor har savolni alohida ko'radi (oldingi suhbat eslanmaydi), internet qidiruvisiz, rasm qabul qilmaydi. Savollar faqat o'zbekcha.

### Tayyor (main'da)
- `76bfc8d`: kirishdan oldin landing sahifa (uz/ru/en); 10 kun bepul sinov (`trial_started_at`, `TRIAL_DAYS`) → Standart obuna 30 000 so'm/oy (kartaga o'tkazma + chek, admin tasdiqlaydi), PRO "tez orada"; sinov tugasa darslar va AI Tutor yopiladi (`server/platform/access.mjs`, `AccessGuard` App.jsx'da). Profil: avatar yuklash, bo'limlar. Admin panel bo'limlarga ajratilgan, xabarlarga javob, qo'lda obuna kunlari qo'shish. Onboarding: platformadan nima kerak + qayerdan bilgan.
- PR #2: xavfsizlik tuzatishlari, onboarding dizayni, kirish sahifasi past ekranlarga sig'adi.
- Konspekt tarjimalari (ru + en): ona-tili 11/10/9, adabiyot-11, ozbekiston-11/10/9, jahon-11/10/9/8/7.
- `ed56bff`: zaif mavzular mashqi (`/mistakes/drill`), imtihon sanasi + countdown, offline PWA, Click/Payme premium. To'lov webhook'lari qayta kelgan so'rovda premiumni ikki marta bermaydi.

### Egasi qilishi kerak
- Netlify env: `CLICK_SECRET_KEY`, `PAYME_KEY` (Functions), `VITE_CLICK_MERCHANT_ID`, `VITE_CLICK_SERVICE_ID`, `VITE_PAYME_MERCHANT_ID` (Builds) → keyin redeploy. Ungacha to'lov "sozlanmagan" deydi.
- Click/Payme kabinetida webhook manzillari: `/api/payments/click`, `/api/payments/payme`.

### Keyingi qadam
- UX tuzatishlar (2026-12-16): Google bilan kirganda ham onboarding majburiy (App.jsx `/me` → `AuthGate initialAccount`), onboarding oxirida tarif ma'lumoti, yangi kirish sahifasi, admin: o'quvchini o'chirish (`DELETE /api/admin/users/delete`) + voronka/so'nggi faollik/fanlar/manbalar, sidebar qisqartirildi, `WelcomeTour`, IELTS/SAT olib tashlandi.
- Email orqali kod (tasdiqlash / parolni tiklash) hali yo'q — email yuborish xizmati (masalan Resend) kaliti kerak.
- Qolgan tarjimalar: ozbekiston-8 (ru: barcha mavzular + quiz tayyor, scratchpad `tr/oz8.ru.part1-6`; en: part1-5 tayyor; qolgani en quiz, exams, flashcards), ozbekiston-7, tarix-6 (ru 11/44), ona-tili 8–5, adabiyot 10–5 (`scripts/translate-konspekt.mjs`).
- Payme: `GetStatement` metodi va to'langan tranzaksiya bekor qilinganda premiumni qaytarish hali yo'q.

## AI Tutor — holat (eski)

**Branch:** `feat/ai-tutor` (`feat/ona-tili-10-11` ustidan ochilgan, GitHub'ga push qilingan).
**Hosting:** Netlify (asosiy). Vercel fayllari (`api/*.js`, `vercel.json`) ham saqlangan.
**Oxirgi commit:** `feat(tutor): Netlify functions support` — aniq hash uchun `git log -1 feat/ai-tutor`.

### Tayyor
- `/tutor` sahifasi: Groq (`openai/gpt-oss-120b`), oqimli javob, KaTeX formulalar, javob ostida model nomi.
- Konspekt RAG: `src/data/konspekt/**/*.md` dan mos faylning to'liq matni (≤6000 belgi); aloqasiz savollarga konspekt berilmaydi.
- Internetdan izlash: gpt-oss `browser_search`; 【N】 belgilari manba havolasiga aylanadi, takrorlanganlari qisqaradi; qidiruv imkonsiz bo'lsa ogohlantirish.
- Suhbatlar tarixi (localStorage, 30 suhbat × 100 xabar), qidiruv, nomini o'zgartirish, o'chirish; mobil uchun drawer va bottom sheet.
- Rasmli savol (3 tagacha, brauzerda siqiladi) → `qwen/qwen3.8-27b`; rasmlar localStorage'ga yozilmaydi.
- Ovozli savol: MediaRecorder (60 s) → `/api/transcribe` → Whisper; "Tinglash" (speechSynthesis).
- IELTS Speaking mashqi: Part 1/2/3, taxminiy band'lar, tuzatishlar.
- Kunlik limit: 10 savol/kun (Toshkent 00:00), serverda tekshiriladi (Upstash Redis yoki xotira); `GET /api/tutor` qolgan limitni qaytaradi.
- Vaqt chegaralari: oqim darhol boshlanadi; internet qidiruvi 7 s ichida javobni boshlamasa, qidiruvsiz javobga o'tiladi (ogohlantirish bilan); butun javob 55 s'da yopiladi; oqim uzilsa frontendda "Qayta urinish".
- Server kodi: `server/tutor/*`; Netlify: `netlify/functions/*.mjs` + `netlify.toml`; Vercel: `api/*.js`; dev: `vite.config.js` plagini; mock: `npm run mock:groq`; terminal sinovi: `npm run tutor:ask`.

### Sinalmaganlar
- Haqiqiy mikrofon (faqat Chrome'ning soxta qurilmasi va WAV fayllar bilan sinalgan).
- Ovoz yozishning 60 soniyada avtomatik to'xtashi.
- Safari'dagi `audio/mp4` yozuvi.
- Upstash: faqat soxta REST server bilan sinalgan, haqiqiy bazada emas.
- Netlify production deploy (lokalda `netlify dev` bilan sinalgan): konspekt fayllari funksiyaga qo'shilgani deploy logidagi `[knowledge] N ta konspekt yuklandi` qatoridan tekshiriladi.

### Ma'lum cheklovlar
- O'quvchini ishonchli aniqlash faqat Google bilan kirganda ishlaydi (Google ID token serverda tekshiriladi). Lokal akkauntlar faqat brauzerda, shuning uchun ular IP + qurilma id bo'yicha hisoblanadi — brauzer ma'lumotlarini tozalab yoki boshqa brauzer ochib limitni chetlab o'tish mumkin.
- Google bilan oldin kirgan o'quvchilarda token saqlanmagan — ular bir marta chiqib, qayta kirishi kerak. Token 7 kundan eski bo'lsa ham qayta kirish kerak.
- `TUTOR_UNLIMITED_EMAILS` faqat Google bilan kirilganda ishlaydi.
- Netlify'da xotiradagi hisoblagichlar chaqiruvlar orasida saqlanmaydi (`netlify dev` da tasdiqlangan): Upstash ulanmasa kunlik limit amalda ishlamaydi; IP bo'yicha so'rov limitlari ham faqat bitta funksiya nusxasi ichida ishlaydi.
- Netlify funksiya chegaralari (hujjat, 2026-10): oddiy (sinxron) va streaming — 60 s; streaming javob ≤20 MB; buferlangan so'rov/javob ≤6 MB.
- Groq bepul tarifi: 8000 token/daqiqa; internet qidiruvi buni tez tugatadi.
- Brauzerlarda odatda o'zbekcha ovoz yo'q — o'zbekcha javoblarda "Bu tilda ovoz mavjud emas".

### Mening (egasining) qilishim kerak bo'lgan ishlar
1. Lokal `.env` da: `GROQ_SEARCH_MODEL=openai/gpt-oss-120b` (hozirgi `groq/compound` bu kalitda mavjud emas).
2. Hosting'da env o'zgaruvchilari (qiymatlarini repoga yozmang):
   - majburiy: `GROQ_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `VITE_GOOGLE_CLIENT_ID` (yoki `GOOGLE_CLIENT_ID`);
   - ixtiyoriy: `TUTOR_UNLIMITED_EMAILS`, `TUTOR_DAILY_LIMIT`, `GROQ_MODEL`, `GROQ_SEARCH_MODEL`, `GROQ_VISION_MODEL`, `GROQ_TRANSCRIBE_MODEL`.
   - Netlify: app.netlify.com → loyiha → Project configuration → Environment variables → Add a variable. Har biri uchun Scopes'da kamida **Functions** (`VITE_GOOGLE_CLIENT_ID` uchun **Builds** ham) belgilansin; Deploy contexts — Production (kerak bo'lsa Deploy Previews). Keyin Deploys → Trigger deploy → Deploy project (env o'zgarishi faqat yangi deploy'dan keyin kuchga kiradi).
   - Netlify CLI orqali ham mumkin: `netlify env:set GROQ_API_KEY <qiymat> --scope functions`.
   - Vercel (zaxira): Project → Settings → Environment Variables → Production (va Preview) → Redeploy.
   - ixtiyoriy vaqt sozlamalari: `TUTOR_SEARCH_TIMEOUT_MS` (7000), `TUTOR_MAX_DURATION_MS` (55000).
3. Upstash'ni ulash: console.upstash.com → Create Database (Redis, Frankfurt `eu-central-1` yaqinroq) → "REST API" bo'limidan `UPSTASH_REDIS_REST_URL` va `UPSTASH_REDIS_REST_TOKEN` ni nusxalab, hosting env'iga qo'yish → redeploy. Netlify'da Functions log'ida `[quota] UPSTASH... yo‘q` ogohlantirishi chiqmasa, ulangan.
4. Avval `feat/ona-tili-10-11` ni `main` ga qo'shish, keyin `feat/ai-tutor` uchun PR ochish (aks holda PR'ga Ona tili commit'lari ham kiradi).

### Keyingi g'oyalar
- Suhbatlarni bazada saqlab, barcha qurilmalarda ko'rsatish (hozir faqat shu brauzerda).
- Real o'quvchilarga ochishdan oldin Groq pullik tarifini ko'rib chiqish.
- O'zbekchani yaxshi tushunadigan vision model topish (qwen'ning o'zbekchasi zaif).
- Lokal akkauntlar uchun server tomonda haqiqiy autentifikatsiya (limitni chetlab o'tishni yopish uchun).
