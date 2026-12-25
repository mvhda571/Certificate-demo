import { handleEssayRequest } from '../../server/tutor/essay.mjs';

export default async (request) => handleEssayRequest(request);

export const config = { path: '/api/tests/essay' };
