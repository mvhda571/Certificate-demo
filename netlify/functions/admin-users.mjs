import { handleAuthRequest } from '../../server/platform/auth.mjs';

export default async (request) => handleAuthRequest(request);

export const config = { path: ['/api/admin/users', '/api/admin/users/access', '/api/admin/users/delete'] };
