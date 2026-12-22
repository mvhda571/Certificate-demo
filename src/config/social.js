// Ijtimoiy tarmoq va aloqa havolalari: LandingPage ham, index.html'dagi JSON-LD (vite.config.js orqali) ham shu yerdan oladi.
// import.meta.env?. — vite.config.js bu faylni Node'da import qiladi, u yerda import.meta.env yo'q.
export const TELEGRAM_BOT = import.meta.env?.VITE_TELEGRAM_BOT_USERNAME || 'certificate_academy_bot'

// Nomi — landing.social.<id> tarjima kaliti
export const SOCIAL_LINKS = [
  { id: 'bot', url: `https://t.me/${TELEGRAM_BOT}`, handle: `@${TELEGRAM_BOT}` },
  { id: 'channel', url: 'https://t.me/certificate_academy', handle: '@certificate_academy' },
  { id: 'instagram', url: 'https://www.instagram.com/certificate_academy.uz', handle: '@certificate_academy.uz' },
  { id: 'admin', url: 'https://t.me/Certificate_academy_admin', handle: '@Certificate_academy_admin' },
  { id: 'email', url: 'mailto:certificate.academy.uz@gmail.com', handle: 'certificate.academy.uz@gmail.com' },
]

export const BOT_URL = SOCIAL_LINKS[0].url

// JSON-LD sameAs: tashkilotning ommaviy profillari (admin va email emas)
export const SAME_AS = SOCIAL_LINKS.filter(link => ['bot', 'channel', 'instagram'].includes(link.id)).map(link => link.url)
