import { handleBioLabRequest } from '../../server/platform/biolab.mjs';

export default async (request) => handleBioLabRequest(request);

// /catalog endi yo'q; manzil 404 JSON qaytarib tursin (aks holda eski ochiq tablar index.html oladi).
export const config = { path: ['/api/biolab/catalog', '/api/biolab/list', '/api/biolab/open', '/api/biolab/attempts'] };
