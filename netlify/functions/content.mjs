import { handleContentRequest } from '../../server/platform/content.mjs';

export default async (request) => handleContentRequest(request);

export const config = { path: ['/api/content/konspekt', '/api/content/curriculum', '/api/content/exam', '/api/tests/mock', '/api/tests/mock/submit', '/api/reports', '/api/subject-requests', '/api/me/payments', '/api/admin/reports'] };
