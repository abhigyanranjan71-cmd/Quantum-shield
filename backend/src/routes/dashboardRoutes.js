import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { authenticateJWT } from '../middleware/auth.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', dashboardController.getDashboard);
router.get('/summary', dashboardController.getSummary);
router.get('/risk-distribution', dashboardController.getRiskDistribution);
router.get('/algorithms', dashboardController.getAlgorithms);
router.get('/recent-findings', dashboardController.getRecentFindings);
router.get('/readiness', dashboardController.getReadiness);

export default router;
