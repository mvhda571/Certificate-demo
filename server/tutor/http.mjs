export function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

// Adapter (Vercel) ishonchli manbadan olgan IP'ni shu yerda saqlaydi — sarlavha orqali soxtalashtirib bo'lmaydi.
const trustedClientIps = new WeakMap();

export function setTrustedClientIp(request, ip) {
  if (ip) trustedClientIps.set(request, String(ip));
}

export function getClientIp(request) {
  // Netlify haqiqiy mijoz IP'sini x-nf-client-connection-ip sarlavhasida beradi (mijoz uni almashtira olmaydi).
  // x-forwarded-for ga bu yerda ishonmaymiz: Netlify'da uni mijozning o'zi yozib yuborishi mumkin.
  return request.headers.get('x-nf-client-connection-ip')
    || trustedClientIps.get(request)
    || 'unknown';
}

export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  return Boolean(origin) && origin === new URL(request.url).origin;
}

// Oddiy xotiradagi limit: har bir IP uchun windowMs ichida ko'pi bilan `limit` ta so'rov.
export function createRateLimiter({ windowMs, limit }) {
  const hits = new Map();
  return function overLimit(key) {
    const now = Date.now();
    const active = (hits.get(key) || []).filter((time) => now - time < windowMs);
    const blocked = active.length >= limit;
    if (!blocked) active.push(now);
    hits.set(key, active);
    return blocked;
  };
}

export function groqBaseUrl() {
  return (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
}

// Groq 429 javobidan "N soniyadan keyin" qiymatini oladi.
export function retryAfterSeconds(details, headers) {
  return Math.ceil(Number(details.match(/try again in ([\d.]+)s/)?.[1]) || Number(headers.get('retry-after')) || 30);
}
