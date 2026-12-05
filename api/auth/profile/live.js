import { handleAuthRequest } from '../../../../server/platform/auth.mjs';
import { toVercelHandler } from '../../../../server/tutor/vercelAdapter.mjs';

export default toVercelHandler(handleAuthRequest, '/api/auth/profile/live');
