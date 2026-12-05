import { handleAuthRequest } from '../../server/platform/auth.mjs';

export default async (request) => handleAuthRequest(request);

export const config = { path: '/api/admin/feedback/update' };
