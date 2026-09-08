import mongoose from 'mongoose';

const factorScoresSchema = new mongoose.Schema({
  crypto: { type: Number, default: 0 },
  sensitivity: { type: Number, default: 0 },
  lifetime: { type: Number, default: 0 },
  exposure: { type: Number, default: 0 },
  blastRadius: { type: Number, default: 0 }
}, { _id: false });

const currentAssessmentSchema = new mongoose.Schema({
  riskScore: { type: Number, min: 0, max: 100, index: true },
  rawScore: { type: Number },
  severity: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], index: true },
  pqcStatus: { type: String, enum: ['Vulnerable', 'Weakened', 'Ready'], index: true },
  isVulnerable: { type: Boolean, default: false },
  factorScores: { type: factorScoresSchema, default: () => ({}) },
  recommendedDirection: { type: String },
  hndlUrgency: { type: String, enum: ['IMMEDIATE', 'SHORT_TERM', 'MEDIUM_TERM', 'LONG_TERM', null] },
  hndlScore: { type: Number },
  anomalyScore: { type: Number },
  mlRiskLevel: { type: String },
  mlConfidence: { type: Number },
  aiWhyRisky: { type: String },
  aiKeyFindings: [{ type: String }],
  evidenceLedger: { type: mongoose.Schema.Types.Mixed },
  calculatedAt: { type: Date, default: Date.now }
}, { _id: false });

const migrationTrackingSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['Not Assessed', 'At Risk', 'Migration Planned', 'In Progress', 'Migrated', 'Verified'],
    default: 'Not Assessed',
    index: true
  },
  priority: {
    type: String,
    enum: ['Critical', 'High', 'Medium', 'Low', 'Immediate', 'Moderate', null],
    default: null
  },
  targetAlgorithm: { type: String },
  owner: { type: String, default: 'Unassigned' },
  targetDate: { type: Date, default: null },
  completedDate: { type: Date, default: null },
  notes: { type: String, default: '' }
}, { _id: false });

const assetSchema = new mongoose.Schema({
  assetCode: {
    type: String,
    required: [true, 'Asset code is required'],
    trim: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Asset name is required'],
    trim: true,
    index: true
  },
  assetType: {
    type: String,
    default: 'Application',
    index: true
  },
  description: {
    type: String,
    default: ''
  },
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  // Cryptographic Specification
  algorithm: {
    type: String,
    required: [true, 'Algorithm is required'],
    trim: true,
    index: true
  },
  normalizedAlgorithm: {
    type: String,
    trim: true
  },
  keySize: {
    type: Number,
    default: null
  },
  cryptoUseCase: {
    type: String,
    enum: ['key_establishment', 'digital_signature', 'symmetric_encryption', 'hashing', 'unknown'],
    default: 'key_establishment',
    index: true
  },
  sensitivity: {
    type: String,
    enum: ['Critical', 'High', 'Medium', 'Low'],
    required: true,
    index: true
  },
  confidentialityYears: {
    type: Number,
    required: true,
    min: 0,
    default: 10
  },
  exposure: {
    type: String,
    enum: ['Internet-facing', 'Partner', 'Internal'],
    required: true,
    index: true
  },
  dependencies: [{
    type: String,
    trim: true
  }],

  // Current Risk Assessment & Migration State (Embedded for optimal query performance)
  currentAssessment: {
    type: currentAssessmentSchema,
    default: () => ({})
  },
  migration: {
    type: migrationTrackingSchema,
    default: () => ({})
  },

  scanSource: {
    type: String,
    enum: ['manual', 'live_tls', 'csv_import', 'preset'],
    default: 'manual'
  },
  lastScannedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound indexes for frequent dashboard & inventory filtering queries
assetSchema.index({ organizationId: 1, 'currentAssessment.severity': 1 });
assetSchema.index({ organizationId: 1, 'migration.status': 1 });
assetSchema.index({ organizationId: 1, algorithm: 1 });
assetSchema.index({ organizationId: 1, assetCode: 1 }, { unique: true });

export const Asset = mongoose.model('Asset', assetSchema);
