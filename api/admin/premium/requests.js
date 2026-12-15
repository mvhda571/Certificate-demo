import { handlePremiumRequest } from '../../../server/platform/premium.mjs';
import { toVercelHandler } from '../../../server/tutor/vercelAdapter.mjs';

export default toVercelHandler(handlePremiumRequest, '/api/admin/premium/requests');
