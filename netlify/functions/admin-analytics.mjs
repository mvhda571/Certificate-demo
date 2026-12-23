import { handleAuthRequest } from '../../server/platform/auth.mjs';

export default async (request) => handleAuthRequest(request);

export const config = { path: ['/api/admin/analytics', '/api/admin/events'] };
