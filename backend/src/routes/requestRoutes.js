import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import { requestCreate, requestListQuery } from '../validators/request.js';
import * as c from '../controllers/requestController.js';

const router = Router();
router.use(requireAuth);

router.post('/', requireRole('student'), validate(requestCreate), c.create);
// '/mine' must come BEFORE '/:id', or Express would treat "mine" as an id.
router.get('/mine', requireRole('student'), validate(requestListQuery, 'query'), c.listMine);
router.get('/:id', validate(idParam, 'params'), c.getById);
router.post('/:id/cancel', requireRole('student'), validate(idParam, 'params'), c.cancel);

export default router;