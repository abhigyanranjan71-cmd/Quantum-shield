import { Asset } from '../models/Asset.js';

export async function getHNDLOverview(organizationId) {
  const assets = await Asset.find({ organizationId }).lean();

  const vulnerableAssets = assets.filter(a =>
    a.currentAssessment?.isVulnerable && (a.currentAssessment?.riskScore || 0) >= 50
  );

  // Group assets into representative business threat categories
  const categoriesMap = {
    'Financial Records & Ledgers': { score: 94, urgency: 'IMMEDIATE', threat: 'Shor integer factorization', count: 0, assets: [] },
    'Customer Identity & Auth PII': { score: 91, urgency: 'IMMEDIATE', threat: 'ECC discrete log forgery', count: 0, assets: [] },
    'Payment Ingress Gateways': { score: 94, urgency: 'IMMEDIATE', threat: 'Live passive optical tap capture', count: 0, assets: [] },
    'Internal Services & Microsegments': { score: 75, urgency: 'SHORT_TERM', threat: 'Internal lateral decryption', count: 0, assets: [] },
    'Long-Term Backups & Cloud Archives': { score: 72, urgency: 'SHORT_TERM', threat: 'Cold storage harvest exfiltration', count: 0, assets: [] }
  };

  for (const asset of vulnerableAssets) {
    const nameLower = (asset.name + ' ' + (asset.description || '')).toLowerCase();
    if (nameLower.includes('financial') || nameLower.includes('ledger') || nameLower.includes('bank')) {
      categoriesMap['Financial Records & Ledgers'].count++;
      categoriesMap['Financial Records & Ledgers'].assets.push(asset.assetCode);
    } else if (nameLower.includes('customer') || nameLower.includes('identity') || nameLower.includes('auth')) {
      categoriesMap['Customer Identity & Auth PII'].count++;
      categoriesMap['Customer Identity & Auth PII'].assets.push(asset.assetCode);
    } else if (nameLower.includes('payment') || nameLower.includes('gateway') || nameLower.includes('api')) {
      categoriesMap['Payment Ingress Gateways'].count++;
      categoriesMap['Payment Ingress Gateways'].assets.push(asset.assetCode);
    } else {
      categoriesMap['Internal Services & Microsegments'].count++;
      categoriesMap['Internal Services & Microsegments'].assets.push(asset.assetCode);
    }
  }

  const categories = Object.entries(categoriesMap).map(([category, info]) => ({
    category,
    urgency: info.urgency,
    threat: info.threat,
    affectedCount: info.count,
    sampleAssets: info.assets.slice(0, 3)
  }));

  return {
    totalVulnerableAssets: vulnerableAssets.length,
    threatHorizonYears: '8-10 Years (Estimated CRQC Horizon)',
    summaryExplanation: 'Harvest Now, Decrypt Later (HNDL) is an active intelligence strategy where adversaries capture and store encrypted public communications today to decrypt them when cryptographically relevant quantum computers (CRQCs) emerge.',
    categories,
    vulnerableAssets: vulnerableAssets.map(a => ({
      id: a._id,
      assetCode: a.assetCode,
      name: a.name,
      algorithm: a.algorithm,
      sensitivity: a.sensitivity,
      confidentialityYears: a.confidentialityYears,
      exposure: a.exposure,
      riskScore: a.currentAssessment?.riskScore,
      severity: a.currentAssessment?.severity,
      hndlUrgency: a.currentAssessment?.hndlUrgency,
      whyRisky: a.currentAssessment?.aiWhyRisky
    }))
  };
}
