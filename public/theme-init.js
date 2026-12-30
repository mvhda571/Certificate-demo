// Sahifa chizilishidan oldin saqlangan qorong'i rejimni qo'llaydi (oq "miltillash" bo'lmasligi uchun).
// Inline emas, alohida fayl: Content-Security-Policy `script-src 'self'` bilan ishlashi uchun.
try {
  if (JSON.parse(localStorage.getItem('academy-theme') || '{}')?.state?.darkMode) {
    document.documentElement.classList.add('dark')
    document.querySelector('meta[name="color-scheme"]').setAttribute('content', 'only dark')
  }
} catch { /* standart: light */ }
// Sessiyasi bor foydalanuvchiga prerender qilingan landing o'rniga yuklanish ekrani ko'rinadi (App.jsx dagi SESSION_HINT bilan bir xil kalit).
// Telegram ichida ochilganda ham: u yerda kirish avtomatik bo'ladi.
try {
  if (location.hash.includes('tgWebAppData=') || localStorage.getItem('ca:had-session') === '1') document.documentElement.classList.add('has-session')
} catch { /* localStorage yo'q */ }
