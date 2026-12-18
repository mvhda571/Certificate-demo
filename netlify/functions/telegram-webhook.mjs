import { handleTelegramWebhook } from '../../server/telegram/webhook.mjs';

export default async (request) => handleTelegramWebhook(request);

export const config = { path: '/api/telegram/webhook' };
