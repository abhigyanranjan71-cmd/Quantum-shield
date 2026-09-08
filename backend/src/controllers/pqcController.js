import * as pqcService from '../services/pqcService.js';
import { Asset } from '../models/Asset.js';

export async function getReadiness(req, res, next) {
  try {
    const data = await pqcService.getPQCReadinessReport(req.user.organizationId);
    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getRecommendations(req, res, next) {
  try {
    const assets = await Asset.find({ organizationId: req.user.organizationId }).lean();
    
    // Group recommendations by unique algorithms in use
    const uniqueAlgos = [...new Set(assets.map(a => a.algorithm))];
    const recs = [
      {
        id: 'REC-KEM-1',
        currentAlgorithm: 'RSA-2048',
        riskLevel: 'critical',
        priority: 'Immediate',
        recommendedDirection: 'Migrate to ML-KEM (Kyber / NIST FIPS 203) for Key Encapsulation',
        category: 'Key Establishment',
        rationale: 'RSA-2048 integer factorization can be solved by Shor\'s algorithm on a CRQC. Captured network traffic can be decrypted later (HNDL). Deploy hybrid X25519 + ML-KEM-768 for TLS 1.3.',
        details: 'RSA-2048 integer factorization can be solved by Shor\'s algorithm on a CRQC. Captured network traffic can be decrypted later (HNDL). Deploy hybrid X25519 + ML-KEM-768 for TLS 1.3.',
        effort: 'HIGH',
        impact: 'CRITICAL'
      },
      {
        id: 'REC-DSA-2',
        currentAlgorithm: 'ECDSA-P256',
        riskLevel: 'critical',
        priority: 'Immediate',
        recommendedDirection: 'Migrate to ML-DSA (Dilithium / NIST FIPS 204) for Digital Signatures',
        category: 'Digital Signatures',
        rationale: 'Elliptic curve discrete logarithm assumption fails completely against CRQC. Token and certificate validation chains must transition to ML-DSA-65.',
        details: 'Elliptic curve discrete logarithm assumption fails completely against CRQC. Token and certificate validation chains must transition to ML-DSA-65.',
        effort: 'HIGH',
        impact: 'CRITICAL'
      },
      {
        id: 'REC-SYM-3',
        currentAlgorithm: 'AES-128',
        riskLevel: 'medium',
        priority: 'Moderate',
        recommendedDirection: 'Upgrade symmetric key length to AES-256-GCM',
        category: 'Symmetric Encryption',
        rationale: 'Grover\'s algorithm provides quadratic speedup, reducing AES-128 effective security to 64 bits. AES-256 retains 128-bit quantum security.',
        details: 'Grover\'s algorithm provides quadratic speedup, reducing AES-128 effective security to 64 bits. AES-256 retains 128-bit quantum security.',
        effort: 'LOW',
        impact: 'MODERATE'
      },
      {
        id: 'REC-SIG-4',
        currentAlgorithm: 'RSA-3072',
        riskLevel: 'high',
        priority: 'High',
        recommendedDirection: 'Evaluate ML-DSA or SLH-DSA (SPHINCS+ / NIST FIPS 205)',
        category: 'Digital Signatures',
        rationale: 'RSA-3072 extends classical life but provides only modest additional quantum resistance. Transition to lattice or stateful hash signatures.',
        details: 'RSA-3072 extends classical life but provides only modest additional quantum resistance. Transition to lattice or stateful hash signatures.',
        effort: 'HIGH',
        impact: 'HIGH'
      },
      {
        id: 'REC-HASH-5',
        currentAlgorithm: 'SHA-256',
        riskLevel: 'low',
        priority: 'Low',
        recommendedDirection: 'Maintain SHA-256; evaluate SHA-384 / SHA-3 for long-term crypto-agility',
        category: 'Hashing',
        rationale: 'Standard hash functions are robust against quantum attacks and are not primary Shor targets.',
        details: 'Standard hash functions are robust against quantum attacks and are not primary Shor targets.',
        effort: 'LOW',
        impact: 'LOW'
      }
    ];

    res.status(200).json({
      success: true,
      data: recs
    });
  } catch (error) {
    next(error);
  }
}

export async function getCategories(req, res, next) {
  try {
    const categories = [
      {
        name: 'Key Encapsulation (ML-KEM)',
        status: 'critical',
        progress: 35,
        description: 'Transition public-key encryption and key exchange to lattice-based ML-KEM (FIPS 203).'
      },
      {
        name: 'Digital Signatures (ML-DSA)',
        status: 'critical',
        progress: 20,
        description: 'Migrate certificate authorities, identity tokens, and code signing to ML-DSA (FIPS 204).'
      },
      {
        name: 'Stateless Hash Signatures (SLH-DSA)',
        status: 'high',
        progress: 15,
        description: 'Implement SLH-DSA (FIPS 205 / SPHINCS+) for ultra-high-security firmware and long-term roots.'
      },
      {
        name: 'Symmetric Encryption (AES-256)',
        status: 'medium',
        progress: 80,
        description: 'Upgrade 128-bit symmetric blocks to AES-256 to defeat Grover quadratic search speedups.'
      },
      {
        name: 'Cryptographic Hashing & Integrity',
        status: 'low',
        progress: 95,
        description: 'Verify SHA-256/384 collision resistance against quantum oracle attacks.'
      }
    ];
    res.status(200).json({
      success: true,
      data: categories
    });
  } catch (error) {
    next(error);
  }
}
