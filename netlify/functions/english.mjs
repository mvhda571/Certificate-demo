import { handleEnglishRequest } from '../../server/platform/english.mjs';

export default async (request) => handleEnglishRequest(request);

export const config = { path: ['/api/english/unit', '/api/english/section', '/api/english/writing'] };
