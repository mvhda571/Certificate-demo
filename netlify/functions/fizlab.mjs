import { handleFizLabRequest } from '../../server/platform/fizlab.mjs';

export default async (request) => handleFizLabRequest(request);

// /catalog endi yo'q; manzil 404 JSON qaytarib tursin (aks holda eski ochiq tablar index.html oladi).
export const config = { path: ['/api/fizlab/catalog', '/api/fizlab/list', '/api/fizlab/open', '/api/fizlab/attempts'] };
