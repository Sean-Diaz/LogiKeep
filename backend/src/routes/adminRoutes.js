import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import {
  adminRequestQuery, pageQuery, approveBody, rejectBody, returnBody, reportQuery,
} from '../validators/admin.js';
import * as c from '../controllers/adminController.js';

const router = Router();

// Every route in this file is admin-only.
router.use(requireAuth, requireRole('admin'));

router.get('/stats', c.stats);
router.get('/filters', c.filters);
router.get('/requests', validate(adminRequestQuery, 'query'), c.list);
router.post('/requests/:id/approve', validate(idParam, 'params'), validate(approveBody), c.approve);
router.post('/requests/:id/reject', validate(idParam, 'params'), validate(rejectBody), c.reject);
router.post('/requests/:id/release', validate(idParam, 'params'), c.release);
router.post('/requests/:id/checkout', validate(idParam, 'params'), c.checkout);
router.post('/requests/:id/return', validate(idParam, 'params'), validate(returnBody), c.returnItems);
router.get('/returns', validate(pageQuery, 'query'), c.listReturns);
router.get('/reports', validate(reportQuery, 'query'), c.report);
router.get('/reports/export', validate(reportQuery, 'query'), c.reportExport);

export default router;