Yangi sessiya boshlanganda birinchi javobingda shu bo'limga qarab qayerda qolganimizni 3-4 qatorda eslat va keyingi qadamni taklif qil. Har bir vazifa oxirida bu bo'limni yangila.

## Joriy holat (2026-12-16)

**Hosting:** Netlify `certificate-demoo` (https://certificate-demoo.netlify.app), `main` dan avtomatik deploy. **Baza:** Neon `certificate-demo` (`delicate-violet-56578556`); migratsiyalar 001–011 production'ga qo'llangan (012–013 branch'da, hali qo'llanmagan). Test branch: `br-little-hat-befcksx7`.

### Tayyor (main'da)
- `76bfc8d`: kirishdan oldin landing sahifa (uz/ru/en); 10 kun bepul sinov (`trial_started_at`, `TRIAL_DAYS`) → Standart obuna 30 000 so'm/oy (kartaga o'tkazma + chek, admin tasdiqlaydi), PRO "tez orada"; sinov tugasa darslar va AI Tutor yopiladi (`server/platform/access.mjs`, `AccessGuard` App.jsx'da). Profil: avatar yuklash, bo'limlar. Admin panel bo'limlarga ajratilgan, xabarlarga javob, qo'lda obuna kunlari qo'shish. Onboarding: platformadan nima kerak + qayerdan bilgan.
- PR #2: xavfsizlik tuzatishlari, onboarding dizayni, kirish sahifasi past ekranlarga sig'adi.
- Konspekt tarjimalari (ru + en): ona-tili 11/10/9, adabiyot-11, ozbekiston-11/10/9, jahon-11/10/9/8/7.
- `ed56bff`: zaif mavzular mashqi (`/mistakes/drill`), imtihon sanasi + countdown, offline PWA, Click/Payme premium. To'lov webhook'lari qayta kelgan so'rovda premiumni ikki marta bermaydi.

### Branch `feat/server-scoring-referrals` (2026-12-17, main'ga hali qo'shilmagan)
- Testlar serverda baholanadi: platforma testi (tarix, matematika, ona-tili, adabiyot) va UZBMB variantlari uchun javob kalitlari brauzer bundle'idan olib tashlandi (`server/platform/examBank.json`, `npm run build` yaratadi). `POST /api/tests/start` savollarni javobsiz beradi, `POST /api/tests/submit` baholaydi va XP beradi (`server/platform/tests.mjs`, migratsiya 012). `/api/auth/rewards` bu testlar uchun brauzer foizini qabul qilmaydi. Dars ichidagi mavzu/oraliq/yakuniy testlar hali brauzerda baholanadi.
- "Do'stingni taklif qil": profilda shaxsiy havola (`?ref=KOD`, `GET /api/auth/referral`). Do'st shu havola bilan yangi akkaunt ochib birinchi darsini/testini tugatsa, ikkalasiga +3 kun (obuna bo'lsa `premium_until`, aks holda `bonus_access_until`). Taklif qiluvchi ko'pi bilan 10 do'st uchun bonus oladi (`server/platform/referrals.mjs`, migratsiya 013).
- Deploy'dan OLDIN production bazaga 012 va 013 migratsiyalarini qo'llash kerak (`npm run db:migrate`), aks holda test sahifalari ishlamaydi.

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
