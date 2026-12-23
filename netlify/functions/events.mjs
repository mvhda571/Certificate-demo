import { handleEventsRequest } from '../../server/platform/events.mjs';

export default async (request) => handleEventsRequest(request);

export const config = { path: '/api/events' };
