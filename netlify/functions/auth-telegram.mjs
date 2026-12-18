import { handleTelegramLogin } from '../../server/telegram/webapp.mjs';

export default async (request) => handleTelegramLogin(request);

export const config = { path: '/api/auth/telegram' };
