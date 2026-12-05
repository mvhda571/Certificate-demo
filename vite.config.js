import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handleTutorRequest } from './server/tutor/handler.mjs'
import { handleTranscribeRequest } from './server/tutor/transcribe.mjs'
import { handleAuthRequest } from './server/platform/auth.mjs'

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
  '/api/auth/rewards': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/leaderboard/live': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/feedback': { handle: handleAuthRequest, methods: ['POST'] },
  '/api/admin/overview': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/analytics': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/users': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/feedback': { handle: handleAuthRequest, methods: ['GET'] },
  '/api/admin/feedback/update': { handle: handleAuthRequest, methods: ['PATCH'] },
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
    'GOOGLE_CLIENT_ID', 'VITE_GOOGLE_CLIENT_ID', 'GOOGLE_CERTS_URL', 'DATABASE_URL', 'NODE_ENV', 'TUTOR_SEARCH_TIMEOUT_MS', 'TUTOR_MAX_DURATION_MS',
    'NEON_REALTIME_SECRET', 'NEON_REALTIME_URL',
  ]
  for (const key of serverKeys) {
    if (env[key] !== undefined) process.env[key] = env[key]
  }

  return {
    plugins: [react(), apiPlugin()],
    define: {
      'import.meta.env.VITE_NEON_REALTIME_URL': JSON.stringify(env.VITE_NEON_REALTIME_URL || env.NEON_REALTIME_URL || ''),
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
