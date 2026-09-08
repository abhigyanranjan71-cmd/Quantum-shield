import { Router } from 'express';
import * as scanController from '../controllers/scanController.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { liveScanLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(authenticateJWT);

router.post('/asset/:id', requireRole(['ADMIN', 'SECURITY_ENGINEER']), scanController.rescanAsset);
router.post('/live-tls', requireRole(['ADMIN', 'SECURITY_ENGINEER']), liveScanLimiter, validateBody(scanController.liveScanSchema), scanController.liveTLSScan);
router.get('/history', scanController.getHistory);
router.get('/:scanId', scanController.getScanDetails);

export default router;
