import { handleTestsRequest } from '../../server/platform/tests.mjs';

export default async (request) => handleTestsRequest(request);

export const config = { path: '/api/tests/submit' };
