import { handleAuthRequest } from '../../server/platform/auth.mjs';

export default async (request) => handleAuthRequest(request);

export const config = { path: ['/api/auth/rewards', '/api/auth/progress', '/api/auth/state', '/api/auth/attempts'] };
