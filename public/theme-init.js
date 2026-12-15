// Sahifa chizilishidan oldin saqlangan qorong'i rejimni qo'llaydi (oq "miltillash" bo'lmasligi uchun).
// Inline emas, alohida fayl: Content-Security-Policy `script-src 'self'` bilan ishlashi uchun.
try {
  if (JSON.parse(localStorage.getItem('academy-theme') || '{}')?.state?.darkMode) {
    document.documentElement.classList.add('dark')
    document.querySelector('meta[name="color-scheme"]').setAttribute('content', 'only dark')
  }
} catch { /* standart: light */ }
