import { Router } from 'express';
import * as riskController from '../controllers/riskController.js';
import { authenticateJWT } from '../middleware/auth.js';

const router = Router();

router.use(authenticateJWT);

router.get('/summary', riskController.getRiskOverview);
router.get('/hndl', riskController.getHNDLAnalysis);
router.get('/analysis', riskController.getRiskAnalysis);
router.post('/simulate', riskController.simulateRisk);

export default router;
