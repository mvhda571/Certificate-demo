import { createRateLimiter, groqBaseUrl, isSameOrigin, jsonResponse, retryAfterSeconds } from './http.mjs';
import { identifyStudent } from './identity.mjs';
import { reserveTranscription } from './quota.mjs';

// 60 soniyalik ovoz (webm/opus) odatda < 1 MB; Vercel funksiyasi tanasi 4.5 MB bilan cheklangan.
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const LANGUAGES = new Set(['uz', 'ru', 'en']);
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|m4a|x-m4a|aac|flac)\b/;
const overRateLimit = createRateLimiter({ windowMs: 10 * 60 * 1000, limit: 15 });

export async function handleTranscribeRequest(request) {
  if (request.method !== 'POST') {
    return jsonResponse(405, { error: 'Faqat POST so‘rovlari qabul qilinadi.' });
  }
  if (!isSameOrigin(request)) {
    return jsonResponse(403, { error: 'So‘rov boshqa saytdan yuborilgan.', code: 'origin_not_allowed' });
  }
  let student;
  try {
    student = await identifyStudent(request);
  } catch (error) {
    console.error('[transcribe] session check failed:', error?.message || error);
    return jsonResponse(503, { error: 'Akkauntni tekshirib bo‘lmadi. Birozdan so‘ng urinib ko‘ring.' });
  }
  if (!student) {
    return jsonResponse(401, { error: 'Ovozli savol uchun tizimga kiring.', code: 'unauthenticated' });
  }
  if (student.access && !student.access.active) {
    return jsonResponse(402, { error: 'Bepul sinov muddati tugadi. Davom etish uchun obunani faollashtiring.', code: 'subscription_required' });
  }
  const declaredSize = Number(request.headers.get('content-length') || 0);
  if (declaredSize > MAX_AUDIO_BYTES + 64 * 1024) {
    return jsonResponse(413, { error: 'Ovozli xabar juda katta. 60 soniyagacha yozing.' });
  }
  if (overRateLimit(student.id)) {
    return jsonResponse(429, { error: 'Ovozli so‘rovlar limiti tugadi. 10 daqiqadan keyin urinib ko‘ring.' });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse(400, { error: 'Audio fayl multipart/form-data ko‘rinishida yuborilishi kerak.' });
  }
  const file = form.get('file');
  if (!file || typeof file === 'string' || !file.size) {
    return jsonResponse(400, { error: 'Audio fayl topilmadi.' });
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return jsonResponse(413, { error: 'Ovozli xabar juda katta. 60 soniyagacha yozing.' });
  }
  if (file.type && !AUDIO_TYPES.test(file.type)) {
    return jsonResponse(415, { error: 'Bu audio format qo‘llab-quvvatlanmaydi.' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return jsonResponse(503, { error: 'AI xizmati sozlanmagan: serverda GROQ_API_KEY qiymatini kiriting.' });
  }

  let reservation;
  try {
    reservation = await reserveTranscription(student);
  } catch (error) {
    console.error('[transcribe] quota failed:', error);
    return jsonResponse(503, { error: 'Ovozli so‘rovlar limitini tekshirib bo‘lmadi.' });
  }
  if (!reservation.allowed) {
    return jsonResponse(429, { error: 'Bugungi ovozli so‘rovlar tugadi. Savolni yozib yuboring yoki ertaga urinib ko‘ring.', code: 'daily_limit', limit: reservation.limit });
  }

  const language = String(form.get('language') || '');
  const model = process.env.GROQ_TRANSCRIBE_MODEL || 'whisper-large-v3-turbo';
  const upstreamForm = new FormData();
  upstreamForm.append('file', file, file.name || 'voice.webm');
  upstreamForm.append('model', model);
  upstreamForm.append('response_format', 'json');
  upstreamForm.append('temperature', '0');
  if (LANGUAGES.has(language)) upstreamForm.append('language', language);

  try {
    const upstream = await fetch(`${groqBaseUrl()}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstreamForm,
      signal: request.signal,
    });
    if (!upstream.ok) {
      const details = (await upstream.text().catch(() => '')).slice(0, 300);
      console.warn(`[transcribe] Groq failed (${model}, ${upstream.status}): ${details}`);
      await reservation.release();
      if (upstream.status === 429) {
        return jsonResponse(429, { error: `Ovozni matnga aylantirish limiti tugadi. ${retryAfterSeconds(details, upstream.headers)} soniyadan keyin urinib ko‘ring.` });
      }
      return jsonResponse(502, { error: 'Ovozni matnga aylantirib bo‘lmadi. Qayta urinib ko‘ring yoki savolni yozib yuboring.' });
    }
    const result = await upstream.json();
    const text = typeof result.text === 'string' ? result.text.trim() : '';
    console.info(`[transcribe] model=${model} language=${language || 'auto'} bytes=${file.size} chars=${text.length}`);
    return jsonResponse(200, { text });
  } catch (error) {
    await reservation.release();
    if (error.name === 'AbortError') return new Response(null, { status: 499 });
    console.error('[transcribe] request failed:', error);
    return jsonResponse(502, { error: 'Ovozni matnga aylantirish xizmatiga ulanib bo‘lmadi.' });
  }
}
