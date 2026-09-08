import { env } from '../config/env.js';

export async function generateAIExplanation(findingContext) {
  const { assetName, algorithm, sensitivity, confidentialityYears, exposure, score, severity, useCase } = findingContext;

  // If Gemini API Key is provided, call Gemini API
  if (env.GEMINI_API_KEY) {
    try {
      const prompt = `
You are a Post-Quantum Cryptography (PQC) Security Advisor.
A deterministic security engine evaluated the following cryptographic asset:
- Asset Name: ${assetName}
- Cryptographic Algorithm: ${algorithm}
- Key Purpose / Use Case: ${useCase}
- Data Sensitivity: ${sensitivity}
- Confidentiality Requirement: ${confidentialityYears} years
- Network Exposure: ${exposure}
- Deterministic Risk Score: ${score}/100 (${severity} severity)

Explain in 2-3 concise, professional paragraphs:
1. Why this specific asset is vulnerable to Harvest Now, Decrypt Later (HNDL).
2. The exact quantum attack mechanism (e.g. Shor's algorithm for RSA/ECC, or Grover's algorithm for symmetric ciphers).
3. The recommended NIST post-quantum migration strategy (e.g. ML-KEM for key exchange or ML-DSA for signatures).

Never invent new algorithms. Keep the deterministic score as the authority.
`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (generatedText) {
          return {
            source: 'gemini',
            explanation: generatedText.trim()
          };
        }
      }
    } catch (err) {
      console.warn('[AI Service] Gemini API call failed, falling back to deterministic template:', err.message);
    }
  }

  // Deterministic, non-LLM fallback narrative
  const isPublic = exposure.toLowerCase().includes('internet');
  const isAsymmetric = ['rsa', 'ecc', 'ecdhe', 'ecdsa', 'dh'].some(x => algorithm.toLowerCase().includes(x));

  let narrative = '';
  if (isAsymmetric) {
    narrative = `The asset '${assetName}' employs ${algorithm} for ${useCase}. Under Shor's algorithm, a cryptographically relevant quantum computer (CRQC) will solve the underlying mathematical hard problem (integer factorization / discrete logarithms) in polynomial time. `;
    if (isPublic) {
      narrative += `Because this endpoint is public-facing and protects data requiring ${confidentialityYears} years of confidentiality, an adversary executing an optical tap can capture the ciphertext today and store it for retrospective decryption (Harvest Now, Decrypt Later). `;
    } else {
      narrative += `Even on internal networks, lateral harvesting of credentials and sensitive payloads creates significant long-term liability. `;
    }
    narrative += `Immediate transition toward NIST FIPS 203 (ML-KEM) or FIPS 204 (ML-DSA) via hybrid key exchange is advised.`;
  } else {
    narrative = `The asset '${assetName}' uses ${algorithm}. Symmetric ciphers are not vulnerable to polynomial-time Shor's algorithm, but Grover's algorithm provides a quadratic speedup that halves the effective bit security. For high-assurance long-lived data, key sizes of 256 bits (AES-256) are recommended to maintain a 128-bit quantum security margin.`;
  }

  return {
    source: 'deterministic_engine',
    explanation: narrative
  };
}
