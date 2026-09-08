import { Asset } from '../models/Asset.js';
import { ScanResult } from '../models/ScanResult.js';
import { AuditLog } from '../models/AuditLog.js';
import { securityEngine } from './securityEngineClient.js';
import { getAssetById } from './assetService.js';

export async function triggerAssetRescan(organizationId, assetIdOrCode, user = {}) {
  const asset = await getAssetById(organizationId, assetIdOrCode);
  if (!asset) {
    const err = new Error(`Asset '${assetIdOrCode}' not found.`);
    err.statusCode = 404;
    throw err;
  }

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
  await asset.save();

  const scanResult = new ScanResult({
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
  const savedScan = await scanResult.save();

  await AuditLog.create({
    organizationId,
    userId: user.id || null,
    userEmail: user.email || 'system',
    action: 'SCAN_EXECUTED',
    targetType: 'SCAN',
    targetId: asset.assetCode,
    details: { score: riskAssessment.risk_score, severity: riskAssessment.severity }
  });

  return {
    asset,
    scanResult: savedScan,
    analysis
  };
}

export async function executeLiveTLSScan(organizationId, payload, user = {}) {
  // 1. Call Python microservice with target domain/port
  const analysis = await securityEngine.scanTLS(payload.target, {
    port: payload.port || 443,
    sensitivity: payload.sensitivity || 'High',
    confidentialityYears: payload.confidentialityYears || 10,
    exposure: payload.exposure || 'Internet-facing',
    assetCode: payload.assetCode
  });

  const telemetry = analysis.tls_telemetry;
  const assetCode = `TLS-${telemetry.host.replace(/[^a-zA-Z0-9]/g, '-').toUpperCase().slice(0, 16)}`;

  // 2. Find existing or create new Asset in inventory
  let asset = await Asset.findOne({ organizationId, assetCode });
  if (!asset) {
    asset = new Asset({
      assetCode,
      name: `Live TLS: ${telemetry.host}`,
      assetType: 'API / Web Server',
      description: `Live scanned TLS endpoint on ${telemetry.endpoint} negotiating ${telemetry.cipher_suite} over ${telemetry.tls_version}.`,
      organizationId,
      algorithm: telemetry.public_key_algo,
      normalizedAlgorithm: analysis.normalized_algorithm,
      keySize: telemetry.key_size,
      cryptoUseCase: 'key_establishment',
      sensitivity: payload.sensitivity || 'High',
      confidentialityYears: payload.confidentialityYears || 10,
      exposure: payload.exposure || 'Internet-facing',
      dependencies: [],
      scanSource: 'live_tls'
    });
  }

  const riskAssessment = analysis.risk_assessment;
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
  await asset.save();

  // 3. Record scan history entry
  const scanResult = new ScanResult({
    assetId: asset._id,
    assetCode: asset.assetCode,
    organizationId,
    scanType: 'live_tls',
    status: 'completed',
    tlsTelemetry: telemetry,
    riskAssessment,
    pqcAdvisor: analysis.pqc_advisor,
    hndlAnalysis: analysis.hndl_analysis,
    pqcReadiness: analysis.pqc_readiness,
    recommendations: analysis.recommendations,
    safeguards: analysis.safeguards,
    mlAdvisory: analysis.ml_advisory
  });
  const savedScan = await scanResult.save();

  await AuditLog.create({
    organizationId,
    userId: user.id || null,
    userEmail: user.email || 'system',
    action: 'LIVE_TLS_SCANNED',
    targetType: 'SCAN',
    targetId: telemetry.endpoint,
    details: { host: telemetry.host, cipherSuite: telemetry.cipher_suite, score: riskAssessment.risk_score }
  });

  return {
    asset,
    scanResult: savedScan,
    telemetry,
    analysis
  };
}

export async function getScanHistory(organizationId, limit = 50) {
  return ScanResult.find({ organizationId })
    .sort({ createdAt: -1 })
    .limit(Math.min(limit, 100))
    .lean();
}

export async function getScanResultById(organizationId, scanId) {
  return ScanResult.findOne({ _id: scanId, organizationId });
}
