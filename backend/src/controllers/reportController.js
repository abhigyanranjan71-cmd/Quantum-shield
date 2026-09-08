import { Asset } from '../models/Asset.js';
import { Organization } from '../models/Organization.js';
import * as dashboardService from '../services/dashboardService.js';
import * as hndlService from '../services/hndlService.js';

export async function getExecutiveReport(req, res, next) {
  try {
    const org = await Organization.findById(req.user.organizationId);
    const dashboard = await dashboardService.getDashboardData(req.user.organizationId);
    const hndl = await hndlService.getHNDLOverview(req.user.organizationId);
    const topVulnerable = await Asset.find({ organizationId: req.user.organizationId })
      .sort({ 'currentAssessment.riskScore': -1 })
      .limit(5)
      .lean();

    res.status(200).json({
      success: true,
      data: {
        title: 'Executive Post-Quantum Cryptographic (PQC) Risk Assessment',
        organization: org ? org.name : 'Enterprise Organization',
        industry: org ? org.industry : 'Technology',
        generatedAt: new Date().toISOString(),
        summary: dashboard.summary,
        riskDistribution: dashboard.riskDistribution,
        algorithmUsage: dashboard.algorithmUsage,
        hndlSummary: {
          threatHorizon: hndl.threatHorizonYears,
          totalVulnerable: hndl.totalVulnerableAssets,
          categories: hndl.categories
        },
        topVulnerableSystems: topVulnerable.map(a => ({
          assetCode: a.assetCode,
          name: a.name,
          algorithm: a.algorithm,
          riskScore: a.currentAssessment?.riskScore,
          severity: a.currentAssessment?.severity,
          recommendedDirection: a.currentAssessment?.recommendedDirection
        })),
        complianceStandards: [
          'NIST FIPS 203 (ML-KEM)',
          'NIST FIPS 204 (ML-DSA)',
          'NIST FIPS 205 (SLH-DSA)',
          'NSA Commercial National Security Algorithm Suite 2.0 (CNSA 2.0)'
        ]
      }
    });
  } catch (error) {
    next(error);
  }
}
