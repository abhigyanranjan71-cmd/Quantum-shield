import { Router } from 'express';
import * as settingsController from '../controllers/settingsController.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', settingsController.getSettings);
router.patch('/', requireRole(['ADMIN']), validateBody(settingsController.updateSettingsSchema), settingsController.updateSettings);

export default router;
