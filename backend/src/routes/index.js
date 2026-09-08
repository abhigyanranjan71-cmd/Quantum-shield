import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth.js';
import authRoutes from './authRoutes.js';
import assetRoutes from './assetRoutes.js';
import scanRoutes from './scanRoutes.js';
import riskRoutes from './riskRoutes.js';
import pqcRoutes from './pqcRoutes.js';
import migrationRoutes from './migrationRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import reportRoutes from './reportRoutes.js';
import aiRoutes from './aiRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import * as riskController from '../controllers/riskController.js';
import * as pqcController from '../controllers/pqcController.js';
import * as scanController from '../controllers/scanController.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/assets', assetRoutes);
router.use('/scans', scanRoutes);
router.use('/risk', riskRoutes);
router.use('/pqc', pqcRoutes);
router.use('/migrations', migrationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/ai', aiRoutes);
router.use('/settings', settingsRoutes);

// Compatibility aliases for React frontend routes
router.get('/risk-analysis', authenticateJWT, riskController.getRiskAnalysis);
router.post('/simulator', authenticateJWT, riskController.simulateRisk);
router.get('/recommendations', authenticateJWT, pqcController.getRecommendations);
router.get('/migration-categories/categories', authenticateJWT, pqcController.getCategories);
router.get('/history', authenticateJWT, scanController.getHistory);

export default router;
