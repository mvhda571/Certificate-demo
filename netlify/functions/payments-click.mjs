import { handlePaymentsRequest } from '../../server/platform/payments.mjs';

export default async (request) => handlePaymentsRequest(request);

export const config = { path: '/api/payments/click' };
