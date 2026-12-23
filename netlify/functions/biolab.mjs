import { handleBioLabRequest } from '../../server/platform/biolab.mjs';

export default async (request) => handleBioLabRequest(request);

export const config = { path: ['/api/biolab/catalog', '/api/biolab/attempts'] };
