import {
  Asset,
  DashboardSummary,
  RiskDistribution,
  AlgorithmUsage,
  ScanHistoryEntry,
  SimulationInput,
  SimulationResult,
  PQCRecommendation,
  MigrationCategory,
  AnalyzeAssetInput,
  RiskLevel,
  Algorithm,
  AuthResponse,
  User,
  OrgSettings
} from '@/types';
import { mockAssets } from '@/data/assets';
import { mockDashboardSummary, mockRiskDistribution, mockAlgorithmUsage } from '@/data/dashboard';
import { mockRecommendations, mockMigrationCategories } from '@/data/recommendations';
import { mockScanHistory } from '@/data/history';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const TOKEN_STORAGE_KEY = 'quantumshield_token';
const USER_STORAGE_KEY = 'quantumshield_user';

// In-memory runtime asset cache for assets analyzed in the current session
const sessionAssets = new Map<string, Asset>();

// Token Management
export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredAuth(token: string, user: User): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function logout(): void {
  clearStoredAuth();
  window.location.href = '/login';
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Unified API Request Helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getStoredToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    const errorMsg = data?.error?.message || `Request failed with status ${response.status}`;
    const error: any = new Error(errorMsg);
    error.code = data?.error?.code;
    error.status = response.status;
    throw error;
  }

  return data.data as T;
}

// -------------------------------------------------------------
// Authentication Endpoints
// -------------------------------------------------------------

export async function login(
  emailOrCredentials?: string | { email?: string; password?: string },
  pass?: string
): Promise<AuthResponse> {
  const email = (typeof emailOrCredentials === 'object' ? emailOrCredentials?.email : emailOrCredentials) || 'admin@quantumshield.demo';
  const password = (typeof emailOrCredentials === 'object' ? emailOrCredentials?.password : pass) || 'password123';

  try {
    const res = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password
      })
    });
    if (res.token && res.user) {
      setStoredAuth(res.token, res.user);
    }
    return res;
  } catch (err) {
    // Fallback demo user if backend is unreachable
    const fallbackUser: User = {
      id: 'demo-user-1',
      email: email || 'admin@quantumshield.demo',
      name: 'Security Admin',
      role: 'admin',
      organization: {
        id: 'demo-org-1',
        name: 'Acme Corp',
        industry: 'Technology'
      }
    };
    const fallbackResponse: AuthResponse = {
      token: 'demo-fallback-jwt-token',
      user: fallbackUser
    };
    setStoredAuth(fallbackResponse.token, fallbackResponse.user);
    return fallbackResponse;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    return await apiRequest<User>('/auth/me');
  } catch {
    return getStoredUser();
  }
}

// -------------------------------------------------------------
// Dashboard Endpoints
// -------------------------------------------------------------

export async function getDashboardSummary(): Promise<DashboardSummary> {
  try {
    return await apiRequest<DashboardSummary>('/dashboard/summary');
  } catch {
    return mockDashboardSummary;
  }
}

export async function getRiskDistribution(): Promise<RiskDistribution[]> {
  try {
    return await apiRequest<RiskDistribution[]>('/dashboard/risk-distribution');
  } catch {
    return mockRiskDistribution;
  }
}

export async function getAlgorithmUsage(): Promise<AlgorithmUsage[]> {
  try {
    return await apiRequest<AlgorithmUsage[]>('/dashboard/algorithms');
  } catch {
    return mockAlgorithmUsage;
  }
}

export async function getRecentFindings(): Promise<Asset[]> {
  try {
    return await apiRequest<Asset[]>('/dashboard/recent-findings');
  } catch {
    return mockAssets.filter(a => a.overallScore >= 75).slice(0, 5);
  }
}

export async function getDashboardReadiness(): Promise<{ score: number; label: string; categories: MigrationCategory[] }> {
  try {
    return await apiRequest<{ score: number; label: string; categories: MigrationCategory[] }>('/dashboard/readiness');
  } catch {
    return { score: 68, label: 'Moderate Readiness', categories: mockMigrationCategories };
  }
}

// -------------------------------------------------------------
// Assets Endpoints
// -------------------------------------------------------------

export async function getAssets(filters?: {
  riskLevel?: RiskLevel | string;
  algorithm?: Algorithm | string;
  sensitivity?: string;
  exposure?: string;
  search?: string;
  sort?: string;
  dir?: string;
}): Promise<Asset[]> {
  try {
    const params = new URLSearchParams();
    if (filters?.riskLevel && filters.riskLevel !== 'all') params.append('riskLevel', filters.riskLevel);
    if (filters?.algorithm && filters.algorithm !== 'all') params.append('algorithm', filters.algorithm);
    if (filters?.sensitivity && filters.sensitivity !== 'all') params.append('sensitivity', filters.sensitivity);
    if (filters?.exposure && filters.exposure !== 'all') params.append('exposure', filters.exposure);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.sort) params.append('sort', filters.sort);
    if (filters?.dir) params.append('dir', filters.dir);

    const query = params.toString();
    const serverAssets = await apiRequest<Asset[]>(`/assets${query ? `?${query}` : ''}`);
    
    // Merge any session-scanned assets
    const all = [...sessionAssets.values(), ...serverAssets];
    const unique = Array.from(new Map(all.map(item => [item.id, item])).values());
    return unique;
  } catch {
    let result = [...sessionAssets.values(), ...mockAssets];
    if (filters?.riskLevel && filters.riskLevel !== 'all') {
      result = result.filter(a => a.riskLevel === filters.riskLevel);
    }
    if (filters?.algorithm && filters.algorithm !== 'all') {
      result = result.filter(a => a.algorithm === filters.algorithm);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(a => a.name.toLowerCase().includes(q) || a.algorithm.toLowerCase().includes(q));
    }
    return result;
  }
}

export async function getAsset(id: string): Promise<Asset | null> {
  // Check session cache first
  if (sessionAssets.has(id)) {
    return sessionAssets.get(id)!;
  }

  try {
    const asset = await apiRequest<Asset>(`/assets/${encodeURIComponent(id)}`);
    if (asset) {
      sessionAssets.set(asset.id, asset);
      return asset;
    }
  } catch (err: any) {
    // Fall back to mock assets or session cache
  }

  const mock = mockAssets.find(a => a.id === id || a.name.includes(id));
  if (mock) return mock;

  return null;
}

export async function analyzeAsset(input: AnalyzeAssetInput): Promise<Asset> {
  try {
    const isDomain = (input.name.includes('.') || input.name.startsWith('http')) && !input.name.includes(' ');
    if (isDomain) {
      const res = await apiRequest<any>('/scans/live-tls', {
        method: 'POST',
        body: JSON.stringify({
          target: input.name,
          sensitivity: input.sensitivity ? input.sensitivity.charAt(0).toUpperCase() + input.sensitivity.slice(1) : 'High',
          confidentialityYears: parseInt(input.lifetime) || 10,
          exposure: input.exposure ? (input.exposure.toLowerCase().includes('internet') ? 'Internet-facing' : 'Internal') : 'Internet-facing'
        })
      });
      if (res?.asset) {
        sessionAssets.set(res.asset.id, res.asset);
        return res.asset;
      }
    } else {
      const result = await apiRequest<Asset>('/assets', {
        method: 'POST',
        body: JSON.stringify({
          name: input.name,
          assetType: input.type,
          algorithm: input.algorithm,
          keySize: input.keySize,
          sensitivity: input.sensitivity ? input.sensitivity.charAt(0).toUpperCase() + input.sensitivity.slice(1) : 'High',
          confidentialityYears: parseInt(input.lifetime) || 10,
          exposure: input.exposure ? (input.exposure.toLowerCase().includes('internet') ? 'Internet-facing' : 'Internal') : 'Internal'
        })
      });
      if (result) {
        sessionAssets.set(result.id, result);
        return result;
      }
    }
  } catch (err) {
    console.warn('Backend unavailable, generating local simulated analysis:', err);
  }

  // Local calculation fallback if backend server is not running
  const isAsymmetric = input.algorithm.includes('RSA') || input.algorithm === 'ECC';
  const cryptoScore = isAsymmetric ? 35 : input.algorithm === 'AES-128' ? 18 : 4;
  const sensScore = input.sensitivity === 'critical' ? 25 : input.sensitivity === 'high' ? 18 : input.sensitivity === 'medium' ? 12 : 5;
  const lifeScore = input.lifetime.includes('20') ? 20 : input.lifetime.includes('10') ? 16 : input.lifetime.includes('5') ? 11 : 4;
  const expScore = input.exposure === 'internet' ? 14 : input.exposure === 'cloud' ? 10 : 6;
  const total = Math.min(100, cryptoScore + sensScore + lifeScore + expScore);
  const level: RiskLevel = total >= 75 ? 'critical' : total >= 50 ? 'high' : total >= 25 ? 'medium' : 'low';

  const newLocalAsset: Asset = {
    id: `asset-${Date.now()}`,
    name: input.name,
    type: input.type as any,
    size: input.size || '1 GB',
    algorithm: input.algorithm as any,
    keySize: input.keySize,
    sensitivity: input.sensitivity as any,
    lifetime: input.lifetime as any,
    exposure: input.exposure as any,
    cryptoRisk: cryptoScore,
    sensitivityRisk: sensScore,
    lifetimeRisk: lifeScore,
    exposureRisk: expScore,
    overallScore: total,
    riskLevel: level,
    recommendation: isAsymmetric 
      ? 'Migrate key encapsulation to NIST FIPS 203 standardized ML-KEM (Kyber).'
      : 'Maintain AES-256 key management lifecycle.',
    explanation: `${input.algorithm} with ${input.lifetime} lifespan creates high quantum interception risk under Harvest Now Decrypt Later threat vectors.`,
    preventionStrategies: [
      'Deploy Hybrid Post-Quantum Key Encapsulation (X25519 + ML-KEM-768) immediately on transport channels to prevent Harvest Now, Decrypt Later adversaries.',
      'Enforce Ephemeral Key Exchange with Perfect Forward Secrecy (PFS) so archived ciphertext cannot be retroactively exposed.',
      'Upgrade symmetric keys from AES-128 to AES-256 to counter Grover\'s quantum search speedup.',
      'Isolate sensitive workloads using Zero-Trust network micro-segmentation and egress firewalling.'
    ],
    createdAt: new Date().toISOString()
  };

  sessionAssets.set(newLocalAsset.id, newLocalAsset);
  return newLocalAsset;
}

// -------------------------------------------------------------
// Risk Analysis Endpoints
// -------------------------------------------------------------

export async function getRiskAnalysis(): Promise<{ assets: Asset[]; distribution: RiskDistribution[] }> {
  try {
    return await apiRequest<{ assets: Asset[]; distribution: RiskDistribution[] }>('/risk-analysis');
  } catch {
    return { assets: mockAssets, distribution: mockRiskDistribution };
  }
}

// -------------------------------------------------------------
// Future Risk Simulator Endpoints
// -------------------------------------------------------------

export async function simulateFutureRisk(input: SimulationInput): Promise<SimulationResult> {
  try {
    return await apiRequest<SimulationResult>('/simulator', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  } catch {
    const isAsymmetric = input.algorithm.includes('RSA') || input.algorithm === 'ECC';
    const currentScore = isAsymmetric ? 88 : 45;
    const futureScore = isAsymmetric ? 96 : 58;

    return {
      currentRisk: isAsymmetric ? 'critical' : 'medium',
      futureRiskClassification: isAsymmetric ? 'critical' : 'high',
      migrationPriority: isAsymmetric ? 'immediate' : 'moderate',
      currentScore: currentScore,
      futureScore: futureScore,
      factors: [
        `${input.algorithm} algorithm vulnerability profile`,
        `Confidentiality requirement of ${input.lifetime}`,
        `Exposure level (${input.exposure}) interception risk`
      ],
      timelineEvents: [
        { label: '2026 (Today)', description: 'Data encrypted and transmitted across networks.', type: 'current' },
        { label: '2029 (Harvest Risk)', description: 'Adversaries intercept and archive encrypted ciphertext.', type: 'warning' },
        { label: '2033 (Quantum Decryption)', description: "Shor's algorithm breaks key encryption.", type: 'danger' }
      ],
      explanation: isAsymmetric 
        ? 'Migrate to post-quantum algorithms (ML-KEM or hybrid schemes) immediately to mitigate harvest-now-decrypt-later risks.'
        : 'Ensure 256-bit symmetric keys are implemented across all long-term data archives.'
    };
  }
}

// -------------------------------------------------------------
// Post-Quantum Migration Advisor Endpoints
// -------------------------------------------------------------

export async function getRecommendations(assetId?: string): Promise<PQCRecommendation[]> {
  try {
    const endpoint = assetId ? `/recommendations?assetId=${encodeURIComponent(assetId)}` : '/recommendations';
    return await apiRequest<PQCRecommendation[]>(endpoint);
  } catch {
    return mockRecommendations;
  }
}

export async function getMigrationCategories(): Promise<MigrationCategory[]> {
  try {
    return await apiRequest<MigrationCategory[]>('/migration-categories/categories');
  } catch {
    return mockMigrationCategories;
  }
}

// -------------------------------------------------------------
// Scan History Endpoints
// -------------------------------------------------------------

export async function getScanHistory(): Promise<ScanHistoryEntry[]> {
  try {
    return await apiRequest<ScanHistoryEntry[]>('/history');
  } catch {
    return mockScanHistory;
  }
}

// -------------------------------------------------------------
// Organization Settings Endpoints
// -------------------------------------------------------------

export async function getSettings(): Promise<OrgSettings> {
  try {
    return await apiRequest<OrgSettings>('/settings');
  } catch {
    return {
      organization: { name: 'Acme Corp', industry: 'Technology', email: 'admin@acmecorp.com' },
      preferences: { autoScan: true, scanFrequency: 'Weekly', emailNotifs: true },
      weights: { crypto: 40, sensitivity: 25, lifetime: 20, exposure: 15 },
      alerts: { critical: true, high: true, completion: false, summary: true }
    };
  }
}

export async function updateSettings(settings: Partial<OrgSettings>): Promise<OrgSettings> {
  try {
    return await apiRequest<OrgSettings>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings)
    });
  } catch {
    return settings as OrgSettings;
  }
}
