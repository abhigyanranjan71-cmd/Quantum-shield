import { Asset } from '../models/Asset.js';
import { ScanResult } from '../models/ScanResult.js';

export async function getDashboardData(organizationId) {
  const assets = await Asset.find({ organizationId }).lean();

  const totalAssets = assets.length;
  let criticalRisks = 0;
  let highRisks = 0;
  let mediumRisks = 0;
  let lowRisks = 0;
  let quantumVulnerable = 0;
  let pqcReady = 0;
  let totalScore = 0;

  const algoCounts = {};
  const migrationStats = {
    'Not Assessed': 0,
    'At Risk': 0,
    'Migration Planned': 0,
    'In Progress': 0,
    'Migrated': 0,
    'Verified': 0
  };

  for (const asset of assets) {
    const score = asset.currentAssessment?.riskScore || 0;
    totalScore += score;

    const severity = (asset.currentAssessment?.severity || 'Low').toLowerCase();
    if (severity === 'critical') criticalRisks++;
    else if (severity === 'high') highRisks++;
    else if (severity === 'medium') mediumRisks++;
    else lowRisks++;

    if (asset.currentAssessment?.isVulnerable) {
      quantumVulnerable++;
    } else if (asset.currentAssessment?.pqcStatus === 'Ready') {
      pqcReady++;
    }

    const algo = asset.algorithm || 'Unknown';
    algoCounts[algo] = (algoCounts[algo] || 0) + 1;

    const mStatus = asset.migration?.status || 'Not Assessed';
    if (migrationStats[mStatus] !== undefined) {
      migrationStats[mStatus]++;
    }
  }

  const averageScore = totalAssets > 0 ? Math.round(totalScore / totalAssets) : 0;
  const pqcReadinessPercent = totalAssets > 0 ? Math.round((pqcReady / totalAssets) * 100) : 0;

  // Algorithm usage array sorted descending
  const algorithmUsage = Object.entries(algoCounts)
    .map(([algorithm, count]) => ({ algorithm, count }))
    .sort((a, b) => b.count - a.count);

  // Risk distribution
  const riskDistribution = [
    { level: 'critical', count: criticalRisks, label: 'Critical Risk' },
    { level: 'high', count: highRisks, label: 'High Risk' },
    { level: 'medium', count: mediumRisks, label: 'Medium Risk' },
    { level: 'low', count: lowRisks, label: 'Low Risk' }
  ];

  // Recent 6 scans
  const recentScans = await ScanResult.find({ organizationId })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  return {
    summary: {
      totalAssets,
      criticalRisks,
      highRisks,
      mediumRisks,
      lowRisks,
      quantumVulnerable,
      pqcReady,
      averageScore,
      pqcReadinessScore: pqcReadinessPercent
    },
    riskDistribution,
    algorithmUsage,
    migrationStats,
    recentScans
  };
}
