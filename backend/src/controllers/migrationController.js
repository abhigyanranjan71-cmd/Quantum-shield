import { z } from 'zod';
import * as migrationService from '../services/migrationService.js';

export const updateMigrationSchema = z.object({
  status: z.enum(['Not Assessed', 'At Risk', 'Migration Planned', 'In Progress', 'Migrated', 'Verified']).optional(),
  owner: z.string().optional(),
  targetDate: z.string().datetime().nullable().optional(),
  targetAlgorithm: z.string().optional(),
  notes: z.string().optional()
});

export async function list(req, res, next) {
  try {
    const tasks = await migrationService.listMigrationTasks(req.user.organizationId, req.query);
    res.status(200).json({
      success: true,
      data: tasks
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const asset = await migrationService.updateMigrationStatus(
      req.user.organizationId,
      req.params.assetId,
      req.body,
      req.user
    );
    res.status(200).json({
      success: true,
      message: `Migration status for '${req.params.assetId}' updated.`,
      data: asset.migration
    });
  } catch (error) {
    next(error);
  }
}

export async function stats(req, res, next) {
  try {
    const counts = await migrationService.getMigrationStats(req.user.organizationId);
    res.status(200).json({
      success: true,
      data: counts
    });
  } catch (error) {
    next(error);
  }
}
