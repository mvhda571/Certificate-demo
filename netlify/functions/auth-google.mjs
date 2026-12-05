import { handleAuthRequest } from '../../server/platform/auth.mjs';

export default async (request, context) => handleAuthRequest(request, context);

export const config = { path: '/api/auth/google' };
