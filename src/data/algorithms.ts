export const mockAlgorithms = {
  'RSA-2048': {
    type: 'asymmetric',
    vulnerable: true,
    replacement: 'ML-KEM (Kyber) or ML-DSA (Dilithium)',
    notes: "Shor's algorithm completely breaks RSA. Highly vulnerable to future quantum computers.",
  },
  'RSA-3072': {
    type: 'asymmetric',
    vulnerable: true,
    replacement: 'ML-KEM (Kyber) or ML-DSA (Dilithium)',
    notes: "Provides slightly more time than RSA-2048, but fundamentally vulnerable to Shor's algorithm.",
  },
  'ECC': {
    type: 'asymmetric',
    vulnerable: true,
    replacement: 'ML-KEM (Kyber) or ML-DSA (Dilithium)',
    notes: "Elliptic Curve Cryptography is easily broken by Shor's algorithm.",
  },
  'AES-128': {
    type: 'symmetric',
    vulnerable: false,
    replacement: 'AES-256',
    notes: "Grover's algorithm halves the effective key length. Upgrading to AES-256 is recommended for long-term security.",
  },
  'AES-256': {
    type: 'symmetric',
    vulnerable: false,
    replacement: 'None needed currently',
    notes: "Considered quantum-resistant. Grover's algorithm reduces effective strength to 128 bits, which is still secure.",
  },
  'SHA-256': {
    type: 'hash',
    vulnerable: false,
    replacement: 'SHA-384 or SHA-512 for added margin',
    notes: 'Quantum computers have minimal impact on cryptographic hashes. Collision resistance is slightly weakened, but still robust.',
  },
  'Unknown': {
    type: 'unknown',
    vulnerable: true,
    replacement: 'Identify and upgrade to PQC standards',
    notes: 'Unknown algorithms pose a significant risk as their cryptographic strength and quantum resilience cannot be verified.',
  },
};
