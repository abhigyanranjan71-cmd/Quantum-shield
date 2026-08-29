import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Calendar, Shield, HardDrive, AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Asset } from '@/types';
import { getAsset } from '@/services/api';
import RiskBadge from '@/components/common/RiskBadge';
import RiskScore from '@/components/common/RiskScore';
import RiskBreakdown from '@/components/assets/RiskBreakdown';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAsset = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await getAsset(id);
        if (data) {
          setAsset(data);
        } else {
          setError('Asset not found');
        }
      } catch (err) {
        setError('Failed to load asset details');
      } finally {
        setLoading(false);
      }
    };
    loadAsset();
  }, [id]);

  if (loading) return <LoadingState message="Loading asset details..." />;
  if (error || !asset) return <ErrorState message={error || 'Asset not found'} onRetry={() => navigate('/assets')} />;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div>
        <button 
          onClick={() => navigate('/assets')}
          className="flex items-center text-gray-400 hover:text-white transition-colors mb-4 text-sm"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Assets
        </button>
        
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-2xl font-bold text-white">{asset.name}</h1>
              <RiskBadge level={asset.riskLevel} />
              <span className="px-2 py-1 bg-surface-200 text-gray-300 text-xs font-medium rounded border border-surface-300">
                {asset.type}
              </span>
            </div>
            <p className="text-gray-400 text-sm">ID: {asset.id}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-surface-100 rounded-lg border border-surface-200 p-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium text-white mb-1">Overall Risk Score</h2>
              <p className="text-sm text-gray-400">Calculated based on cryptography, sensitivity, lifetime, and exposure.</p>
            </div>
            <RiskScore score={asset.overallScore} size="lg" showLabel />
          </div>

          <div className="bg-surface-100 rounded-lg border border-surface-200 p-6">
            <h3 className="text-md font-medium text-white mb-4">Asset Properties</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <PropertyCard label="Algorithm" value={asset.algorithm} />
              <PropertyCard label="Key Size" value={asset.keySize} />
              <PropertyCard label="Sensitivity" value={asset.sensitivity} className="capitalize" />
              <PropertyCard label="Conf. Lifetime" value={asset.lifetime} className="capitalize" />
              <PropertyCard label="Exposure" value={asset.exposure} className="capitalize" />
            </div>
          </div>

          <div className="bg-surface-100 rounded-lg border border-surface-200 p-6">
            <h3 className="text-md font-medium text-white mb-4">Risk Breakdown</h3>
            <RiskBreakdown 
              cryptoRisk={asset.cryptoRisk}
              sensitivityRisk={asset.sensitivityRisk}
              lifetimeRisk={asset.lifetimeRisk}
              exposureRisk={asset.exposureRisk}
              overallScore={asset.overallScore}
            />
          </div>

          <div className="bg-surface-100 rounded-lg border border-surface-200 p-6">
            <h3 className="text-md font-medium text-white flex items-center mb-3">
              <AlertTriangle className="w-5 h-5 text-brand-500 mr-2" />
              Why is this risky?
            </h3>
            <div className="p-4 bg-surface-200 rounded-md border border-surface-300">
              <p className="text-gray-300 text-sm leading-relaxed">{asset.explanation}</p>
            </div>
          </div>

          <div className="bg-surface-100 rounded-lg border border-brand-500/30 p-6">
            <h3 className="text-md font-medium text-white flex items-center mb-3">
              <ShieldCheck className="w-5 h-5 text-brand-400 mr-2" />
              How to Prevent Attacks & Protect This Asset
            </h3>
            <div className="space-y-3">
              {(asset.preventionStrategies && asset.preventionStrategies.length > 0 ? asset.preventionStrategies : [
                "Deploy Hybrid Post-Quantum Key Encapsulation (X25519 + ML-KEM-768) immediately on transport channels to prevent Harvest Now, Decrypt Later adversaries.",
                "Enforce Ephemeral Key Exchange with Perfect Forward Secrecy (PFS) so archived ciphertext cannot be retroactively exposed.",
                "Upgrade symmetric keys from AES-128 to AES-256 to counter Grover's quantum search speedup.",
                "Isolate sensitive workloads using Zero-Trust network micro-segmentation and egress firewalling."
              ]).map((strategy, idx) => (
                <div key={idx} className="flex items-start text-sm text-gray-300 gap-3 p-3 bg-surface-200 rounded border border-surface-300">
                  <span className="text-brand-400 font-bold mt-0.5">•</span>
                  <span>{strategy}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - 1/3 */}
        <div className="space-y-6">
          <div className="bg-surface-100 rounded-lg border border-surface-200 p-6">
            <h3 className="text-md font-medium text-white mb-4">Recommended Action</h3>
            <div className="mb-4">
              <RiskBadge level={asset.riskLevel} />
            </div>
            <p className="text-gray-300 text-sm mb-6 leading-relaxed">
              {asset.recommendation}
            </p>
            <button 
              onClick={() => navigate('/pqc-advisor')}
              className="w-full py-2 px-4 bg-brand-600 hover:bg-brand-500 text-white rounded-md text-sm font-medium transition-colors flex items-center justify-center"
            >
              View PQC Recommendation
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </div>

          <div className="bg-surface-100 rounded-lg border border-surface-200 p-6">
            <h3 className="text-md font-medium text-white mb-4">Asset Metadata</h3>
            <div className="space-y-4">
              <MetadataRow icon={<Calendar className="w-4 h-4" />} label="Created" value={new Date(asset.createdAt).toLocaleDateString()} />
              <MetadataRow icon={<Shield className="w-4 h-4" />} label="Type" value={asset.type} />
              <MetadataRow icon={<HardDrive className="w-4 h-4" />} label="Size" value={asset.size || 'N/A'} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PropertyCard({ label, value, className = '' }: { label: string, value: string | number, className?: string }) {
  return (
    <div className="p-3 bg-surface-200 rounded border border-surface-300">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-sm font-medium text-white ${className}`}>{value}</div>
    </div>
  );
}

function MetadataRow({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <div className="flex items-center text-gray-400">
        <span className="mr-2">{icon}</span>
        {label}
      </div>
      <div className="text-white font-medium capitalize">{value}</div>
    </div>
  );
}
