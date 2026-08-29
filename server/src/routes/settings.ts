import { Router, Response } from 'express';
import { prisma } from '../db.js';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();

async function getOrgId(req: AuthRequest): Promise<string> {
  if (req.user?.organizationId) return req.user.organizationId;
  const firstOrg = await prisma.organization.findFirst();
  return firstOrg ? firstOrg.id : 'default-org';
}

// GET /api/settings
router.get('/', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const orgId = await getOrgId(req);
    let settings = await prisma.settings.findUnique({
      where: { organizationId: orgId }
    });

    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          organizationId: orgId,
          autoScan: true,
          scanFrequency: 'Weekly',
          emailNotifs: true,
          cryptoWeight: 40,
          sensitivityWeight: 25,
          lifetimeWeight: 20,
          exposureWeight: 15,
          criticalAlerts: true,
          highRiskAlerts: true,
          scanAlerts: false,
          summaryAlerts: true
        }
      });
    }

    const org = await prisma.organization.findUnique({ where: { id: orgId } });

    res.json({
      success: true,
      data: {
        organization: {
          name: org?.name || 'Acme Corp',
          industry: org?.industry || 'Technology',
          email: 'admin@acmecorp.com'
        },
        preferences: {
          autoScan: settings.autoScan,
          scanFrequency: settings.scanFrequency,
          emailNotifs: settings.emailNotifs
        },
        weights: {
          crypto: settings.cryptoWeight,
          sensitivity: settings.sensitivityWeight,
          lifetime: settings.lifetimeWeight,
          exposure: settings.exposureWeight
        },
        alerts: {
          critical: settings.criticalAlerts,
          high: settings.highRiskAlerts,
          completion: settings.scanAlerts,
          summary: settings.summaryAlerts
        }
      }
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SETTINGS_ERROR', message: err.message || 'Failed to fetch settings.' }
    });
  }
});

// PATCH /api/settings
router.patch('/', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const orgId = await getOrgId(req);
    const { weights, preferences, alerts, organization } = req.body;

    if (organization?.name) {
      await prisma.organization.update({
        where: { id: orgId },
        data: {
          name: organization.name,
          industry: organization.industry || 'Technology'
        }
      });
    }

    const updateData: any = {};
    if (weights?.crypto !== undefined) updateData.cryptoWeight = Number(weights.crypto);
    if (weights?.sensitivity !== undefined) updateData.sensitivityWeight = Number(weights.sensitivity);
    if (weights?.lifetime !== undefined) updateData.lifetimeWeight = Number(weights.lifetime);
    if (weights?.exposure !== undefined) updateData.exposureWeight = Number(weights.exposure);

    if (preferences?.autoScan !== undefined) updateData.autoScan = Boolean(preferences.autoScan);
    if (preferences?.scanFrequency !== undefined) updateData.scanFrequency = String(preferences.scanFrequency);
    if (preferences?.emailNotifs !== undefined) updateData.emailNotifs = Boolean(preferences.emailNotifs);

    if (alerts?.critical !== undefined) updateData.criticalAlerts = Boolean(alerts.critical);
    if (alerts?.high !== undefined) updateData.highRiskAlerts = Boolean(alerts.high);
    if (alerts?.completion !== undefined) updateData.scanAlerts = Boolean(alerts.completion);
    if (alerts?.summary !== undefined) updateData.summaryAlerts = Boolean(alerts.summary);

    const updated = await prisma.settings.upsert({
      where: { organizationId: orgId },
      update: updateData,
      create: {
        organizationId: orgId,
        ...updateData
      }
    });

    res.json({
      success: true,
      data: updated
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SETTINGS_UPDATE_ERROR', message: err.message || 'Failed to update settings.' }
    });
  }
});

export default router;
