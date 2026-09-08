import { Router } from 'express';
import * as migrationController from '../controllers/migrationController.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', migrationController.list);
router.patch('/:assetId', requireRole(['ADMIN', 'SECURITY_ENGINEER']), validateBody(migrationController.updateMigrationSchema), migrationController.update);
router.get('/stats', migrationController.stats);

export default router;
