# Tarjima holati (uz → ru, en)

Asl til: o'zbekcha. Tarjima tillari: ruscha (`ru`), inglizcha (`en`).
Davom etish: jadvaldagi birinchi tugallanmagan kursdan. Holatni qayta o'lchash: `node scripts/translate-konspekt.mjs status`.

## Kurslar
| Kurs | ru | en |
| --- | --- | --- |
| adabiyot-10 | tayyor | tayyor |
| adabiyot-11 | tayyor | tayyor |
| adabiyot-5 | tayyor | tayyor |
| adabiyot-6 | tayyor | tayyor |
| adabiyot-7 | tayyor | tayyor |
| adabiyot-8 | tayyor | tayyor |
| adabiyot-9 | tayyor | tayyor |
| algebra-10 | tayyor | tayyor |
| algebra-11 | tayyor | tayyor |
| algebra-7 | tayyor | tayyor |
| algebra-8 | tayyor | tayyor |
| algebra-9 | tayyor | tayyor |
| biologiya-10 | tayyor | tayyor |
| biologiya-11 | tayyor | tayyor |
| biologiya-6 | tayyor | tayyor |
| biologiya-7 | tayyor | tayyor |
| biologiya-8 | tayyor | tayyor |
| biologiya-9 | tayyor | tayyor |
| fizika-10 | tayyor | tayyor |
| fizika-11 | tayyor | tayyor |
| fizika-6 | tayyor | tayyor |
| fizika-7 | tayyor | tayyor |
| fizika-8 | tayyor | tayyor |
| fizika-9 | tayyor | tayyor |
| geometriya-10 | tayyor | tayyor |
| geometriya-11 | tayyor | tayyor |
| geometriya-7 | tayyor | tayyor |
| geometriya-8 | tayyor | tayyor |
| geometriya-9 | tayyor | tayyor |
| jahon-10 | tayyor | tayyor |
| jahon-11 | tayyor | tayyor |
| jahon-7 | tayyor | tayyor |
| jahon-8 | tayyor | tayyor |
| jahon-9 | tayyor | tayyor |
| kimyo-10 | tayyor | tayyor |
| kimyo-11 | tayyor | tayyor |
| kimyo-7 | tayyor | tayyor |
| kimyo-8 | tayyor | tayyor |
| kimyo-9 | tayyor | tayyor |
| matematika-6 | tayyor | tayyor |
| ona-tili-10 | tayyor | tayyor |
| ona-tili-11 | tayyor | tayyor |
| ona-tili-5 | tayyor | tayyor |
| ona-tili-6 | tayyor | tayyor |
| ona-tili-7 | tayyor | tayyor |
| ona-tili-8 | tayyor | tayyor |
| ona-tili-9 | tayyor | tayyor |
| ozbekiston-10 | tayyor | tayyor |
| ozbekiston-11 | tayyor | tayyor |
| ozbekiston-7 | tayyor | tayyor |
| ozbekiston-8 | tayyor | tayyor |
| ozbekiston-9 | tayyor | tayyor |
| pro-biologiya | tayyor | tayyor |
| pro-biologiya-toplam | tayyor | tayyor |
| pro-fizika | tayyor | tayyor |
| pro-fizika-toplam | tayyor | tayyor |
| pro-kimyo | tayyor | tayyor |
| pro-kimyo-toplam | tayyor | tayyor |
| pro-matematika | tayyor | tayyor |
| pro-matematika-toplam | tayyor | tayyor |
| pro-ona-tili | tayyor | tayyor |
| pro-ona-tili-toplam | tayyor | tayyor |
| pro-tarix | tayyor | tayyor |
| pro-tarix-toplam | tayyor | tayyor |
| tarix-6 | tayyor | tayyor |

## Interfeys matnlari
- `src/locales/ru.json`, `en.json`: yo'q kalit 0. «O'zbekcha qolgan» deb chiqqanlari brend nomlari va ro'yxatlar.
- O‘quvchi ko‘radigan sahifa va komponentlar `ui.*` va `errors.*` kalitlariga o‘tkazildi. `npm run i18n:check` ko‘rsatayotgan qolgan qatorlar: admin panellari va menyudan ochilmaydigan eski sahifalar (LessonPage, UzbekGradePage, LiteratureGradePage, eski MathTrack).
- 5-sinf tarixi (49 mavzu): `src/data/historyPdfNotes.{ru,en}.json` — tayyor.

- Qolgan: fizika va biologiya 3D laboratoriyalari (`src/fizlab`, `src/biolab`) matnlari kod ichida, faqat o‘zbekcha.
- Qolgan: `server/content/cert/*.json` mock variantlari faqat o‘zbekcha (sahifada shunday deb yozilgan).

## Asl matnda topilgan xatolar

2026-12-25: ro‘yxatdagi xatolar uz, ru va en matnlarda tuzatildi. Darslikning o‘zi (`public/textbooks`) bilan solishtirilib, ataylab qoldirilganlari:

- tarix-6: Avgust unvoni mil. avv. 29-yil; adabiyot-10: Turk xoqonligi 545-yil, «Muhokamat ul-lug‘atayn» 1498-yil; adabiyot-9: egizaklar «Hamlet va Judit», 7275 hadis; tarix-5: «la’l — lojuvard ham deyiladi»; ona-tili-8, 4-mavzu: ilmiy matn ijodiy-tavsifiy turda — darslikda aynan shunday.
- Darsligi repoda yo‘q, tekshirib bo‘lmadi: fizika-11 (Quyosh uchun T ≈ 6300 K), adabiyot-5 (7397 hadis; Mirtemir ma’lumotlari), ona-tili-5 («singil», «tanga» bo‘g‘inlari).
- Ikki xil hisob, xato emas: Shohrux 1405 (Hirotda) yoki 1409 (Samarqandda) yildan; xoqonlikning bo‘linishi VI asr 80-yillari yoki 603-yil (pro-tarix-toplam).
