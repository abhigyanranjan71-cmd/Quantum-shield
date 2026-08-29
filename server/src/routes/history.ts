import { Router, Response } from 'express';
import { prisma } from '../db.js';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();

async function getOrgId(req: AuthRequest): Promise<string> {
  if (req.user?.organizationId) return req.user.organizationId;
  const firstOrg = await prisma.organization.findFirst();
  return firstOrg ? firstOrg.id : 'default-org';
}

// GET /api/history
router.get('/', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const orgId = await getOrgId(req);
    const { riskLevel, status, search } = req.query;

    const where: any = { organizationId: orgId };

    if (riskLevel && riskLevel !== 'ALL' && riskLevel !== 'all') {
      where.riskLevel = (riskLevel as string).toLowerCase();
    }
    if (status && status !== 'ALL' && status !== 'all') {
      where.status = status as string;
    }
    if (search) {
      where.assetName = { contains: search as string };
    }

    const history = await prisma.scanHistory.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    // Map date field to ISO string format matching frontend
    const formatted = history.map(h => ({
      id: h.id,
      date: h.createdAt.toISOString(),
      assetId: h.assetId || h.id,
      assetName: h.assetName,
      algorithm: h.algorithm,
      riskLevel: h.riskLevel,
      score: h.score,
      status: h.status
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'HISTORY_ERROR', message: err.message || 'Failed to fetch scan history.' }
    });
  }
});

export default router;
