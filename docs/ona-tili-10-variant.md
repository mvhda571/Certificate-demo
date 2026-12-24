# Ona tili va adabiyot: 10 ta yangi variant (4–13) — ish rejasi

Branch: `feat/cert-10-variant`. Matematika (16), fizika (14), kimyo (14), biologiya (13), tarix (13) tayyor. Ona tili ham tugadi: 13 variant (2026-12-24). Keyin har fanga yana 10 tadan qo'shildi (2026-12-25), qarang: `CLAUDE.md`.

## Nima qilish kerak
`scripts/cert/more-ona-tili.mjs` yarating (namuna: `more-tarix.mjs`), `blueprint.mjs` da `withMore(templatesOf(onaTili), moreOnaTili)` qilib ulang, `variants: 3` → `13`, `node scripts/build-cert.mjs ona-tili`, `npm test`.
Har o'rin 13 variantga takrorsiz yetishi kerak: hozir har birida 3 tadan savol bor, demak kamida 10 tadan yangi.

- [x] 1–12: jadvaldan yasaladigan qoliplar (to'g'ri/xato yozilgan so'zlar; qo'shib/ajratib/chiziqcha bilan; sinonim/antonim/paronim juftlari; iboralar; uslubiy xato gaplar; tinish belgisi; fe'l shakllari; nisbatlar; kelishiklar; moslashuv/boshqaruv/bitishuv; qo'shma gap turlari; eskirgan so'zlar)
- [x] 13 va 17: nazariya, mumtoz adabiyot (14–16 yetarli)
- [x] 18–22: 10 ta original ilmiy-ommabop matn (120–180 so'z, xatboshilari raqamlangan) × 5 savol
- [x] 23–27: 10 ta original hikoya parchasi × 5 savol
- [x] 28–32: 10 ta mumtoz she'r parchasi × 5 savol
- [x] 33–35: yana 4–5 mavzu
- [x] 36–44: har biriga 10 tadan a/b savol
- [x] 45: 10 ta esse vaziyati (ikki qarash + «Siz qanday fikrdasiz?», talablar 1-variantdagidek)

## Qoidalar
- Hammasi original. Haqiqiy imtihon variantlari va boshqa saytlardan ko'chirilmaydi. Zamonaviy (1929-yildan keyingi) asarlardan matn keltirilmaydi, faqat mazmuni haqida so'raladi.
- Mumtoz bayt matni `src/data/konspekt/adabiyot-*` dagidek bo'lsin; u yerda yo'q bayt yoddan yozilmaydi.
- Qoida va faktlar `ona-tili-*`, `adabiyot-*` konspektlariga mos. Shubhali savol yozilmaydi.
- Bitta savolda bitta to'g'ri javob; to'g'ri javob doim eng uzun variant bo'lib qolmasin. Daraja: `papers/ona-tili-1.mjs` dagidek.
- Ochiq javoblarda muqobil yozilishlar ham beriladi.
- Bosqichma-bosqich commit qiling: har bir band tugagach `[skip netlify]` bilan commit + push. `main`ga qo'shilmaydi, deploy qilinmaydi.
