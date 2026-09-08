import { env } from '../config/env.js';

class SecurityEngineClient {
  constructor(baseUrl = env.SECURITY_ENGINE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async _request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout || 8000);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(options.headers || {})
        }
      });

      clearTimeout(timeoutId);

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMsg = data.detail || data.error || `Security engine returned HTTP ${response.status}`;
        const error = new Error(errorMsg);
        error.statusCode = response.status;
        throw error;
      }

      return data;
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        const timeoutErr = new Error('Security analysis engine timed out (exceeded 8 seconds).');
        timeoutErr.statusCode = 504;
        throw timeoutErr;
      }
      throw err;
    }
  }

  async checkHealth() {
    return this._request('/health', { method: 'GET', timeout: 3000 });
  }

  async analyzeAsset(payload) {
    return this._request('/analyze/asset', {
      method: 'POST',
      body: JSON.stringify({
        asset_id: payload.assetCode || payload.id,
        name: payload.name,
        asset_type: payload.assetType,
        algorithm: payload.algorithm,
        key_size: payload.keySize,
        crypto_use_case: payload.cryptoUseCase,
        sensitivity: payload.sensitivity,
        confidentiality_years: payload.confidentialityYears,
        exposure: payload.exposure,
        dependencies: payload.dependencies || [],
        description: payload.description
      })
    });
  }

  async scanTLS(target, options = {}) {
    return this._request('/analyze/tls', {
      method: 'POST',
      timeout: 10000,
      body: JSON.stringify({
        target,
        port: options.port || 443,
        sensitivity: options.sensitivity || 'High',
        confidentiality_years: options.confidentialityYears || 10,
        exposure: options.exposure || 'Internet-facing',
        asset_id: options.assetCode
      })
    });
  }

  async assessPQCReadiness(assets) {
    return this._request('/analyze/pqc-readiness', {
      method: 'POST',
      body: JSON.stringify({ assets })
    });
  }
}

export const securityEngine = new SecurityEngineClient();
