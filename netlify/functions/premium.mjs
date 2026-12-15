import { handlePremiumRequest } from '../../server/platform/premium.mjs';

export default async (request) => handlePremiumRequest(request);

export const config = {
  path: ['/api/premium', '/api/premium/request', '/api/admin/premium/requests', '/api/admin/premium/receipt', '/api/admin/premium/cards'],
};
