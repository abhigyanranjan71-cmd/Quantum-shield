import mongoose from 'mongoose';
import crypto from 'crypto';

const riskWeightsSchema = new mongoose.Schema({
  crypto: { type: Number, default: 35, min: 0, max: 100 },
  sensitivity: { type: Number, default: 25, min: 0, max: 100 },
  lifetime: { type: Number, default: 20, min: 0, max: 100 },
  exposure: { type: Number, default: 10, min: 0, max: 100 },
  blastRadius: { type: Number, default: 10, min: 0, max: 100 }
}, { _id: false });

const orgSettingsSchema = new mongoose.Schema({
  autoScan: { type: Boolean, default: true },
  scanFrequency: { type: String, enum: ['Daily', 'Weekly', 'Monthly'], default: 'Weekly' },
  riskWeights: { type: riskWeightsSchema, default: () => ({}) },
  emailNotifications: { type: Boolean, default: true },
  criticalAlerts: { type: Boolean, default: true },
  highRiskAlerts: { type: Boolean, default: true },
  summaryAlerts: { type: Boolean, default: true },
  apiKey: {
    type: String,
    default: () => `qs_${crypto.randomBytes(16).toString('hex')}`
  }
}, { _id: false });

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    index: true
  },
  industry: {
    type: String,
    enum: ['Financial Services', 'Healthcare', 'Defense & Aerospace', 'Technology', 'Other'],
    default: 'Financial Services'
  },
  contactEmail: {
    type: String,
    trim: true
  },
  settings: {
    type: orgSettingsSchema,
    default: () => ({})
  }
}, {
  timestamps: true
});

export const Organization = mongoose.model('Organization', organizationSchema);
