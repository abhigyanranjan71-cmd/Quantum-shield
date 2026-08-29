import { Router, Request, Response } from 'express';
import { prisma } from '../db.js';

const router = Router();

// GET /api/recommendations
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { assetId } = req.query;

    if (assetId) {
      const asset = await prisma.asset.findUnique({ where: { id: assetId as string } });
      if (asset) {
        const matched = await prisma.pQCRecommendation.findFirst({
          where: { currentAlgorithm: asset.algorithm }
        });
        if (matched) {
          res.json({ success: true, data: [matched] });
          return;
        }
      }
    }

    const recommendations = await prisma.pQCRecommendation.findMany({
      orderBy: { priority: 'asc' }
    });

    res.json({ success: true, data: recommendations });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'REC_ERROR', message: err.message || 'Failed to fetch recommendations.' }
    });
  }
});

// GET /api/migration-categories
router.get('/categories', async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await prisma.migrationCategory.findMany({
      orderBy: { progress: 'asc' }
    });
    res.json({ success: true, data: categories });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'CATEGORIES_ERROR', message: err.message || 'Failed to fetch migration categories.' }
    });
  }
});

export default router;
