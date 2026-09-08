import { Asset } from '../models/Asset.js';
import { ScanResult } from '../models/ScanResult.js';
import { AuditLog } from '../models/AuditLog.js';
import { securityEngine } from './securityEngineClient.js';

export function formatAsset(raw) {
  if (!raw) return null;
  const a = typeof raw.toObject === 'function' ? raw.toObject() : raw;
  return {
    ...a,
    id: a.assetCode || a._id?.toString(),
    type: a.assetType,
    size: a.size || '10 MB',
    keySize: a.keySize || 0,
    lifetime: `${a.confidentialityYears} years`,
    cryptoRisk: a.currentAssessment?.factorScores?.crypto || 0,
    sensitivityRisk: a.currentAssessment?.factorScores?.sensitivity || 0,
    lifetimeRisk: a.currentAssessment?.factorScores?.lifetime || 0,
    exposureRisk: a.currentAssessment?.factorScores?.exposure || 0,
    overallScore: a.currentAssessment?.riskScore || 0,
    riskScore: a.currentAssessment?.riskScore || 0,
    riskLevel: (a.currentAssessment?.severity || 'low').toLowerCase(),
    severity: a.currentAssessment?.severity || 'Low',
    pqcStatus: a.currentAssessment?.pqcStatus || 'Vulnerable',
    recommendation: a.currentAssessment?.recommendedDirection || '',
    explanation: a.currentAssessment?.aiWhyRisky || a.description || '',
    mlRiskLevel: (a.currentAssessment?.mlRiskLevel || 'low').toLowerCase(),
    mlConfidence: a.currentAssessment?.mlConfidence || 0.9,
    anomalyScore: a.currentAssessment?.anomalyScore || 0.5,
    aiWhyRisky: a.currentAssessment?.aiWhyRisky,
    aiKeyFindings: a.currentAssessment?.aiKeyFindings || []
  };
}

export async function listAssets(organizationId, query = {}) {
  const filter = { organizationId };

  if (query.search) {
    const searchRegex = new RegExp(query.search.trim(), 'i');
    filter.$or = [
      { name: searchRegex },
      { assetCode: searchRegex },
      { algorithm: searchRegex },
      { description: searchRegex }
    ];
  }

  if (query.riskLevel && query.riskLevel.toLowerCase() !== 'all') {
    filter['currentAssessment.severity'] = new RegExp(`^${query.riskLevel}$`, 'i');
  }

  if (query.algorithm && query.algorithm.toLowerCase() !== 'all') {
    filter.algorithm = new RegExp(query.algorithm, 'i');
  }

  if (query.sensitivity && query.sensitivity.toLowerCase() !== 'all') {
    filter.sensitivity = query.sensitivity;
  }

  if (query.exposure && query.exposure.toLowerCase() !== 'all') {
    filter.exposure = new RegExp(query.exposure, 'i');
  }

  if (query.migrationStatus && query.migrationStatus.toLowerCase() !== 'all') {
    filter['migration.status'] = query.migrationStatus;
  }

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 50));
  const skip = (page - 1) * limit;

  // Sorting logic (default: descending riskScore)
  const sort = {};
  if (query.sort === 'name') {
    sort.name = query.dir === 'desc' ? -1 : 1;
  } else if (query.sort === 'algorithm') {
    sort.algorithm = query.dir === 'desc' ? -1 : 1;
  } else {
    sort['currentAssessment.riskScore'] = query.dir === 'asc' ? 1 : -1;
  }

  const [assets, total] = await Promise.all([
    Asset.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Asset.countDocuments(filter)
  ]);

  return {
    assets: assets.map(formatAsset),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getAssetById(organizationId, idOrCode) {
  const query = { organizationId };
  if (idOrCode.match(/^[0-9a-fA-F]{24}$/)) {
    query._id = idOrCode;
  } else {
    query.assetCode = idOrCode;
  }
  const asset = await Asset.findOne(query);
  return formatAsset(asset);
}

export async function createAndAnalyzeAsset(organizationId, payload, user = {}) {
  // Generate assetCode if not provided
  const assetCode = payload.assetCode || `A-${Date.now().toString(36).toUpperCase().slice(-4)}`;

  // 1. Invoke Python Security Engine for deterministic cryptographic analysis
  const analysis = await securityEngine.analyzeAsset({
    ...payload,
    assetCode
  });

  const riskAssessment = analysis.risk_assessment;
  const pqcAdvisor = analysis.pqc_advisor;
  const hndl = analysis.hndl_analysis;
  const pqcStatus = analysis.pqc_readiness;
  const explanation = analysis.explainability;

  // 2. Build Asset document
  const asset = new Asset({
    assetCode,
    name: payload.name,
    assetType: payload.assetType || 'Application',
    description: payload.description || '',
    organizationId,
    algorithm: payload.algorithm,
    normalizedAlgorithm: analysis.normalized_algorithm,
    keySize: payload.keySize || analysis.key_size || null,
    cryptoUseCase: payload.cryptoUseCase || 'key_establishment',
    sensitivity: payload.sensitivity,
    confidentialityYears: payload.confidentialityYears || 10,
    exposure: payload.exposure || 'Internal',
    dependencies: payload.dependencies || [],
    scanSource: payload.scanSource || 'manual',
    lastScannedAt: new Date(),
    currentAssessment: {
      riskScore: riskAssessment.risk_score,
      rawScore: riskAssessment.raw_score,
      severity: riskAssessment.severity,
      pqcStatus: riskAssessment.pqc_status,
      isVulnerable: riskAssessment.is_vulnerable,
      factorScores: riskAssessment.factor_scores,
      recommendedDirection: pqcAdvisor.recommended_direction,
      hndlUrgency: hndl.urgency_tier,
      hndlScore: hndl.score,
      anomalyScore: Number((hndl.score / 100).toFixed(2)),
      mlRiskLevel: analysis.ml_advisory?.ml_risk_prediction?.ml_risk_category || riskAssessment.severity,
      mlConfidence: analysis.ml_advisory?.ml_risk_prediction?.ml_confidence || 0.90,
      aiWhyRisky: hndl.explanation,
      aiKeyFindings: explanation?.risk_factors?.map(f => `${f.factor}: ${f.detail}`) || [],
      evidenceLedger: riskAssessment.evidence_ledger,
      calculatedAt: new Date()
    },
    migration: {
      status: riskAssessment.is_vulnerable ? 'At Risk' : 'Not Assessed',
      priority: riskAssessment.severity,
      targetAlgorithm: pqcStatus.target_algorithm || 'ML-KEM-768',
      owner: 'Unassigned'
    }
  });

  const savedAsset = await asset.save();

  // 3. Record full scan result entry
  const scanResult = new ScanResult({
    assetId: savedAsset._id,
    assetCode: savedAsset.assetCode,
    organizationId,
    scanType: payload.scanSource === 'live_tls' ? 'live_tls' : 'interactive',
    status: 'completed',
    tlsTelemetry: payload.tlsTelemetry || null,
    riskAssessment,
    pqcAdvisor,
    hndlAnalysis: hndl,
    pqcReadiness: pqcStatus,
    recommendations: analysis.recommendations,
    safeguards: analysis.safeguards,
    mlAdvisory: analysis.ml_advisory
  });
  await scanResult.save();

  // 4. Record audit log
  await AuditLog.create({
    organizationId,
    userId: user.id || null,
    userEmail: user.email || 'system',
    action: 'ASSET_CREATED',
    targetType: 'ASSET',
    targetId: savedAsset.assetCode,
    details: { name: savedAsset.name, score: riskAssessment.risk_score }
  });

  return savedAsset;
}

export async function updateAsset(organizationId, idOrCode, updateData, user = {}) {
  const asset = await getAssetById(organizationId, idOrCode);
  if (!asset) {
    return null;
  }

  const cryptoFieldsChanged = [
    'algorithm', 'keySize', 'cryptoUseCase', 'sensitivity',
    'confidentialityYears', 'exposure', 'dependencies'
  ].some(k => updateData[k] !== undefined && updateData[k] !== asset[k]);

  // Apply basic updates
  Object.assign(asset, updateData);

  // If cryptographic parameters changed, re-run analysis
  if (cryptoFieldsChanged) {
    const analysis = await securityEngine.analyzeAsset({
      assetCode: asset.assetCode,
      name: asset.name,
      assetType: asset.assetType,
      algorithm: asset.algorithm,
      keySize: asset.keySize,
      cryptoUseCase: asset.cryptoUseCase,
      sensitivity: asset.sensitivity,
      confidentialityYears: asset.confidentialityYears,
      exposure: asset.exposure,
      dependencies: asset.dependencies,
      description: asset.description
    });

    const riskAssessment = analysis.risk_assessment;
    asset.normalizedAlgorithm = analysis.normalized_algorithm;
    asset.currentAssessment = {
      riskScore: riskAssessment.risk_score,
      rawScore: riskAssessment.raw_score,
      severity: riskAssessment.severity,
      pqcStatus: riskAssessment.pqc_status,
      isVulnerable: riskAssessment.is_vulnerable,
      factorScores: riskAssessment.factor_scores,
      recommendedDirection: analysis.pqc_advisor.recommended_direction,
      hndlUrgency: analysis.hndl_analysis.urgency_tier,
      hndlScore: analysis.hndl_analysis.score,
      anomalyScore: Number((analysis.hndl_analysis.score / 100).toFixed(2)),
      mlRiskLevel: analysis.ml_advisory?.ml_risk_prediction?.ml_risk_category || riskAssessment.severity,
      mlConfidence: analysis.ml_advisory?.ml_risk_prediction?.ml_confidence || 0.90,
      aiWhyRisky: analysis.hndl_analysis.explanation,
      aiKeyFindings: analysis.explainability?.risk_factors?.map(f => `${f.factor}: ${f.detail}`) || [],
      evidenceLedger: riskAssessment.evidence_ledger,
      calculatedAt: new Date()
    };
    asset.lastScannedAt = new Date();

    // Record scan result
    await ScanResult.create({
      assetId: asset._id,
      assetCode: asset.assetCode,
      organizationId,
      scanType: 'interactive',
      status: 'completed',
      riskAssessment,
      pqcAdvisor: analysis.pqc_advisor,
      hndlAnalysis: analysis.hndl_analysis,
      pqcReadiness: analysis.pqc_readiness,
      recommendations: analysis.recommendations,
      safeguards: analysis.safeguards,
      mlAdvisory: analysis.ml_advisory
    });
  }

  const updated = await asset.save();

  await AuditLog.create({
    organizationId,
    userId: user.id || null,
    userEmail: user.email || 'system',
    action: 'ASSET_UPDATED',
    targetType: 'ASSET',
    targetId: asset.assetCode,
    details: { changedFields: Object.keys(updateData) }
  });

  return updated;
}

export async function deleteAsset(organizationId, idOrCode, user = {}) {
  const asset = await getAssetById(organizationId, idOrCode);
  if (!asset) {
    return false;
  }

  await Asset.deleteOne({ _id: asset._id });
  await ScanResult.deleteMany({ assetId: asset._id });

  await AuditLog.create({
    organizationId,
    userId: user.id || null,
    userEmail: user.email || 'system',
    action: 'ASSET_DELETED',
    targetType: 'ASSET',
    targetId: asset.assetCode,
    details: { name: asset.name }
  });

  return true;
}
