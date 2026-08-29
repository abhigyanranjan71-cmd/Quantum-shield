import { RiskFactorsInput, RiskFactorsOutput } from './riskEngine.js';

export interface AIInsightsResult {
  summary: string;
  whyRisky: string;
  keyFindings: string[];
  recommendedActions: string[];
  migrationConsiderations: string[];
  preventionStrategies: string[];
}

export async function generateAIInsights(
  input: RiskFactorsInput,
  risk: RiskFactorsOutput
): Promise<AIInsightsResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && apiKey.trim().length > 5) {
    // List of supported Gemini models in preference order
    const candidateModels = ['gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-flash-latest'];

    for (const modelName of candidateModels) {
      try {
        const prompt = `You are a Principal Cryptographic Security Architect specializing in Post-Quantum Cryptography (PQC) and NIST standards (FIPS 203 ML-KEM, FIPS 204 ML-DSA, FIPS 205 SLH-DSA).

Analyze this encrypted asset:
- Asset Algorithm: ${input.algorithm} (Key Size: ${input.keySize} bits)
- Data Sensitivity: ${input.sensitivity}
- Confidentiality Lifetime: ${input.lifetime}
- Exposure Level: ${input.exposure}
- Calculated Risk Score: ${risk.overallScore}/100 (${risk.riskLevel.toUpperCase()})

Respond ONLY with valid JSON with this exact structure:
{
  "summary": "1-2 sentence executive threat summary",
  "whyRisky": "Technical explanation of why this algorithm, lifetime, and sensitivity creates exposure (mention Shor's or Grover's algorithm and Harvest Now Decrypt Later if applicable)",
  "keyFindings": ["3 distinct technical findings as strings"],
  "recommendedActions": ["3 prioritized remediation actions as strings"],
  "migrationConsiderations": ["3 practical migration considerations as strings"],
  "preventionStrategies": ["3-4 concrete actionable defense strategies to prevent threat actors from intercepting, harvesting, or retroactively decrypting this data"]
}`;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json'
            }
          })
        });

        const data: any = await response.json();
        const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (candidateText) {
          const cleaned = candidateText.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '').trim();
          const parsed = JSON.parse(cleaned);

          console.log(`🤖 [Live Gemini AI (${modelName})] Generated threat intelligence & prevention for ${input.algorithm}`);

          return {
            summary: parsed.summary || `${input.algorithm} asset assessed at ${risk.riskLevel} quantum risk.`,
            whyRisky: parsed.whyRisky || risk.explanation,
            keyFindings: Array.isArray(parsed.keyFindings) && parsed.keyFindings.length > 0 ? parsed.keyFindings : [
              `${input.algorithm} quantum threat vulnerability profile`,
              `Confidentiality lifespan of ${input.lifetime} intersects with HNDL collection vectors`,
              `Exposure level (${input.exposure}) dictates network-level interception probability`
            ],
            recommendedActions: Array.isArray(parsed.recommendedActions) && parsed.recommendedActions.length > 0 ? parsed.recommendedActions : [
              risk.recommendation,
              'Implement hybrid classical/PQC key exchange mechanisms',
              'Conduct continuous cryptographic inventory auditing'
            ],
            migrationConsiderations: Array.isArray(parsed.migrationConsiderations) && parsed.migrationConsiderations.length > 0 ? parsed.migrationConsiderations : [
              'Evaluate increased ciphertext and public key bandwidth for ML-KEM / ML-DSA',
              'Validate hardware security module (HSM) compatibility with post-quantum standards',
              'Establish cryptographic agility abstraction layers in application code'
            ],
            preventionStrategies: Array.isArray(parsed.preventionStrategies) && parsed.preventionStrategies.length > 0 ? parsed.preventionStrategies : [
              'Enforce Perfect Forward Secrecy (PFS) on all transport layers to prevent retroactive key compromise.',
              'Deploy hybrid ML-KEM encapsulation (FIPS 203) alongside X25519 to immediately block Harvest Now, Decrypt Later adversaries.',
              'Apply network micro-segmentation and strict zero-trust egress filtering to limit interception points.',
              'Rotate symmetric encryption keys to AES-256 for all stored ciphertext with lifespans exceeding 5 years.'
            ]
          };
        }
      } catch (err) {
        console.warn(`Attempt with ${modelName} failed:`, err);
      }
    }
  }

  // Fallback: Deterministic Rule-Based Cryptographic Insights Engine
  return generateDeterministicInsights(input, risk);
}

function generateDeterministicInsights(
  input: RiskFactorsInput,
  risk: RiskFactorsOutput
): AIInsightsResult {
  const isAsymmetric = input.algorithm.includes('RSA') || input.algorithm === 'ECC';
  const isAes128 = input.algorithm === 'AES-128';

  let summary = '';
  let whyRisky = risk.explanation;
  const keyFindings: string[] = [];
  const recommendedActions: string[] = [];
  const migrationConsiderations: string[] = [];
  const preventionStrategies: string[] = [];

  if (isAsymmetric) {
    summary = `Critical vulnerability identified in classical asymmetric cipher ${input.algorithm}; immediate Post-Quantum Cryptography transition required for high-longevity data.`;
    keyFindings.push(
      `Shor's Algorithm Vulnerability: Solves integer factorization and discrete logarithms in polynomial time on a quantum computer.`,
      `Harvest Now, Decrypt Later (HNDL): Adversaries can intercept and store ciphertext today for future automated decryption.`,
      `Extended Secrecy Window: ${input.lifetime} confidentiality lifetime exceeds projected timeline for Cryptographically Relevant Quantum Computers (CRQCs).`
    );
    recommendedActions.push(
      `Migrate key encapsulation to NIST FIPS 203 standardized ML-KEM (Kyber-768/1024).`,
      `Transition digital signatures to NIST FIPS 204 ML-DSA (Dilithium) or FIPS 205 SLH-DSA (SPHINCS+).`,
      `Deploy dual-mode hybrid cryptography (e.g. X25519 + ML-KEM) during transition phase.`
    );
    migrationConsiderations.push(
      `Key and ciphertext sizes are significantly larger in ML-KEM/ML-DSA compared to RSA/ECC.`,
      `Verify protocol buffer limits and MTU packet fragmentation across network endpoints.`,
      `Ensure crypto-agility in TLS configurations and certificate validation paths.`
    );
    preventionStrategies.push(
      `Deploy Hybrid Post-Quantum Key Encapsulation (X25519 + ML-KEM-768) immediately on all network channels to render intercepted data quantum-proof.`,
      `Enforce Ephemeral Key Exchange with Perfect Forward Secrecy (PFS) to prevent bulk retrospective decryption.`,
      `Isolate asset communication within authenticated Zero-Trust WireGuard / IPsec tunnels to minimize interception surface.`,
      `Implement automated certificate lifecycle rotation to invalidate stale cryptographic credentials.`
    );
  } else if (isAes128) {
    summary = `AES-128 effective key strength is halved against quantum adversaries running Grover's quantum search algorithm.`;
    keyFindings.push(
      `Grover's Algorithm Impact: Quadratic speedup reduces AES-128 brute force complexity from 2^128 to 2^64 operations.`,
      `Effective 64-bit entropy falls below modern long-term cryptographic assurance thresholds.`,
      `Asset exposure (${input.exposure}) allows capture of bulk encrypted datasets.`
    );
    recommendedActions.push(
      `Upgrade symmetric encryption keys and storage ciphers to AES-256 (providing 128-bit quantum security).`,
      `Rotate existing secret keys and verify authenticated encryption modes (GCM/CCM).`
    );
    migrationConsiderations.push(
      `AES-256 hardware acceleration (AES-NI) ensures near-zero performance overhead on modern CPUs.`,
      `Database column-level re-encryption may require staged migration batches.`
    );
    preventionStrategies.push(
      `Upgrade symmetric cipher keys from 128-bit to 256-bit AES-GCM to restore full 128-bit post-quantum security against Grover's algorithm.`,
      `Implement cryptoperiod policies enforcing regular automated key re-wrapping.`,
      `Enforce Envelope Encryption using HSM-backed master keys to protect data-at-rest from exfiltration.`
    );
  } else {
    summary = `${input.algorithm} demonstrates solid quantum resilience; maintain cryptographic agility and key lifecycle controls.`;
    keyFindings.push(
      `Algorithm is not broken by Shor's algorithm and retains sufficient security margin.`,
      `Low immediate exposure to Harvest Now, Decrypt Later threats.`
    );
    recommendedActions.push(
      `Maintain current symmetric encryption posture.`,
      `Monitor NIST and CISA PQC guidance for ongoing compliance requirements.`
    );
    migrationConsiderations.push(
      `Ensure key management systems support agile rotation schedules.`,
      `Review dependent key establishment protocols protecting this asset.`
    );
    preventionStrategies.push(
      `Maintain AES-256 authenticated encryption standards across all storage endpoints.`,
      `Audit key distribution channels to verify that the key exchange layer itself is quantum-resistant.`,
      `Enable continuous runtime cryptographic telemetry to detect unauthorized cipher downgrades.`
    );
  }

  return {
    summary,
    whyRisky,
    keyFindings,
    recommendedActions,
    migrationConsiderations,
    preventionStrategies
  };
}
