import { handleFizLabRequest } from '../../server/platform/fizlab.mjs';

export default async (request) => handleFizLabRequest(request);

export const config = { path: ['/api/fizlab/catalog', '/api/fizlab/attempts'] };
