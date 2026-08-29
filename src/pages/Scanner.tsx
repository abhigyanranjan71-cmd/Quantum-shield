import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ScannerForm from '@/components/scanner/ScannerForm';
import ScanProgress from '@/components/scanner/ScanProgress';
import RiskScore from '@/components/common/RiskScore';
import RiskBadge from '@/components/common/RiskBadge';
import RiskBreakdown from '@/components/assets/RiskBreakdown';
import { analyzeAsset } from '@/services/api';
import usePageTitle from '@/hooks/usePageTitle';
import { AnalyzeAssetInput, Asset, ScanStep } from '@/types';
import { Info, ShieldCheck } from 'lucide-react';

const SCAN_STEPS: ScanStep[] = [
  { label: 'Collecting metadata', status: 'pending' },
  { label: 'Analyzing cryptographic posture', status: 'pending' },
  { label: 'Assessing data sensitivity', status: 'pending' },
  { label: 'Evaluating confidentiality lifetime', status: 'pending' },
  { label: 'Calculating risk', status: 'pending' }
];

const Scanner: React.FC = () => {
  usePageTitle('New Asset Scan');
  const navigate = useNavigate();

  const [isScanning, setIsScanning] = useState(false);
  const [scanSteps, setScanSteps] = useState<ScanStep[]>(SCAN_STEPS);
  const [currentStep, setCurrentStep] = useState(0);
  const [result, setResult] = useState<Asset | null>(null);

  const handleScan = async (input: AnalyzeAssetInput) => {
    setIsScanning(true);
    setResult(null);
    setCurrentStep(0);
    
    // Reset steps
    setScanSteps(SCAN_STEPS.map(step => ({ ...step, status: 'pending' })));

    // Simulate scanning animation
    for (let i = 0; i < SCAN_STEPS.length; i++) {
      setCurrentStep(i);
      setScanSteps(prev => 
        prev.map((step, index) => 
          index === i ? { ...step, status: 'running' } : 
          index < i ? { ...step, status: 'completed' } : step
        )
      );
      
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    setScanSteps(prev => prev.map(step => ({ ...step, status: 'completed' })));
    setCurrentStep(SCAN_STEPS.length);

    try {
      const assetResult = await analyzeAsset(input);
      setResult(assetResult);
    } catch (error) {
      console.error('Scan failed:', error);
      // In a real app, handle error state here
    } finally {
      setIsScanning(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setIsScanning(false);
    setScanSteps(SCAN_STEPS);
    setCurrentStep(0);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Asset Scanner</h1>
        <p className="text-gray-400 mt-1">
          Analyze cryptographic metadata and assess future security risk.
        </p>
      </header>

      {!isScanning && !result ? (
        <div className="bg-[#1e2130] rounded-xl border border-gray-800 p-6">
          <ScannerForm onSubmit={handleScan} isScanning={isScanning} />
        </div>
      ) : isScanning ? (
        <div className="bg-[#1e2130] rounded-xl border border-gray-800 p-8 flex flex-col items-center justify-center min-h-[400px]">
          <h2 className="text-xl font-semibold text-white mb-8">Scanning Asset...</h2>
          <div className="w-full max-w-md">
            <ScanProgress steps={scanSteps} currentStep={currentStep} />
          </div>
        </div>
      ) : result ? (
        <div className="bg-[#1e2130] rounded-xl border border-gray-800 overflow-hidden">
          {/* Demo Banner */}
          <div className="bg-[#6366f1]/10 border-b border-[#6366f1]/20 px-6 py-3 flex items-center">
            <Info className="w-5 h-5 text-[#6366f1] mr-2 flex-shrink-0" />
            <p className="text-sm text-[#a5b4fc]">
              <strong>Demo Analysis:</strong> This is a simulated result based on your inputs, not a real cryptographic scan.
            </p>
          </div>

          <div className="p-6">
            <div className="flex flex-col md:flex-row gap-8">
              <div className="flex-shrink-0 flex flex-col items-center">
                <RiskScore score={result.overallScore} size="lg" />
                <div className="mt-3">
                  <RiskBadge level={result.riskLevel} />
                </div>
              </div>
              
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white mb-1">{result.name}</h2>
                <p className="text-gray-400 mb-6">Type: {result.type} • Algorithm: {result.algorithm}</p>
                
                <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">
                  Risk Breakdown
                </h3>
                <RiskBreakdown 
                  cryptoRisk={result.cryptoRisk}
                  sensitivityRisk={result.sensitivityRisk}
                  lifetimeRisk={result.lifetimeRisk}
                  exposureRisk={result.exposureRisk}
                  overallScore={result.overallScore}
                />
                
                <div className="mt-6 p-4 bg-[#1a1d27] rounded-lg border border-gray-800">
                  <h4 className="text-sm font-medium text-white mb-2">Recommendation</h4>
                  <p className="text-sm text-gray-400">
                    {result.recommendation || (result.overallScore >= 75 
                      ? "Immediate action required. This asset uses algorithms vulnerable to quantum attacks and has a confidentiality lifetime extending into the quantum risk window." 
                      : result.overallScore >= 50
                      ? "Plan for migration. The cryptographic posture presents medium-high risk. Consider upgrading to quantum-safe alternatives in the next cycle."
                      : "Risk is currently manageable, but continuous monitoring is advised as quantum computing capabilities advance.")}
                  </p>
                </div>

                {/* Attacker Prevention Strategies */}
                <div className="mt-4 p-4 bg-[#1a1d27] rounded-lg border border-brand-500/30">
                  <div className="flex items-center gap-2 mb-3">
                    <ShieldCheck className="w-5 h-5 text-brand-400" />
                    <h4 className="text-sm font-semibold text-white">How to Prevent Attacks & Protect This Asset</h4>
                  </div>
                  <ul className="space-y-2">
                    {(result.preventionStrategies && result.preventionStrategies.length > 0 ? result.preventionStrategies : [
                      "Deploy Hybrid Post-Quantum Key Encapsulation (X25519 + ML-KEM-768) to block Harvest Now, Decrypt Later adversaries.",
                      "Enforce Ephemeral Key Exchange with Perfect Forward Secrecy (PFS) so past recorded traffic cannot be retroactively decrypted.",
                      "Upgrade symmetric keys from AES-128 to AES-256 to counter Grover's quantum search acceleration.",
                      "Apply strict network micro-segmentation and Zero-Trust egress filtering to prevent adversary wiretapping."
                    ]).map((strategy, idx) => (
                      <li key={idx} className="flex items-start text-xs text-gray-300 gap-2">
                        <span className="text-brand-400 font-bold mt-0.5">•</span>
                        <span>{strategy}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => navigate(`/assets/${result.id}`)}
                    className="flex-1 py-2 px-4 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-lg text-sm font-medium transition-colors text-center"
                  >
                    View Full Details
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex-1 py-2 px-4 bg-[#252836] hover:bg-gray-700 border border-gray-600 text-white rounded-lg text-sm font-medium transition-colors text-center"
                  >
                    Scan Another Asset
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default Scanner;
