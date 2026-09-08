import mongoose from 'mongoose';

const scanResultSchema = new mongoose.Schema({
  assetId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    index: true
  },
  assetCode: {
    type: String,
    required: true,
    index: true
  },
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  scanType: {
    type: String,
    enum: ['interactive', 'live_tls', 'batch_seed', 'preset'],
    default: 'interactive',
    index: true
  },
  status: {
    type: String,
    enum: ['completed', 'failed'],
    default: 'completed'
  },

  // Live TLS Network Telemetry (extracted by Python ssl/socket interrogator)
  tlsTelemetry: {
    endpoint: String,
    host: String,
    port: Number,
    tlsVersion: String,
    cipherSuite: String,
    publicKeyAlgo: String,
    keySize: Number,
    issuer: String,
    subject: String,
    expires: String,
    isPfsSupported: Boolean,
    subjectAltNames: [String]
  },

  // Full Assessment Evidence Ledger from Python Security Engine
  riskAssessment: {
    riskScore: Number,
    rawScore: Number,
    severity: String,
    isVulnerable: Boolean,
    factorScores: mongoose.Schema.Types.Mixed,
    evidenceLedger: mongoose.Schema.Types.Mixed
  },

  pqcAdvisor: mongoose.Schema.Types.Mixed,
  hndlAnalysis: mongoose.Schema.Types.Mixed,
  pqcReadiness: mongoose.Schema.Types.Mixed,
  recommendations: [mongoose.Schema.Types.Mixed],
  safeguards: mongoose.Schema.Types.Mixed,
  mlAdvisory: mongoose.Schema.Types.Mixed,

  errorMessage: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

scanResultSchema.index({ organizationId: 1, createdAt: -1 });

export const ScanResult = mongoose.model('ScanResult', scanResultSchema);
