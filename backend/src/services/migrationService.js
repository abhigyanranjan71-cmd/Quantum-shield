import { Asset } from '../models/Asset.js';
import { AuditLog } from '../models/AuditLog.js';
import { getAssetById } from './assetService.js';

export async function listMigrationTasks(organizationId, query = {}) {
  const filter = { organizationId };

  if (query.status && query.status.toLowerCase() !== 'all') {
    filter['migration.status'] = query.status;
  }

  if (query.priority && query.priority.toLowerCase() !== 'all') {
    filter['migration.priority'] = new RegExp(`^${query.priority}$`, 'i');
  }

  const assets = await Asset.find(filter)
    .sort({ 'currentAssessment.riskScore': -1 })
    .lean();

  return assets.map(a => ({
    id: a._id,
    assetCode: a.assetCode,
    name: a.name,
    assetType: a.assetType,
    algorithm: a.algorithm,
    currentAlgorithm: a.algorithm,
    riskLevel: (a.currentAssessment?.severity || 'Low').toLowerCase(),
    riskScore: a.currentAssessment?.riskScore || 0,
    priority: a.migration?.priority || a.currentAssessment?.severity || 'Low',
    recommendedDirection: a.currentAssessment?.recommendedDirection || 'Evaluate PQC replacement',
    targetAlgorithm: a.migration?.targetAlgorithm || 'ML-KEM-768',
    owner: a.migration?.owner || 'Unassigned',
    status: a.migration?.status || 'Not Assessed',
    targetDate: a.migration?.targetDate || null,
    completedDate: a.migration?.completedDate || null,
    notes: a.migration?.notes || ''
  }));
}

export async function updateMigrationStatus(organizationId, idOrCode, updateData, user = {}) {
  const asset = await getAssetById(organizationId, idOrCode);
  if (!asset) {
    const err = new Error(`Asset '${idOrCode}' not found.`);
    err.statusCode = 404;
    throw err;
  }

  const oldStatus = asset.migration.status;

  if (updateData.status) asset.migration.status = updateData.status;
  if (updateData.owner !== undefined) asset.migration.owner = updateData.owner;
  if (updateData.targetDate !== undefined) asset.migration.targetDate = updateData.targetDate;
  if (updateData.targetAlgorithm !== undefined) asset.migration.targetAlgorithm = updateData.targetAlgorithm;
  if (updateData.notes !== undefined) asset.migration.notes = updateData.notes;

  if (updateData.status === 'Migrated' || updateData.status === 'Verified') {
    asset.migration.completedDate = new Date();
  }

  const saved = await asset.save();

  await AuditLog.create({
    organizationId,
    userId: user.id || null,
    userEmail: user.email || 'system',
    action: 'MIGRATION_STATUS_UPDATED',
    targetType: 'MIGRATION',
    targetId: asset.assetCode,
    details: { fromStatus: oldStatus, toStatus: asset.migration.status, owner: asset.migration.owner }
  });

  return saved;
}

export async function getMigrationStats(organizationId) {
  const assets = await Asset.find({ organizationId }).lean();
  const counts = {
    total: assets.length,
    notAssessed: 0,
    atRisk: 0,
    planned: 0,
    inProgress: 0,
    migrated: 0,
    verified: 0
  };

  for (const a of assets) {
    const s = a.migration?.status;
    if (s === 'At Risk') counts.atRisk++;
    else if (s === 'Migration Planned') counts.planned++;
    else if (s === 'In Progress') counts.inProgress++;
    else if (s === 'Migrated') counts.migrated++;
    else if (s === 'Verified') counts.verified++;
    else counts.notAssessed++;
  }

  return counts;
}
