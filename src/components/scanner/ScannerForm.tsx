import React, { useState } from 'react';
import { Scan } from 'lucide-react';
import { AnalyzeAssetInput } from '@/types';

interface ScannerFormProps {
  onSubmit: (data: AnalyzeAssetInput) => void;
  isScanning: boolean;
}

const ScannerForm: React.FC<ScannerFormProps> = ({ onSubmit, isScanning }) => {
  const [formData, setFormData] = useState<AnalyzeAssetInput>({
    name: '',
    type: 'database',
    size: '',
    algorithm: 'Unknown',
    keySize: 256,
    sensitivity: 'medium',
    lifetime: '5-10 years',
    exposure: 'internal',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'keySize' ? parseInt(value) || 0 : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.algorithm) {
      onSubmit(formData);
    }
  };

  return (
    <div className="bg-surface-100 p-6 rounded-xl border border-surface-200">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Asset Name *</label>
            <input 
              type="text" 
              name="name" 
              value={formData.name} 
              onChange={handleChange}
              required
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="e.g. User Database"
            />
          </div>
          
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Asset Type</label>
            <select 
              name="type" 
              value={formData.type} 
              onChange={handleChange}
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="database">Database</option>
              <option value="document">Document</option>
              <option value="backup">Backup</option>
              <option value="application">Application</option>
              <option value="api">API</option>
              <option value="certificate">Certificate</option>
              <option value="cloud_storage">Cloud Storage</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Approximate Size</label>
            <input 
              type="text" 
              name="size" 
              value={formData.size} 
              onChange={handleChange}
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="e.g. 500GB"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Cryptographic Algorithm *</label>
            <select 
              name="algorithm" 
              value={formData.algorithm} 
              onChange={handleChange}
              required
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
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

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Key Size (bits)</label>
            <input 
              type="number" 
              name="keySize" 
              value={formData.keySize} 
              onChange={handleChange}
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Data Sensitivity</label>
            <select 
              name="sensitivity" 
              value={formData.sensitivity} 
              onChange={handleChange}
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Confidentiality Lifetime</label>
            <select 
              name="lifetime" 
              value={formData.lifetime} 
              onChange={handleChange}
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="<1 year">&lt;1 year</option>
              <option value="1-5 years">1-5 years</option>
              <option value="5-10 years">5-10 years</option>
              <option value="10-20 years">10-20 years</option>
              <option value="20+ years">20+ years</option>
              <option value="indefinite">Indefinite</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Exposure Level</label>
            <select 
              name="exposure" 
              value={formData.exposure} 
              onChange={handleChange}
              className="w-full bg-surface-200 border border-surface-400 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="offline">Offline</option>
              <option value="internal">Internal</option>
              <option value="cloud">Cloud</option>
              <option value="internet">Internet</option>
              <option value="public">Public</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button 
            type="submit" 
            disabled={isScanning || !formData.name || !formData.algorithm}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isScanning ? (
              <span className="flex items-center gap-2"><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Scanning...</span>
            ) : (
              <span className="flex items-center gap-2"><Scan className="w-5 h-5" /> Analyze Asset</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ScannerForm;
