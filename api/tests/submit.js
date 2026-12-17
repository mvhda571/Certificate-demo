import { handleTestsRequest } from '../../server/platform/tests.mjs';
import { toVercelHandler } from '../../server/tutor/vercelAdapter.mjs';

export default toVercelHandler(handleTestsRequest, '/api/tests/submit');
