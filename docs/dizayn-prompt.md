# Dizayn prompti (2027-01-01)

Manba: egasi yuborgan 4 ta video (bittasi takror) va «Good UI/UX is» slaydlari. Yangi sahifa yozganda ham shu qoidalar amal qiladi.

## Vazifa

Certificate Academy saytining dizaynini tuzat: sayt tez his qilinsin, ko'z birinchi bo'lib eng muhim narsani ko'rsin, ortiqcha matn va qadam qolmasin. Brend (yashil, Nishon, oq kartalar) o'zgarmaydi. Matematika, test va XP mantiqiga tegilmaydi.

## 1. Oson va kam (slaydlar)

- Har ekranda bitta asosiy tugma. Menyuda bor narsa (Profil, Natijalarim) sahifa ichida takrorlanmaydi.
- Bosh sahifadan keyingi darsga bitta bosishda o'tiladi.
- O'quvchiga qaror qilishda yordam bermaydigan matn olib tashlanadi: reklama kartalari, eskirgan ogohlantirish.
- Telefonda fan kartasi ixcham qator: bitta ekranda 5–6 ta fan ko'rinadi.
- Tugma matni o'qiladi: oq matn ostidagi rang kontrasti kamida 4,5:1.

## 2. Tez his qilinsin («Your app isn't slow»)

- «Yuklanmoqda…» va aylanma belgi o'rniga bo'lajak sahifa shaklidagi skelet.
- Rasm joyi oldindan ajratiladi, rasm xiralikdan tiniqlashib chiqadi.
- Tugma bosilishi bilan javob beradi: saqlash va yuborish paytida tugmaning o'zida chiziq yuradi.
- Filtr bosilsa faqat ro'yxat yangilanadi.

## 3. Burchaklar («Concentric border radius»)

- Ichki radius = tashqi radius − border − padding. Masalan 16 − 1 − 8 = 7.
- Padding katta bo'lsa ham ichki radius tashqisining yarmidan kichik bo'lmaydi.
- Oradagi masofa tashqi radiusdan ikki baravar katta bo'lsa, element o'z radiusida qoladi.

## 4. Harakat («10 High Craft Transitions»)

Olinadi:
- Tab pill glide: tanlov belgisi siljiydi, oldingi cheti tez, orqasi sekinroq (til, profil bo'limlari, daraja, natija filtri).
- Origin-aware menu: profil menyusi bosilgan tugmadan o'sib chiqadi.
- Hold to confirm: qaytarib bo'lmaydigan o'chirishda tugma bosib turiladi, erta qo'yilsa bekor bo'ladi.
- Skeleton handoff va button to progress (2-band).

Olinmaydi: magnit tugma, suyuq yurak, velocity tilt, search expand. Ular bu saytda vazifa bajarmaydi.

Har harakat 350 ms dan oshmaydi va `prefers-reduced-motion` da o'chadi.

## Tekshiruv

390 va 1366 px, yorug' va qorong'i rejim, uz/ru/en: gorizontal siljish yo'q, matn ustiga hech narsa chiqmaydi, lint va testlar o'tadi.
