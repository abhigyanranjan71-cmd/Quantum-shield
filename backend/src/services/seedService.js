import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { Asset } from '../models/Asset.js';
import { createAndAnalyzeAsset } from './assetService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function parseCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim());
  const records = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Handle CSV quoting with regex
    const row = [];
    let insideQuotes = false;
    let entry = '';

    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === ',' && !insideQuotes) {
        row.push(entry.trim());
        entry = '';
      } else {
        entry += char;
      }
    }
    row.push(entry.trim());

    const record = {};
    headers.forEach((header, idx) => {
      let val = row[idx] || '';
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.slice(1, -1);
      }
      record[header] = val;
    });
    records.push(record);
  }

  return records;
}

export async function autoSeedDatabase() {
  let org = await Organization.findOne();
  let adminUser = await User.findOne({ role: 'ADMIN' });

  if (!org) {
    console.log('[Seed] Initializing demo organization and users...');
    org = await Organization.create({
      name: 'Acme Global Financial Technologies',
      industry: 'Financial Services',
      contactEmail: 'security@quantumshield.demo',
      settings: {
        autoScan: true,
        scanFrequency: 'Weekly',
        riskWeights: {
          crypto: 35,
          sensitivity: 25,
          lifetime: 20,
          exposure: 10,
          blastRadius: 10
        }
      }
    });
  }

  if (!adminUser) {
    const adminPasswordHash = await User.hashPassword('password123');
    adminUser = await User.create({
      email: 'admin@quantumshield.demo',
      passwordHash: adminPasswordHash,
      name: 'Alex Chen (CISO)',
      role: 'ADMIN',
      organizationId: org._id
    });

    const engPasswordHash = await User.hashPassword('password123');
    await User.create({
      email: 'engineer@quantumshield.demo',
      passwordHash: engPasswordHash,
      name: 'Devon Vance (SecOps)',
      role: 'SECURITY_ENGINEER',
      organizationId: org._id
    });
  }

  const assetCount = await Asset.countDocuments({ organizationId: org._id });
  if (assetCount === 0) {
    console.log('[Seed] Ingesting initial NovaBank demo inventory...');
    const csvPath = path.resolve(__dirname, '../../../data/novabank_demo.csv');
    if (fs.existsSync(csvPath)) {
      const csvContent = fs.readFileSync(csvPath, 'utf8');
      const records = parseCSV(csvContent);

      for (const rec of records) {
        const deps = rec.dependencies ? rec.dependencies.split('|').map(d => d.trim()).filter(Boolean) : [];
        await createAndAnalyzeAsset(org._id, {
          assetCode: rec.asset_id,
          name: rec.asset_name,
          assetType: rec.asset_type || 'Application',
          description: rec.description || '',
          algorithm: rec.algorithm,
          keySize: rec.key_size ? parseInt(rec.key_size, 10) : null,
          cryptoUseCase: rec.crypto_use_case || 'key_establishment',
          sensitivity: rec.sensitivity || 'High',
          confidentialityYears: rec.confidentiality_years ? parseInt(rec.confidentiality_years, 10) : 10,
          exposure: rec.exposure || 'Internal',
          dependencies: deps,
          scanSource: 'preset'
        }, { id: adminUser._id, email: adminUser.email });
      }
      console.log(`[Seed] Ingested and analyzed ${records.length} NovaBank demo assets with deterministic scoring.`);
    }
  }
}
