import { handlePaymentsRequest } from '../../server/platform/payments.mjs';
import { toVercelHandler } from '../../server/tutor/vercelAdapter.mjs';

export default toVercelHandler(handlePaymentsRequest, '/api/payments/payme');
