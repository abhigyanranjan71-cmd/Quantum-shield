import React, { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { SimulationInput, SimulationResult, Algorithm, Sensitivity, Lifetime, Exposure } from '@/types';
import { simulateFutureRisk } from '@/services/api';
import Timeline from '@/components/simulator/Timeline';
import SimulationResultDisplay from '@/components/simulator/SimulationResult';
import LoadingState from '@/components/common/LoadingState';

export default function Simulator() {
  const [input, setInput] = useState<SimulationInput>({
    algorithm: 'RSA-2048' as Algorithm,
    keySize: 2048,
    sensitivity: 'HIGH' as Sensitivity,
    lifetime: 'YEARS_10' as Lifetime,
    exposure: 'INTERNAL' as Exposure,
  });
  
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await simulateFutureRisk(input);
      setResult(res);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto text-white">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Future Risk Simulator</h1>
        <p className="text-gray-400">Explore how long-lived encrypted data may be affected by future cryptographic threats.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-surface-100 rounded-lg p-6 border border-surface-200">
          <form onSubmit={handleSimulate} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Algorithm</label>
              <select 
                value={input.algorithm}
                onChange={(e) => setInput({ ...input, algorithm: e.target.value as Algorithm })}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="RSA-2048">RSA-2048</option>
                <option value="RSA-3072">RSA-3072</option>
                <option value="ECC">ECC</option>
                <option value="AES-128">AES-128</option>
                <option value="AES-256">AES-256</option>
                <option value="SHA-256">SHA-256</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Key Size</label>
              <input 
                type="number"
                value={input.keySize}
                onChange={(e) => setInput({ ...input, keySize: parseInt(e.target.value) })}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Sensitivity</label>
              <select 
                value={input.sensitivity}
                onChange={(e) => setInput({ ...input, sensitivity: e.target.value as Sensitivity })}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Confidentiality Lifetime</label>
              <select 
                value={input.lifetime}
                onChange={(e) => setInput({ ...input, lifetime: e.target.value as Lifetime })}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="DAYS">Days</option>
                <option value="MONTHS">Months</option>
                <option value="YEARS_1">1 Year</option>
                <option value="YEARS_5">5 Years</option>
                <option value="YEARS_10">10 Years</option>
                <option value="FOREVER">Forever</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Exposure</label>
              <select 
                value={input.exposure}
                onChange={(e) => setInput({ ...input, exposure: e.target.value as Exposure })}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="INTERNAL">Internal</option>
                <option value="EXTERNAL">External</option>
                <option value="PUBLIC">Public</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-medium py-2 px-4 rounded transition-colors disabled:opacity-50"
            >
              <FlaskConical size={18} />
              Simulate Future Risk
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {isLoading ? (
            <div className="h-64 flex items-center justify-center bg-surface-100 rounded-lg border border-surface-200">
              <LoadingState message="Running simulation scenario..." />
            </div>
          ) : result ? (
            <div className="space-y-6">
              <div className="bg-surface-100 rounded-lg p-6 border border-surface-200">
                <h3 className="text-xl font-semibold mb-4 text-white">Scenario Simulation Results</h3>
                <SimulationResultDisplay result={result} />
              </div>
              
              <div className="bg-surface-100 rounded-lg p-6 border border-surface-200">
                <h3 className="text-xl font-semibold mb-4 text-white">Threat Timeline</h3>
                <Timeline events={result.timelineEvents} />
              </div>

              <div className="p-4 bg-brand-500/10 border border-brand-500/30 rounded-lg text-sm text-brand-200">
                <p><strong>Note:</strong> This is a scenario simulation based on current understanding of cryptographic threats. It does not predict specific dates for cryptographic vulnerabilities.</p>
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center bg-surface-100 rounded-lg border border-surface-200 text-gray-400 p-8 text-center">
              <FlaskConical size={48} className="mb-4 opacity-50" />
              <p className="text-lg">Run a simulation to see future risk analysis</p>
              <p className="text-sm mt-2">Adjust the parameters on the left to match your asset's profile.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
