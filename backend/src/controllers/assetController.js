import { z } from 'zod';
import * as assetService from '../services/assetService.js';
import { parseCSV } from '../services/seedService.js';

export const createAssetSchema = z.object({
  assetCode: z.string().optional(),
  name: z.string().min(1, 'Asset name is required'),
  assetType: z.enum(['Database', 'Application', 'API / Web Server', 'Document Store', 'Backup', 'Certificate', 'Cloud Storage', 'Other']).optional(),
  description: z.string().optional(),
  algorithm: z.string().min(1, 'Cryptographic algorithm is required'),
  keySize: z.number().nullable().optional(),
  cryptoUseCase: z.enum(['key_establishment', 'digital_signature', 'symmetric_encryption', 'hashing', 'unknown']).optional(),
  sensitivity: z.enum(['Critical', 'High', 'Medium', 'Low']),
  confidentialityYears: z.number().min(0, 'Confidentiality years must be >= 0'),
  exposure: z.enum(['Internet-facing', 'Partner', 'Internal']),
  dependencies: z.array(z.string()).optional()
});

export const updateAssetSchema = createAssetSchema.partial();

export async function list(req, res, next) {
  try {
    const result = await assetService.listAssets(req.user.organizationId, req.query);
    res.status(200).json({
      success: true,
      data: result.assets,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req, res, next) {
  try {
    const asset = await assetService.getAssetById(req.user.organizationId, req.params.id);
    if (!asset) {
      return res.status(404).json({
        success: false,
        error: `Asset '${req.params.id}' not found.`
      });
    }
    res.status(200).json({
      success: true,
      data: asset
    });
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const asset = await assetService.createAndAnalyzeAsset(
      req.user.organizationId,
      req.body,
      req.user
    );
    res.status(201).json({
      success: true,
      message: 'Asset created and analyzed successfully.',
      data: asset
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const asset = await assetService.updateAsset(
      req.user.organizationId,
      req.params.id,
      req.body,
      req.user
    );
    if (!asset) {
      return res.status(404).json({
        success: false,
        error: `Asset '${req.params.id}' not found.`
      });
    }
    res.status(200).json({
      success: true,
      message: 'Asset updated successfully.',
      data: asset
    });
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    const deleted = await assetService.deleteAsset(
      req.user.organizationId,
      req.params.id,
      req.user
    );
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: `Asset '${req.params.id}' not found.`
      });
    }
    res.status(200).json({
      success: true,
      message: `Asset '${req.params.id}' deleted successfully.`
    });
  } catch (error) {
    next(error);
  }
}

export async function importCSV(req, res, next) {
  try {
    const { csvContent } = req.body;
    if (!csvContent) {
      return res.status(400).json({
        success: false,
        error: 'csvContent string is required.'
      });
    }

    const records = parseCSV(csvContent);
    const imported = [];

    for (const rec of records) {
      const deps = rec.dependencies ? rec.dependencies.split('|').map(d => d.trim()).filter(Boolean) : [];
      const asset = await assetService.createAndAnalyzeAsset(
        req.user.organizationId,
        {
          assetCode: rec.asset_id,
          name: rec.asset_name || `Asset ${rec.asset_id}`,
          assetType: rec.asset_type || 'Application',
          description: rec.description || '',
          algorithm: rec.algorithm || 'Unknown',
          keySize: rec.key_size ? parseInt(rec.key_size, 10) : null,
          cryptoUseCase: rec.crypto_use_case || 'key_establishment',
          sensitivity: rec.sensitivity || 'High',
          confidentialityYears: rec.confidentiality_years ? parseInt(rec.confidentiality_years, 10) : 10,
          exposure: rec.exposure || 'Internal',
          dependencies: deps,
          scanSource: 'csv_import'
        },
        req.user
      );
      imported.push(asset);
    }

    res.status(200).json({
      success: true,
      message: `Successfully imported and analyzed ${imported.length} cryptographic assets.`,
      count: imported.length,
      data: imported
    });
  } catch (error) {
    next(error);
  }
}
