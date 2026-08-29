import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { calculateDeterministicRisk } from './engine/riskEngine.js';
import { calculateMLRiskSignal } from './engine/mlEngine.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding QuantumShield database...');

  // 1. Create Organization
  const org = await prisma.organization.upsert({
    where: { id: 'org-acme-corp' },
    update: {},
    create: {
      id: 'org-acme-corp',
      name: 'Acme Corp',
      industry: 'Technology'
    }
  });

  // 2. Create Default Admin User
  const passwordHash = await bcrypt.hash('password123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@quantumshield.demo' },
    update: { passwordHash },
    create: {
      id: 'user-demo-admin',
      email: 'admin@quantumshield.demo',
      name: 'John Doe',
      passwordHash,
      role: 'ADMIN',
      organizationId: org.id
    }
  });

  // 3. Create Settings
  await prisma.settings.upsert({
    where: { organizationId: org.id },
    update: {},
    create: {
      organizationId: org.id,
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

  // 4. Create PQC Recommendations
  const recommendationsData = [
    {
      id: 'rec-1',
      currentAlgorithm: 'RSA-2048',
      riskLevel: 'critical',
      priority: 'Immediate',
      recommendedDirection: 'Migrate to ML-KEM (Kyber) for Key Encapsulation',
      category: 'Key Establishment',
      details: 'RSA-2048 is vulnerable to harvest-now-decrypt-later attacks. Implement a hybrid scheme combining X25519 with ML-KEM during the transition period.'
    },
    {
      id: 'rec-2',
      currentAlgorithm: 'ECC',
      riskLevel: 'critical',
      priority: 'Immediate',
      recommendedDirection: 'Migrate to ML-DSA (Dilithium) for Digital Signatures',
      category: 'Digital Signatures',
      details: 'ECC signatures can be forged by a Cryptographically Relevant Quantum Computer (CRQC). Plan migration to ML-DSA for robust non-repudiation.'
    },
    {
      id: 'rec-3',
      currentAlgorithm: 'AES-128',
      riskLevel: 'medium',
      priority: 'Moderate',
      recommendedDirection: 'Upgrade to AES-256',
      category: 'Symmetric Encryption',
      details: "Grover's algorithm reduces the effective security of AES-128 to 64 bits. Upgrading to AES-256 restores a 128-bit quantum security level."
    },
    {
      id: 'rec-4',
      currentAlgorithm: 'RSA-3072',
      riskLevel: 'high',
      priority: 'High',
      recommendedDirection: 'Migrate to ML-DSA or SLH-DSA',
      category: 'Digital Signatures',
      details: "While stronger than RSA-2048, RSA-3072 will still fall to Shor's algorithm. Begin testing drop-in replacements with ML-DSA."
    },
    {
      id: 'rec-5',
      currentAlgorithm: 'Unknown',
      riskLevel: 'high',
      priority: 'High',
      recommendedDirection: 'Conduct Cryptographic Discovery',
      category: 'General',
      details: 'Unidentified cryptographic assets represent a blind spot. Use automated discovery tools to determine the algorithm and assess risk.'
    },
    {
      id: 'rec-6',
      currentAlgorithm: 'SHA-256',
      riskLevel: 'low',
      priority: 'Low',
      recommendedDirection: 'Monitor and optionally upgrade to SHA-384+',
      category: 'Hashing',
      details: 'SHA-256 remains largely secure against quantum attacks. However, upgrading to larger hash outputs provides an additional safety margin.'
    }
  ];

  for (const rec of recommendationsData) {
    await prisma.pQCRecommendation.upsert({
      where: { id: rec.id },
      update: rec,
      create: rec
    });
  }

  // 5. Create Migration Categories
  const categoriesData = [
    {
      name: 'Key Establishment',
      status: 'critical',
      progress: 15,
      description: 'Transitioning from RSA/DH to ML-KEM for secure key exchange.'
    },
    {
      name: 'Digital Signatures',
      status: 'high',
      progress: 30,
      description: 'Updating from RSA/ECDSA to ML-DSA or SLH-DSA for authentication.'
    },
    {
      name: 'Symmetric Encryption',
      status: 'medium',
      progress: 65,
      description: 'Upgrading AES-128 to AES-256 across all data stores.'
    },
    {
      name: 'Hashing',
      status: 'low',
      progress: 90,
      description: 'Ensuring hash functions are resistant to quantum collision attacks.'
    },
    {
      name: 'Certificate Infrastructure',
      status: 'high',
      progress: 10,
      description: 'Preparing PKI for PQC certificates and hybrid deployment.'
    }
  ];

  for (const cat of categoriesData) {
    await prisma.migrationCategory.upsert({
      where: { name: cat.name },
      update: cat,
      create: cat
    });
  }

  // 6. Create Synthetic Organizational Assets (18 assets)
  const rawAssets = [
    { id: 'financial-records', name: 'financial_records.enc', type: 'database', size: '2.4 GB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'critical', lifetime: '20+ years', exposure: 'internet' },
    { id: 'employee-records', name: 'employee_records.enc', type: 'database', size: '850 MB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'high', lifetime: '10-20 years', exposure: 'internal' },
    { id: 'customer-database', name: 'customer_database.enc', type: 'database', size: '14.2 GB', algorithm: 'ECC', keySize: 256, sensitivity: 'critical', lifetime: '20+ years', exposure: 'cloud' },
    { id: 'public-brochure', name: 'public_brochure.pdf', type: 'document', size: '12 MB', algorithm: 'AES-256', keySize: 256, sensitivity: 'low', lifetime: '<1 year', exposure: 'public' },
    { id: 'legacy-backup', name: 'legacy_backup.enc', type: 'backup', size: '45 GB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'high', lifetime: '20+ years', exposure: 'offline' },
    { id: 'internal-strategy', name: 'internal_strategy.pdf', type: 'document', size: '4.8 MB', algorithm: 'AES-128', keySize: 128, sensitivity: 'high', lifetime: '5-10 years', exposure: 'internal' },
    { id: 'api-certificate', name: 'api_certificate', type: 'certificate', size: '4 KB', algorithm: 'ECC', keySize: 384, sensitivity: 'medium', lifetime: '1-5 years', exposure: 'internet' },
    { id: 'cloud-backup', name: 'cloud_backup.enc', type: 'backup', size: '120 GB', algorithm: 'AES-256', keySize: 256, sensitivity: 'high', lifetime: '10-20 years', exposure: 'cloud' },
    { id: 'payment-gateway', name: 'payment_gateway.enc', type: 'application', size: '55 MB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'critical', lifetime: 'indefinite', exposure: 'internet' },
    { id: 'hr-documents', name: 'hr_documents.enc', type: 'document', size: '320 MB', algorithm: 'AES-128', keySize: 128, sensitivity: 'medium', lifetime: '5-10 years', exposure: 'internal' },
    { id: 'vendor-contracts', name: 'vendor_contracts.pdf', type: 'document', size: '18 MB', algorithm: 'AES-256', keySize: 256, sensitivity: 'medium', lifetime: '5-10 years', exposure: 'internal' },
    { id: 'research-data', name: 'research_data.enc', type: 'database', size: '5.6 GB', algorithm: 'RSA-3072', keySize: 3072, sensitivity: 'high', lifetime: '20+ years', exposure: 'cloud' },
    { id: 'email-archive', name: 'email_archive.enc', type: 'backup', size: '88 GB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'medium', lifetime: '10-20 years', exposure: 'cloud' },
    { id: 'source-code-repo', name: 'source_code_repo', type: 'application', size: '1.2 GB', algorithm: 'AES-256', keySize: 256, sensitivity: 'high', lifetime: 'indefinite', exposure: 'internal' },
    { id: 'iot-firmware', name: 'iot_firmware.bin', type: 'application', size: '64 MB', algorithm: 'Unknown', keySize: 0, sensitivity: 'low', lifetime: '1-5 years', exposure: 'offline' },
    { id: 'ssl-certificate', name: 'ssl_certificate', type: 'certificate', size: '2 KB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'medium', lifetime: '1-5 years', exposure: 'internet' },
    { id: 'medical-records', name: 'medical_records.enc', type: 'database', size: '3.1 GB', algorithm: 'RSA-2048', keySize: 2048, sensitivity: 'critical', lifetime: 'indefinite', exposure: 'cloud' },
    { id: 'marketing-assets', name: 'marketing_assets.zip', type: 'document', size: '210 MB', algorithm: 'AES-256', keySize: 256, sensitivity: 'low', lifetime: '<1 year', exposure: 'public' }
  ];

  for (const item of rawAssets) {
    const risk = calculateDeterministicRisk(item);
    const ml = calculateMLRiskSignal(item);

    await prisma.asset.upsert({
      where: { id: item.id },
      update: {
        name: item.name,
        type: item.type,
        size: item.size,
        algorithm: item.algorithm,
        keySize: item.keySize,
        sensitivity: item.sensitivity,
        lifetime: item.lifetime,
        exposure: item.exposure,
        cryptoRisk: risk.cryptoRisk,
        sensitivityRisk: risk.sensitivityRisk,
        lifetimeRisk: risk.lifetimeRisk,
        exposureRisk: risk.exposureRisk,
        overallScore: risk.overallScore,
        riskLevel: risk.riskLevel,
        recommendation: risk.recommendation,
        explanation: risk.explanation,
        mlRiskLevel: ml.mlRiskLevel,
        mlConfidence: ml.mlConfidence,
        anomalyScore: ml.anomalyScore,
        mlFeatures: JSON.stringify(ml.contributingFeatures),
        organizationId: org.id
      },
      create: {
        id: item.id,
        name: item.name,
        type: item.type,
        size: item.size,
        algorithm: item.algorithm,
        keySize: item.keySize,
        sensitivity: item.sensitivity,
        lifetime: item.lifetime,
        exposure: item.exposure,
        cryptoRisk: risk.cryptoRisk,
        sensitivityRisk: risk.sensitivityRisk,
        lifetimeRisk: risk.lifetimeRisk,
        exposureRisk: risk.exposureRisk,
        overallScore: risk.overallScore,
        riskLevel: risk.riskLevel,
        recommendation: risk.recommendation,
        explanation: risk.explanation,
        mlRiskLevel: ml.mlRiskLevel,
        mlConfidence: ml.mlConfidence,
        anomalyScore: ml.anomalyScore,
        mlFeatures: JSON.stringify(ml.contributingFeatures),
        organizationId: org.id
      }
    });
  }

  // 7. Create Scan History
  const historyData = [
    { id: 'scan-001', assetId: 'financial-records', assetName: 'financial_records.enc', algorithm: 'RSA-2048', riskLevel: 'critical', score: 94, status: 'completed' },
    { id: 'scan-002', assetId: 'customer-database', assetName: 'customer_database.enc', algorithm: 'ECC', riskLevel: 'critical', score: 91, status: 'completed' },
    { id: 'scan-003', assetId: 'employee-records', assetName: 'employee_records.enc', algorithm: 'RSA-2048', riskLevel: 'critical', score: 78, status: 'completed' },
    { id: 'scan-004', assetId: 'legacy-backup', assetName: 'legacy_backup.enc', algorithm: 'RSA-2048', riskLevel: 'high', score: 72, status: 'completed' },
    { id: 'scan-005', assetId: 'research-data', assetName: 'research_data.enc', algorithm: 'RSA-3072', riskLevel: 'high', score: 65, status: 'completed' },
    { id: 'scan-006', assetId: 'cloud-backup', assetName: 'cloud_backup.enc', algorithm: 'AES-256', riskLevel: 'high', score: 58, status: 'completed' },
    { id: 'scan-007', assetId: 'internal-strategy', assetName: 'internal_strategy.pdf', algorithm: 'AES-128', riskLevel: 'high', score: 52, status: 'completed' },
    { id: 'scan-008', assetId: 'source-code-repo', assetName: 'source_code_repo', algorithm: 'AES-256', riskLevel: 'medium', score: 48, status: 'completed' },
    { id: 'scan-009', assetId: 'api-certificate', assetName: 'api_certificate', algorithm: 'ECC', riskLevel: 'medium', score: 45, status: 'completed' },
    { id: 'scan-010', assetId: 'hr-documents', assetName: 'hr_documents.enc', algorithm: 'AES-128', riskLevel: 'medium', score: 38, status: 'completed' },
    { id: 'scan-011', assetId: 'iot-firmware', assetName: 'iot_firmware.bin', algorithm: 'Unknown', riskLevel: 'low', score: 22, status: 'completed' },
    { id: 'scan-012', assetId: 'public-brochure', assetName: 'public_brochure.pdf', algorithm: 'AES-256', riskLevel: 'low', score: 12, status: 'completed' }
  ];

  for (const h of historyData) {
    await prisma.scanHistory.upsert({
      where: { id: h.id },
      update: {
        ...h,
        organizationId: org.id
      },
      create: {
        ...h,
        organizationId: org.id
      }
    });
  }

  console.log('Database seeded successfully with 18 assets, recommendations, and history!');
}

main()
  .catch(e => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
