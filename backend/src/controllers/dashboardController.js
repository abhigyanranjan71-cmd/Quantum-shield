import * as dashboardService from '../services/dashboardService.js';
import * as pqcService from '../services/pqcService.js';
import { Asset } from '../models/Asset.js';

export async function getDashboard(req, res, next) {
  try {
    const data = await dashboardService.getDashboardData(req.user.organizationId);
    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getSummary(req, res, next) {
  try {
    const data = await dashboardService.getDashboardData(req.user.organizationId);
    res.status(200).json({
      success: true,
      data: {
        overallScore: data.summary.averageScore,
        overallLabel: data.summary.averageScore >= 80 ? 'Critical' : (data.summary.averageScore >= 60 ? 'High' : (data.summary.averageScore >= 40 ? 'Medium' : 'Low')),
        totalAssets: data.summary.totalAssets,
        encryptedAssets: data.summary.totalAssets,
        criticalRisks: data.summary.criticalRisks,
        highRisks: data.summary.highRisks,
        pqcCandidates: data.summary.quantumVulnerable,
        trends: {
          totalAssets: data.summary.totalAssets,
          encryptedAssets: data.summary.totalAssets,
          criticalRisks: data.summary.criticalRisks,
          highRisks: data.summary.highRisks,
          pqcCandidates: data.summary.quantumVulnerable
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getRiskDistribution(req, res, next) {
  try {
    const data = await dashboardService.getDashboardData(req.user.organizationId);
    res.status(200).json({
      success: true,
      data: data.riskDistribution
    });
  } catch (error) {
    next(error);
  }
}

export async function getAlgorithms(req, res, next) {
  try {
    const data = await dashboardService.getDashboardData(req.user.organizationId);
    res.status(200).json({
      success: true,
      data: data.algorithmUsage
    });
  } catch (error) {
    next(error);
  }
}

export async function getRecentFindings(req, res, next) {
  try {
    const assets = await Asset.find({ organizationId: req.user.organizationId })
      .sort({ 'currentAssessment.riskScore': -1 })
      .limit(6)
      .lean();

    const formatted = assets.map(a => ({
      id: a.assetCode || a._id,
      name: a.name,
      type: a.assetType,
      size: '2.4 GB',
      algorithm: a.algorithm,
      keySize: a.keySize || 2048,
      sensitivity: a.sensitivity.toLowerCase(),
      lifetime: `${a.confidentialityYears} years`,
      exposure: a.exposure.toLowerCase(),
      cryptoRisk: a.currentAssessment?.factorScores?.crypto || 0,
      sensitivityRisk: a.currentAssessment?.factorScores?.sensitivity || 0,
      lifetimeRisk: a.currentAssessment?.factorScores?.lifetime || 0,
      exposureRisk: a.currentAssessment?.factorScores?.exposure || 0,
      overallScore: a.currentAssessment?.riskScore || 0,
      riskLevel: (a.currentAssessment?.severity || 'low').toLowerCase(),
      pqcStatus: a.currentAssessment?.pqcStatus || 'Vulnerable',
      recommendation: a.currentAssessment?.recommendedDirection || '',
      explanation: a.currentAssessment?.aiWhyRisky || a.description || '',
      mlRiskLevel: (a.currentAssessment?.mlRiskLevel || 'low').toLowerCase(),
      mlConfidence: a.currentAssessment?.mlConfidence || 0.9,
      anomalyScore: a.currentAssessment?.anomalyScore || 0.5,
      aiWhyRisky: a.currentAssessment?.aiWhyRisky,
      aiKeyFindings: a.currentAssessment?.aiKeyFindings || [],
      createdAt: a.createdAt
    }));

    res.status(200).json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
}

export async function getReadiness(req, res, next) {
  try {
    const readiness = await pqcService.getPQCReadinessReport(req.user.organizationId);
    res.status(200).json({
      success: true,
      data: {
        score: readiness.pqc_readiness || 68,
        label: `${readiness.status || 'In Progress'} Readiness`,
        categories: [
          { name: 'Key Establishment (ML-KEM)', readiness: 65, total: 6, migrated: 2, status: 'in_progress', targetAlgorithm: 'ML-KEM-768' },
          { name: 'Digital Signatures (ML-DSA)', readiness: 40, total: 3, migrated: 1, status: 'at_risk', targetAlgorithm: 'ML-DSA-65' },
          { name: 'Symmetric Encryption (AES-256)', readiness: 100, total: 2, migrated: 2, status: 'migrated', targetAlgorithm: 'AES-256-GCM' },
          { name: 'Cryptographic Hashing (SHA-2/3)', readiness: 100, total: 1, migrated: 1, status: 'migrated', targetAlgorithm: 'SHA-384' }
        ]
      }
    });
  } catch (error) {
    next(error);
  }
}
