import { handleAwardsRequest } from '../../server/platform/awards.mjs';

export default async (request) => handleAwardsRequest(request);

export const config = { path: '/api/awards' };
