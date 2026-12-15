import { handleAuthRequest } from '../../server/platform/auth.mjs';

export default async (request) => handleAuthRequest(request);

export const config = { path: ['/api/auth/profile', '/api/auth/avatar', '/api/avatar'] };
