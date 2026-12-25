import { handleContentRequest } from '../../server/platform/content.mjs';

export default async (request) => handleContentRequest(request);

export const config = { path: ['/api/content/konspekt', '/api/content/curriculum', '/api/pro/practice', '/api/tests/mock', '/api/tests/demo', '/api/tests/start', '/api/tests/submit', '/api/tests/part', '/api/admin/questions', '/api/reports', '/api/subject-requests', '/api/me/payments', '/api/admin/reports'] };
