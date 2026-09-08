import { z } from 'zod';
import { Organization } from '../models/Organization.js';
import { AuditLog } from '../models/AuditLog.js';

export const updateSettingsSchema = z.object({
  name: z.string().optional(),
  industry: z.string().optional(),
  contactEmail: z.string().optional(),
  organization: z.object({
    name: z.string().optional(),
    industry: z.string().optional(),
    email: z.string().optional()
  }).optional(),
  preferences: z.object({
    autoScan: z.boolean().optional(),
    scanFrequency: z.string().optional(),
    emailNotifs: z.boolean().optional()
  }).optional(),
  weights: z.object({
    crypto: z.number().optional(),
    sensitivity: z.number().optional(),
    lifetime: z.number().optional(),
    exposure: z.number().optional()
  }).optional(),
  alerts: z.object({
    critical: z.boolean().optional(),
    high: z.boolean().optional(),
    completion: z.boolean().optional(),
    summary: z.boolean().optional()
  }).optional(),
  settings: z.record(z.any()).optional()
}).passthrough();

export async function getSettings(req, res, next) {
  try {
    const org = await Organization.findById(req.user.organizationId);
    if (!org) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found.'
      });
    }

    const payload = {
      // Nested format expected by Settings.tsx
      organization: {
        name: org.name,
        industry: org.industry,
        email: org.contactEmail
      },
      preferences: {
        autoScan: org.settings?.autoScan ?? true,
        scanFrequency: org.settings?.scanFrequency ?? 'Weekly',
        emailNotifs: org.settings?.emailNotifications ?? true
      },
      weights: {
        crypto: org.settings?.riskWeights?.crypto ?? 35,
        sensitivity: org.settings?.riskWeights?.sensitivity ?? 25,
        lifetime: org.settings?.riskWeights?.lifetime ?? 20,
        exposure: org.settings?.riskWeights?.exposure ?? 10
      },
      alerts: {
        critical: org.settings?.criticalAlerts ?? true,
        high: org.settings?.highRiskAlerts ?? true,
        completion: false,
        summary: org.settings?.summaryAlerts ?? true
      },
      // Flat format for backwards compatibility
      organizationName: org.name,
      industry: org.industry,
      contactEmail: org.contactEmail,
      autoScan: org.settings?.autoScan ?? true,
      scanFrequency: org.settings?.scanFrequency ?? 'Weekly',
      cryptoWeight: org.settings?.riskWeights?.crypto ?? 35,
      sensitivityWeight: org.settings?.riskWeights?.sensitivity ?? 25,
      lifetimeWeight: org.settings?.riskWeights?.lifetime ?? 20,
      exposureWeight: org.settings?.riskWeights?.exposure ?? 10,
      emailNotifs: org.settings?.emailNotifications ?? true,
      criticalAlerts: org.settings?.criticalAlerts ?? true,
      highRiskAlerts: org.settings?.highRiskAlerts ?? true,
      summaryAlerts: org.settings?.summaryAlerts ?? true,
      apiKey: org.settings?.apiKey || 'qs_api_key'
    };

    res.status(200).json({
      success: true,
      data: payload
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const org = await Organization.findById(req.user.organizationId);
    if (!org) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found.'
      });
    }

    const body = req.body;
    
    // Support nested organization
    if (body.organization) {
      if (body.organization.name) org.name = body.organization.name;
      if (body.organization.industry) org.industry = body.organization.industry;
      if (body.organization.email) org.contactEmail = body.organization.email;
    }
    if (body.name) org.name = body.name;
    if (body.industry) org.industry = body.industry;
    if (body.contactEmail) org.contactEmail = body.contactEmail;

    // Support nested preferences
    if (body.preferences) {
      if (body.preferences.autoScan !== undefined) org.settings.autoScan = body.preferences.autoScan;
      if (body.preferences.scanFrequency) org.settings.scanFrequency = body.preferences.scanFrequency;
      if (body.preferences.emailNotifs !== undefined) org.settings.emailNotifications = body.preferences.emailNotifs;
    }

    // Support nested weights
    if (body.weights) {
      if (body.weights.crypto !== undefined) org.settings.riskWeights.crypto = body.weights.crypto;
      if (body.weights.sensitivity !== undefined) org.settings.riskWeights.sensitivity = body.weights.sensitivity;
      if (body.weights.lifetime !== undefined) org.settings.riskWeights.lifetime = body.weights.lifetime;
      if (body.weights.exposure !== undefined) org.settings.riskWeights.exposure = body.weights.exposure;
    }

    // Support nested alerts
    if (body.alerts) {
      if (body.alerts.critical !== undefined) org.settings.criticalAlerts = body.alerts.critical;
      if (body.alerts.high !== undefined) org.settings.highRiskAlerts = body.alerts.high;
      if (body.alerts.summary !== undefined) org.settings.summaryAlerts = body.alerts.summary;
    }

    // Support flat settings
    if (body.settings) {
      if (body.settings.autoScan !== undefined) org.settings.autoScan = body.settings.autoScan;
      if (body.settings.scanFrequency) org.settings.scanFrequency = body.settings.scanFrequency;
      if (body.settings.emailNotifications !== undefined) org.settings.emailNotifications = body.settings.emailNotifications;
      if (body.settings.criticalAlerts !== undefined) org.settings.criticalAlerts = body.settings.criticalAlerts;
      if (body.settings.highRiskAlerts !== undefined) org.settings.highRiskAlerts = body.settings.highRiskAlerts;
      if (body.settings.summaryAlerts !== undefined) org.settings.summaryAlerts = body.settings.summaryAlerts;

      if (body.settings.riskWeights) {
        Object.assign(org.settings.riskWeights, body.settings.riskWeights);
      }
    }

    const saved = await org.save();

    await AuditLog.create({
      organizationId: org._id,
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'SETTINGS_UPDATED',
      targetType: 'SETTINGS',
      targetId: org._id.toString(),
      details: req.body
    });

    res.status(200).json({
      success: true,
      message: 'Platform settings updated successfully.',
      data: saved
    });
  } catch (error) {
    next(error);
  }
}
