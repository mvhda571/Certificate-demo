import { enqueueJob, tashkentHour } from '../../server/telegram/jobs.mjs';
import { redact } from '../../server/telegram/util.mjs';

// Netlify scheduled function: cron UTC'da. Toshkent = UTC+5, shuning uchun
// 03:00 → 08:00, 09:00 → 14:00, 14:00 → 19:00, 16:00 → 21:00 (Toshkent).
// Production'da scheduled funksiyani URL orqali chaqirib bo'lmaydi; og'ir ish maxfiy kalit bilan background'ga beriladi.
export default async () => {
  try {
    await enqueueJob({ job: 'cron', hour: tashkentHour() });
  } catch (error) {
    console.error('[telegram-cron] enqueue failed:', redact(error?.message || error));
  }
};

export const config = { schedule: '0 3,9,14,16 * * *' };
