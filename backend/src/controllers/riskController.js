import * as hndlService from '../services/hndlService.js';
import * as dashboardService from '../services/dashboardService.js';
import * as assetService from '../services/assetService.js';
import { securityEngine } from '../services/securityEngineClient.js';

export async function getRiskOverview(req, res, next) {
  try {
    const dashboard = await dashboardService.getDashboardData(req.user.organizationId);
    res.status(200).json({
      success: true,
      data: {
        summary: dashboard.summary,
        riskDistribution: dashboard.riskDistribution,
        algorithmUsage: dashboard.algorithmUsage
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getHNDLAnalysis(req, res, next) {
  try {
    const data = await hndlService.getHNDLOverview(req.user.organizationId);
    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getRiskAnalysis(req, res, next) {
  try {
    const orgId = req.user.organizationId;
    const [assetsResult, dashboardData] = await Promise.all([
      assetService.listAssets(orgId, {}),
      dashboardService.getDashboardData(orgId)
    ]);
    res.status(200).json({
      success: true,
      data: {
        assets: assetsResult.assets,
        distribution: dashboardData.riskDistribution
      }
    });
  } catch (error) {
    next(error);
  }
}

function parseLifetimeYears(lifetime) {
  if (typeof lifetime === 'number') return lifetime;
  if (!lifetime) return 10;
  const str = String(lifetime).toUpperCase();
  if (str.includes('1') && !str.includes('10')) return 1;
  if (str.includes('5')) return 5;
  if (str.includes('10')) return 10;
  if (str.includes('20')) return 20;
  if (str.includes('30')) return 30;
  if (str.includes('INDEFINITE') || str.includes('LONG')) return 50;
  const match = str.match(/\d+/);
  return match ? parseInt(match[0], 10) : 10;
}

function parseSensitivity(s) {
  if (!s) return 'High';
  const str = String(s).toUpperCase();
  if (str === 'CRITICAL') return 'Critical';
  if (str === 'HIGH') return 'High';
  if (str === 'MEDIUM') return 'Medium';
  if (str === 'LOW') return 'Low';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function parseExposure(e) {
  if (!e) return 'Internal';
  const str = String(e).toUpperCase();
  if (str.includes('INTERNET')) return 'Internet-facing';
  if (str.includes('PARTNER') || str.includes('CLOUD')) return 'Partner';
  return 'Internal';
}

export async function simulateRisk(req, res, next) {
  try {
    const { algorithm = 'RSA-2048', keySize = 2048, sensitivity, lifetime, exposure } = req.body;
    const confidentialityYears = parseLifetimeYears(lifetime);
    const parsedSens = parseSensitivity(sensitivity);
    const parsedExp = parseExposure(exposure);

    const isAsymmetric = algorithm.toUpperCase().includes('RSA') || algorithm.toUpperCase().includes('ECC') || algorithm.toUpperCase().includes('ECDSA') || algorithm.toUpperCase().includes('DH');

    let analysis;
    try {
      analysis = await securityEngine.analyzeAsset({
        assetCode: 'SIM-PROJECTION',
        name: `Simulation: ${algorithm}`,
        assetType: 'Cryptographic Channel',
        algorithm,
        keySize: Number(keySize) || 2048,
        cryptoUseCase: isAsymmetric ? 'key_establishment' : 'data_at_rest',
        sensitivity: parsedSens,
        confidentialityYears,
        exposure: parsedExp
      });
    } catch (engineErr) {
      console.warn('Security engine simulation fallback:', engineErr.message);
    }

    const currentScore = analysis?.risk_assessment?.risk_score ?? (isAsymmetric ? 88 : 45);
    const currentSeverity = analysis?.risk_assessment?.severity?.toLowerCase() ?? (isAsymmetric ? 'critical' : 'medium');
    const futureScore = Math.min(100, Math.round(currentScore * 1.15 + (confidentialityYears > 10 ? 10 : 0)));
    const futureRisk = futureScore >= 75 ? 'critical' : (futureScore >= 50 ? 'high' : 'medium');
    const urgency = isAsymmetric ? 'immediate' : (currentScore >= 60 ? 'high' : 'moderate');

    const timelineEvents = [
      {
        label: '2026 (Today)',
        description: `Encrypted traffic using ${algorithm} is subject to passive adversarial surveillance and intercept-now storage.`,
        type: 'current'
      },
      {
        label: '2029 (Harvest Risk Horizon)',
        description: 'Adversarial data lakes accumulate encrypted records waiting for cryptanalytic quantum availability.',
        type: 'warning'
      },
      {
        label: '2033 (CRQC Threshold)',
        description: isAsymmetric
          ? "Shor's algorithm on a Cryptanalytically Relevant Quantum Computer compromises prime factorization and discrete log keys."
          : "Grover's algorithm halves effective symmetric key length; 128-bit keys become computationally vulnerable.",
        type: 'danger'
      }
    ];

    const factors = analysis?.explainability?.risk_factors?.map(f => `${f.factor}: ${f.detail}`) || [
      `${algorithm} algorithm vulnerability profile`,
      `Confidentiality requirement of ${confidentialityYears} years`,
      `Exposure level (${parsedExp}) interception risk`
    ];

    const explanation = analysis?.hndl_analysis?.explanation || (
      isAsymmetric
        ? `Migrate to NIST PQC standards (FIPS 203 ML-KEM or hybrid schemes) immediately to defeat Harvest Now, Decrypt Later threats.`
        : `Upgrade key sizes to AES-256 to maintain 128 bits of post-quantum security against Grover's quadratic search algorithm.`
    );

    res.status(200).json({
      success: true,
      data: {
        currentRisk: currentSeverity,
        futureRiskClassification: futureRisk,
        migrationPriority: urgency,
        currentScore,
        futureScore,
        factors,
        timelineEvents,
        explanation
      }
    });
  } catch (error) {
    next(error);
  }
}
