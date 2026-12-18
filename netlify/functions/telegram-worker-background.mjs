import { handleWorkerRequest } from '../../server/telegram/jobs.mjs';

// Netlify background funksiyasi (nomi "-background" bilan tugaydi, 15 daqiqagacha ishlaydi).
// Faqat x-internal-secret = TELEGRAM_INTERNAL_SECRET bo'lgan so'rov ishni bajaradi; boshqalari hech narsa qilmaydi.
export default async (request) => handleWorkerRequest(request);
