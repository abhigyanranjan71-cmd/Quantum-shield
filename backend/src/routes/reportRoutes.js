import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import { authenticateJWT } from '../middleware/auth.js';

const router = Router();

router.use(authenticateJWT);

router.get('/executive', reportController.getExecutiveReport);

export default router;
