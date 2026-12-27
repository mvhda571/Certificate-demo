import { handleLabRequest } from '../../server/platform/lab.mjs';

export default async (request) => handleLabRequest(request);

// /catalog endi yo'q; manzil 404 JSON qaytarib tursin (aks holda eski ochiq tablar index.html oladi).
export const config = { path: ['/api/lab/catalog', '/api/lab/list', '/api/lab/open', '/api/lab/attempts'] };
