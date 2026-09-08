import { Router } from 'express';
import * as pqcController from '../controllers/pqcController.js';
import { authenticateJWT } from '../middleware/auth.js';

const router = Router();

router.use(authenticateJWT);

router.get('/readiness', pqcController.getReadiness);
router.get('/recommendations', pqcController.getRecommendations);
router.get('/categories', pqcController.getCategories);

export default router;
