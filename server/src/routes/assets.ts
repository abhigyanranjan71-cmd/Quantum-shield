import { Router, Response } from 'express';
import { prisma } from '../db.js';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';
import { calculateDeterministicRisk } from '../engine/riskEngine.js';
import { calculateMLRiskSignal } from '../engine/mlEngine.js';
import { generateAIInsights } from '../engine/geminiEngine.js';

const router = Router();

async function getOrgId(req: AuthRequest): Promise<string> {
  if (req.user?.organizationId) return req.user.organizationId;
  const firstOrg = await prisma.organization.findFirst();
  return firstOrg ? firstOrg.id : 'default-org';
}

// GET /api/assets
router.get('/', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const orgId = await getOrgId(req);
    const {
      search,
      riskLevel,
      algorithm,
      sensitivity,
      exposure,
      sort = 'score',
      dir = 'desc'
    } = req.query;

    const where: any = { organizationId: orgId };

    if (riskLevel && riskLevel !== 'all' && riskLevel !== 'ALL') {
      where.riskLevel = (riskLevel as string).toLowerCase();
    }
    if (algorithm && algorithm !== 'all' && algorithm !== 'ALL') {
      where.algorithm = algorithm as string;
    }
    if (sensitivity && sensitivity !== 'all' && sensitivity !== 'ALL') {
      where.sensitivity = (sensitivity as string).toLowerCase();
    }
    if (exposure && exposure !== 'all' && exposure !== 'ALL') {
      where.exposure = (exposure as string).toLowerCase();
    }
    if (search) {
      where.name = { contains: search as string };
    }

    const orderBy: any = {};
    if (sort === 'score' || sort === 'overallScore') {
      orderBy.overallScore = dir === 'asc' ? 'asc' : 'desc';
    } else if (sort === 'name') {
      orderBy.name = dir === 'asc' ? 'asc' : 'desc';
    } else if (sort === 'date' || sort === 'createdAt') {
      orderBy.createdAt = dir === 'asc' ? 'asc' : 'desc';
    } else {
      orderBy.overallScore = 'desc';
    }

    const assets = await prisma.asset.findMany({
      where,
      orderBy
    });

    res.json({ success: true, data: assets });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ASSETS_FETCH_ERROR', message: err.message || 'Failed to fetch assets.' }
    });
  }
});

// GET /api/assets/:id
router.get('/:id', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const asset = await prisma.asset.findUnique({
      where: { id }
    });

    if (!asset) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Asset not found.' }
      });
      return;
    }

    res.json({ success: true, data: asset });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'ASSET_FETCH_ERROR', message: err.message || 'Failed to fetch asset.' }
    });
  }
});

// GET /api/assets/:id/risk
router.get('/:id/risk', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const asset = await prisma.asset.findUnique({ where: { id } });

    if (!asset) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Asset not found.' }
      });
      return;
    }

    res.json({
      success: true,
      data: {
        cryptoRisk: asset.cryptoRisk,
        sensitivityRisk: asset.sensitivityRisk,
        lifetimeRisk: asset.lifetimeRisk,
        exposureRisk: asset.exposureRisk,
        overallScore: asset.overallScore,
        riskLevel: asset.riskLevel,
        mlRiskLevel: asset.mlRiskLevel,
        mlConfidence: asset.mlConfidence,
        anomalyScore: asset.anomalyScore
      }
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'RISK_FETCH_ERROR', message: err.message || 'Failed to fetch asset risk.' }
    });
  }
});

// GET /api/assets/:id/recommendations
router.get('/:id/recommendations', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const asset = await prisma.asset.findUnique({ where: { id } });

    if (!asset) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Asset not found.' }
      });
      return;
    }

    // Match appropriate recommendation based on asset algorithm
    let matchedRec = await prisma.pQCRecommendation.findFirst({
      where: { currentAlgorithm: asset.algorithm }
    });

    if (!matchedRec) {
      matchedRec = await prisma.pQCRecommendation.findFirst();
    }

    res.json({
      success: true,
      data: matchedRec ? [matchedRec] : []
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'REC_FETCH_ERROR', message: err.message || 'Failed to fetch asset recommendations.' }
    });
  }
});

// POST /api/assets/analyze (and POST /api/assets)
const analyzeHandler = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const orgId = await getOrgId(req);
    const {
      name,
      type = 'database',
      size = '500MB',
      algorithm = 'RSA-2048',
      keySize = 2048,
      sensitivity = 'high',
      lifetime = '10-20 years',
      exposure = 'internal'
    } = req.body;

    if (!name) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Asset Name is required.' }
      });
      return;
    }

    const inputData = {
      algorithm,
      keySize: Number(keySize) || 2048,
      sensitivity,
      lifetime,
      exposure
    };

    // 1. Calculate Rule-Based Risk
    const deterministicRisk = calculateDeterministicRisk(inputData);

    // 2. Run Machine Learning Signal & Anomaly Scorer
    const mlSignal = calculateMLRiskSignal(inputData);

    // 3. Generate Gemini AI Threat Intelligence Insights (with zero-downtime fallback)
    const aiInsights = await generateAIInsights(inputData, deterministicRisk);

    const assetId = `asset-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // 4. Persist Asset to Database
    const newAsset = await prisma.asset.create({
      data: {
        id: assetId,
        name,
        type,
        size,
        algorithm,
        keySize: Number(keySize) || 2048,
        sensitivity,
        lifetime,
        exposure,
        cryptoRisk: deterministicRisk.cryptoRisk,
        sensitivityRisk: deterministicRisk.sensitivityRisk,
        lifetimeRisk: deterministicRisk.lifetimeRisk,
        exposureRisk: deterministicRisk.exposureRisk,
        overallScore: deterministicRisk.overallScore,
        riskLevel: deterministicRisk.riskLevel,
        recommendation: (aiInsights.recommendedActions && aiInsights.recommendedActions[0]) || deterministicRisk.recommendation,
        explanation: aiInsights.whyRisky || deterministicRisk.explanation,
        mlRiskLevel: mlSignal.mlRiskLevel,
        mlConfidence: mlSignal.mlConfidence,
        anomalyScore: mlSignal.anomalyScore,
        mlFeatures: JSON.stringify(mlSignal.contributingFeatures),
        aiSummary: aiInsights.summary,
        aiWhyRisky: aiInsights.whyRisky,
        aiKeyFindings: JSON.stringify(aiInsights.keyFindings),
        organizationId: orgId
      }
    });

    // 5. Record in Scan History
    await prisma.scanHistory.create({
      data: {
        assetId: newAsset.id,
        assetName: newAsset.name,
        algorithm: newAsset.algorithm,
        riskLevel: newAsset.riskLevel,
        score: newAsset.overallScore,
        status: 'completed',
        organizationId: orgId
      }
    });

    res.json({
      success: true,
      data: {
        ...newAsset,
        preventionStrategies: aiInsights.preventionStrategies
      }
    });
  } catch (err: any) {
    console.error('Analyze asset error:', err);
    res.status(500).json({
      success: false,
      error: { code: 'ANALYSIS_ERROR', message: err.message || 'Failed to analyze asset.' }
    });
  }
};

router.post('/analyze', optionalAuth, analyzeHandler);
router.post('/', optionalAuth, analyzeHandler);
router.post('/:id/analyze', optionalAuth, analyzeHandler);

export default router;
