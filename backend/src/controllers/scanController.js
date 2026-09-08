import { z } from 'zod';
import * as scanService from '../services/scanService.js';

export const liveScanSchema = z.object({
  target: z.string().min(1, 'Target domain or host is required'),
  port: z.number().int().min(1).max(65535).default(443),
  sensitivity: z.enum(['Critical', 'High', 'Medium', 'Low']).default('High'),
  confidentialityYears: z.number().min(0).default(10),
  exposure: z.enum(['Internet-facing', 'Partner', 'Internal']).default('Internet-facing'),
  assetCode: z.string().optional()
});

export async function rescanAsset(req, res, next) {
  try {
    const result = await scanService.triggerAssetRescan(
      req.user.organizationId,
      req.params.id,
      req.user
    );
    res.status(200).json({
      success: true,
      message: `Asset '${req.params.id}' rescanned successfully.`,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function liveTLSScan(req, res, next) {
  try {
    const result = await scanService.executeLiveTLSScan(
      req.user.organizationId,
      req.body,
      req.user
    );
    res.status(200).json({
      success: true,
      message: `Live TLS scan against '${req.body.target}' completed.`,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req, res, next) {
  try {
    const limit = parseInt(req.query.limit, 10) || 50;
    const history = await scanService.getScanHistory(req.user.organizationId, limit);
    const formatted = history.map(h => ({
      id: h._id.toString(),
      date: h.createdAt ? new Date(h.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      assetId: h.assetCode || (h.assetId ? h.assetId.toString() : 'unknown'),
      assetName: h.tlsTelemetry?.host ? `Live TLS: ${h.tlsTelemetry.host}` : (h.assetCode || 'Asset Scan'),
      algorithm: h.tlsTelemetry?.public_key_algo || 'RSA-2048',
      riskLevel: (h.riskAssessment?.severity || 'medium').toLowerCase(),
      score: h.riskAssessment?.risk_score || 50,
      status: h.status === 'completed' ? 'completed' : (h.status === 'failed' ? 'failed' : 'in_progress')
    }));
    res.status(200).json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
}

export async function getScanDetails(req, res, next) {
  try {
    const scan = await scanService.getScanResultById(req.user.organizationId, req.params.scanId);
    if (!scan) {
      return res.status(404).json({
        success: false,
        error: `Scan record '${req.params.scanId}' not found.`
      });
    }
    res.status(200).json({
      success: true,
      data: scan
    });
  } catch (error) {
    next(error);
  }
}
