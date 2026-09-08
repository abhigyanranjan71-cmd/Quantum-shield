import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';

const router = Router();

router.use(authenticateJWT);

router.post('/explain', validateBody(aiController.explainSchema), aiController.explainFinding);

export default router;
