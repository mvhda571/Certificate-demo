import { handleLabRequest } from '../../server/platform/lab.mjs';

export default async (request) => handleLabRequest(request);

export const config = { path: ['/api/lab/catalog', '/api/lab/attempts'] };
