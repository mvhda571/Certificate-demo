import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { handleTutorRequest } from './server/tutor/handler.mjs'
import { handleEssayRequest } from './server/tutor/essay.mjs'
import { handleTranscribeRequest } from './server/tutor/transcribe.mjs'
import { handleAuthRequest } from './server/platform/auth.mjs'
import { handleContentRequest } from './server/platform/content.mjs'
import { handlePaymentsRequest } from './server/platform/payments.mjs'
import { handlePremiumRequest } from './server/platform/premium.mjs'
import { handleLabRequest } from './server/platform/lab.mjs'
import { handleBioLabRequest } from './server/platform/biolab.mjs'
import { handleAwardsRequest } from './server/platform/awards.mjs'
import { handleFizLabRequest } from './server/platform/fizlab.mjs'
import { handleEnglishRequest } from './server/platform/english.mjs'
import { handleTelegramLinkRequest } from './server/telegram/link.mjs'
import { SAME_AS } from './src/config/social.js'
import { APP_ROOTS } from './src/config/appRoutes.js'

// index.html'dagi JSON-LD sameAs havolalarini src/config/social.js dan to'ldiradi (havolalar bir joyda turadi)
const jsonLdSameAs = () => ({
  name: 'json-ld-same-as',
  transformIndexHtml(html) {
    if (!html.includes('"sameAs":[]')) throw new Error('index.html: JSON-LD "sameAs":[] topilmadi')
    return html.replace('"sameAs":[]', `"sameAs":${JSON.stringify(SAME_AS)}`)
  },
})

const apiRoutes = {
  '/api/tutor': { handle: handleTutorRequest, methods: ['GET', 'POST'] },
  '/api/transcribe': { handle: handleTranscribeRequest, methods: ['POST'] },
  '/api/auth/register': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/login': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/google': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/logout': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/me': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/auth/profile/live': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/profile': { handle: handleAuthRequest, methods: ['GET', 'PATCH'] },
  '/api/auth/password': { handle: handleAuthRequest, methods: ['PATCH'] },
  '/api/auth/verify': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/reset': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/rewards': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/auth/progress': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/auth/state': { handle: handleAuthRequest, methods: ['GET', 'PUT'] },
  '/api/auth/attempts': { handle: handleAuthRequest, methods: ['GET', 'POST'] },
  '/api/awards': { handle: handleAwardsRequest, methods: ['GET', 'POST'] },
  '/api/leaderboard/live': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/feedback': { handle: handleAuthRequest, methods: ['GET', 'POST'] },
  '/api/lab/list': { handle: handleLabRequest, methods: ['GET'] },
  '/api/lab/open': { handle: handleLabRequest, methods: ['POST'] },
  '/api/lab/attempts': { handle: handleLabRequest, methods: ['GET', 'POST'] },
  '/api/biolab/list': { handle: handleBioLabRequest, methods: ['GET'] },
  '/api/biolab/open': { handle: handleBioLabRequest, methods: ['POST'] },
  '/api/biolab/attempts': { handle: handleBioLabRequest, methods: ['GET', 'POST'] },
  '/api/fizlab/list': { handle: handleFizLabRequest, methods: ['GET'] },
  '/api/fizlab/open': { handle: handleFizLabRequest, methods: ['POST'] },
  '/api/fizlab/attempts': { handle: handleFizLabRequest, methods: ['GET', 'POST'] },
  '/api/english/unit': { handle: handleEnglishRequest, methods: ['GET'] },
  '/api/english/section': { handle: handleEnglishRequest, methods: ['POST'] },
  '/api/english/writing': { handle: handleEnglishRequest, methods: ['POST'] },
  '/api/content/konspekt': { handle: handleContentRequest, methods: ['GET'] },
  '/api/content/curriculum': { handle: handleContentRequest, methods: ['GET'] },
  '/api/pro/practice': { handle: handleContentRequest, methods: ['GET', 'POST'] },
  '/api/tests/mock': { handle: handleContentRequest, methods: ['GET'] },
  '/api/tests/demo': { handle: handleContentRequest, methods: ['GET', 'POST'] },
  '/api/tests/start': { handle: handleContentRequest, methods: ['POST'] },
  '/api/tests/part': { handle: handleContentRequest, methods: ['POST'] },
  '/api/tests/essay': { handle: handleEssayRequest, methods: ['POST'] },
  '/api/tests/submit': { handle: handleContentRequest, methods: ['POST'] },
  '/api/admin/questions': { handle: handleContentRequest, methods: ['GET', 'PATCH'] },
  '/api/reports': { handle: handleContentRequest, methods: ['POST'] },
  '/api/subject-requests': { handle: handleContentRequest, methods: ['POST'] },
  '/api/me/payments': { handle: handleContentRequest, methods: ['GET'] },
  '/api/admin/reports': { handle: handleContentRequest, methods: ['GET', 'PATCH'] },
  '/api/admin/overview': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/analytics': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/events': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/users': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/users/access': { handle: handleAuthRequest, methods: ['PATCH'] },
  '/api/admin/users/delete': { handle: handleAuthRequest, methods: ['DELETE'] },
  '/api/auth/avatar': { handle: handleAuthRequest, methods: ['PUT', 'DELETE'] },
  '/api/avatar': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/feedback': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/feedback/update': { handle: handleAuthRequest, methods: ['PATCH'] },
  '/api/payments/click': { handle: handlePaymentsRequest, methods: ['POST'] },
  '/api/payments/payme': { handle: handlePaymentsRequest, methods: ['POST'] },
  '/api/premium': { handle: handlePremiumRequest, methods: ['GET'] },
  '/api/premium/request': { handle: handlePremiumRequest, methods: ['POST'] },
  '/api/admin/premium/requests': { handle: handlePremiumRequest, methods: ['GET', 'PATCH'] },
  '/api/admin/premium/receipt': { handle: handlePremiumRequest, methods: ['GET'] },
  '/api/admin/premium/cards': { handle: handlePremiumRequest, methods: ['GET', 'POST', 'PATCH', 'DELETE'] },
  '/api/telegram/link': { handle: handleTelegramLinkRequest, methods: ['GET', 'POST', 'DELETE'] },
}

// Dev rejimida /api so'rovlarini deploy'dagi Web Request handler'lariga yo'naltiradi.
function apiPlugin() {
  return {
    name: 'certificate-api',
    configureServer(server) {
      const routes = Object.entries(apiRoutes).sort(([first], [second]) => second.length - first.length)
      for (const [route, { handle, methods }] of routes) server.middlewares.use(route, async (req, res, next) => {
        if (!methods.includes(req.method)) {
          res.statusCode = 405
          res.setHeader('Allow', methods.join(', '))
          res.end('Method not allowed')
          return
        }

        try {
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const controller = new AbortController()
          res.on('close', () => controller.abort())
          const host = req.headers.host || 'localhost'
          const query = new URL(req.url || '/', `http://${host}`).search
          const request = new Request(`http://${host}${route}${query}`, {
            method: req.method,
            headers: req.headers,
            ...(req.method === 'GET' ? {} : { body: Buffer.concat(chunks) }),
            signal: controller.signal,
          })
          const response = await handle(request)
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          if (!response.body) {
            res.end()
            return
          }

          const reader = response.body.getReader()
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(Buffer.from(value))
          }
          res.end()
        } catch (error) {
          if (res.headersSent) {
            res.end()
            return
          }
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const serverKeys = [
    'GROQ_API_KEY', 'GROQ_BASE_URL', 'GROQ_MODEL', 'GROQ_SEARCH_MODEL', 'GROQ_VISION_MODEL', 'GROQ_TRANSCRIBE_MODEL',
    'TUTOR_DAILY_LIMIT', 'TUTOR_UNLIMITED_EMAILS', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN',
    'GOOGLE_CLIENT_ID', 'VITE_GOOGLE_CLIENT_ID', 'GOOGLE_CERTS_URL', 'DATABASE_URL', 'NODE_ENV', 'TUTOR_SEARCH_TIMEOUT_MS', 'TUTOR_MAX_DURATION_MS', 'TUTOR_TEMPERATURE', 'TUTOR_TEMPERATURE_NOTES',
    'NEON_REALTIME_SECRET', 'NEON_REALTIME_URL',
    'CLICK_SECRET_KEY', 'PAYME_KEY', 'PAYMENTS_PREMIUM_PRICE_SOM', 'PAYMENTS_PREMIUM_DAYS',
  ]
  for (const key of serverKeys) {
    if (env[key] !== undefined) process.env[key] = env[key]
  }

  return {
    plugins: [
      react(),
      jsonLdSameAs(),
      apiPlugin(),
      // Ilovani o'rnatish mumkin qiladi va konspekt/flashcard JS bundle'i, statik fayllar hamda avval ko'rilgan
      // rasm/PDF'larni keshlab, internet yo'q joyda ham ochilishini ta'minlaydi. /api/* keshlanmaydi (ochilgan darslar — /api/content/* bundan mustasno).
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false, // src/main.jsx o'zi registerSW() chaqiradi
        includeAssets: ['favicon.svg', 'certificate-favicon.png', 'favicon-48.png', 'icons/apple-touch-icon.png'],
        manifest: {
          name: 'Certificate Academy — Milliy sertifikatga tayyorgarlik',
          short_name: 'Certificate',
          description: 'Milliy sertifikatga tayyorgarlik: konspektlar, testlar va AI Tutor.',
          lang: 'uz',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#F8FAFC',
          theme_color: '#F8FAFC',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/icon-192-maskable.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // injectRegister: false bo'lganda plagin bularni o'zi yoqmaydi — yangi SW "waiting"da qolib,
          // foydalanuvchilar barcha tablarni yopmaguncha eski versiyani ko'rardi.
          skipWaiting: true,
          clientsClaim: true,
          // index.html + JS/CSS/shrift fayllari oldindan keshlanadi; darslar esa birinchi ochilganda (pastda).
          globPatterns: ['**/*.{js,css,html,woff,woff2,ttf}'],
          globIgnores: ['**/node_modules/**/*', 'namuna/**'],
          navigateFallback: '/index.html',
          // Faqat bosh sahifa va ilova yo'llari keshdagi index.html bilan ochiladi. Statik sahifalar (scripts/build-static.mjs),
          // PDF va mavjud bo'lmagan manzillar serverdan so'raladi (404 ham o'sha yerdan keladi).
          navigateFallbackAllowlist: [new RegExp(`^/((${APP_ROOTS.join('|')})(/|\\?|$)|\\?|$)`)],
          runtimeCaching: [
            {
              // Bir marta ochilgan darslar offline ham ishlaydi; internet bor bo'lsa har doim serverdan (obuna tekshiriladi).
              // Pro kurslar qurilmada saqlanmaydi: umumiy telefonda boshqa akkaunt offline holda yopiq mavzuni ocha olardi.
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/api/content/') && !url.searchParams.get('key')?.startsWith('pro-'),
              handler: 'NetworkFirst',
              options: { cacheName: 'lesson-cache', expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 }, cacheableResponse: { statuses: [200] } },
            },
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
              handler: 'NetworkOnly',
            },
            {
              // Mock test rasmlari, darslik PDF'lari va boshqa statik media: avval ko'rilgani keshdan ochiladi.
              // Faqat o'z domenimiz: service worker ichidagi fetch CSP connect-src'ga bo'ysunadi va Google
              // profil rasmlari (googleusercontent.com) bloklanib qolardi — tashqi rasmlar to'g'ridan-to'g'ri yuklansin.
              urlPattern: ({ request, url, sameOrigin }) => sameOrigin && (['image', 'font'].includes(request.destination) || /\.pdf$/i.test(url.pathname)),
              handler: 'CacheFirst',
              options: {
                cacheName: 'media-cache',
                expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    build: {
      rolldownOptions: {
        output: {
          // Kam o'zgaradigan kutubxonalar alohida faylda: yangi deploy'dan keyin o'quvchi ularni qayta yuklamaydi.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 3 },
              { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/, priority: 2 },
              { name: 'courses', test: /src[\\/]data[\\/]konspekt[\\/]/, priority: 2 },
            ],
          },
        },
      },
    },
    define: {
      'import.meta.env.VITE_NEON_REALTIME_URL': JSON.stringify(env.VITE_NEON_REALTIME_URL || env.NEON_REALTIME_URL || ''),
      // Xato monitoringida qaysi deploy ekanini ko'rish uchun (Netlify build'da COMMIT_REF beriladi).
      'import.meta.env.VITE_RELEASE': JSON.stringify((process.env.COMMIT_REF || '').slice(0, 7)),
    },
    server: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        'Referrer-Policy': 'no-referrer-when-downgrade',
      },
    },
    preview: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
  }
})
