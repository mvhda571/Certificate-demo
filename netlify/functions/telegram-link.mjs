import { handleTelegramLinkRequest } from '../../server/telegram/link.mjs';

export default async (request) => handleTelegramLinkRequest(request);

export const config = { path: '/api/telegram/link' };
