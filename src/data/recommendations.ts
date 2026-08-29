import { PQCRecommendation, MigrationCategory } from '@/types';

export const mockRecommendations: PQCRecommendation[] = [
  {
    id: 'rec-1',
    currentAlgorithm: 'RSA-2048',
    riskLevel: 'critical',
    priority: 'Immediate',
    recommendedDirection: 'Migrate to ML-KEM (Kyber) for Key Encapsulation',
    category: 'Key Establishment',
    details: 'RSA-2048 is vulnerable to harvest-now-decrypt-later attacks. Implement a hybrid scheme combining X25519 with ML-KEM during the transition period.',
  },
  {
    id: 'rec-2',
    currentAlgorithm: 'ECC (P-256)',
    riskLevel: 'critical',
    priority: 'Immediate',
    recommendedDirection: 'Migrate to ML-DSA (Dilithium) for Digital Signatures',
    category: 'Digital Signatures',
    details: 'ECC signatures can be forged by a Cryptographically Relevant Quantum Computer (CRQC). Plan migration to ML-DSA for robust non-repudiation.',
  },
  {
    id: 'rec-3',
    currentAlgorithm: 'AES-128',
    riskLevel: 'medium',
    priority: 'Moderate',
    recommendedDirection: 'Upgrade to AES-256',
    category: 'Symmetric Encryption',
    details: "Grover's algorithm reduces the effective security of AES-128 to 64 bits. Upgrading to AES-256 restores a 128-bit quantum security level.",
  },
  {
    id: 'rec-4',
    currentAlgorithm: 'RSA-3072',
    riskLevel: 'high',
    priority: 'High',
    recommendedDirection: 'Migrate to ML-DSA or SLH-DSA',
    category: 'Digital Signatures',
    details: "While stronger than RSA-2048, RSA-3072 will still fall to Shor's algorithm. Begin testing drop-in replacements with ML-DSA.",
  },
  {
    id: 'rec-5',
    currentAlgorithm: 'Unknown',
    riskLevel: 'high',
    priority: 'High',
    recommendedDirection: 'Conduct Cryptographic Discovery',
    category: 'General',
    details: 'Unidentified cryptographic assets represent a blind spot. Use automated discovery tools to determine the algorithm and assess risk.',
  },
  {
    id: 'rec-6',
    currentAlgorithm: 'SHA-256',
    riskLevel: 'low',
    priority: 'Low',
    recommendedDirection: 'Monitor and optionally upgrade to SHA-384+',
    category: 'Hashing',
    details: 'SHA-256 remains largely secure against quantum attacks. However, upgrading to larger hash outputs provides an additional safety margin.',
  },
];

export const mockMigrationCategories: MigrationCategory[] = [
  {
    name: 'Key Establishment',
    status: 'critical',
    progress: 15,
    description: 'Transitioning from RSA/DH to ML-KEM for secure key exchange.',
  },
  {
    name: 'Digital Signatures',
    status: 'high',
    progress: 30,
    description: 'Updating from RSA/ECDSA to ML-DSA or SLH-DSA for authentication.',
  },
  {
    name: 'Symmetric Encryption',
    status: 'medium',
    progress: 65,
    description: 'Upgrading AES-128 to AES-256 across all data stores.',
  },
  {
    name: 'Hashing',
    status: 'low',
    progress: 90,
    description: 'Ensuring hash functions are resistant to quantum collision attacks.',
  },
  {
    name: 'Certificate Infrastructure',
    status: 'high',
    progress: 10,
    description: 'Preparing PKI for PQC certificates and hybrid deployment.',
  },
];
