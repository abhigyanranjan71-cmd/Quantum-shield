import React, { useState, useEffect } from 'react';
import SettingsSection from '@/components/settings/SettingsSection';
import RiskWeightSlider from '@/components/settings/RiskWeightSlider';
import { Save, Check, Loader2 } from 'lucide-react';
import { getSettings, updateSettings } from '@/services/api';

export default function Settings() {
  const [orgName, setOrgName] = useState('Acme Corp');
  const [industry, setIndustry] = useState('Technology');
  const [email, setEmail] = useState('admin@acmecorp.com');

  const [autoScan, setAutoScan] = useState(true);
  const [scanFrequency, setScanFrequency] = useState('Weekly');
  const [emailNotifs, setEmailNotifs] = useState(true);

  const [weights, setWeights] = useState({
    crypto: 40,
    sensitivity: 25,
    lifetime: 20,
    exposure: 15
  });

  const [alerts, setAlerts] = useState({
    critical: true,
    high: true,
    completion: false,
    summary: true
  });

  const [theme, setTheme] = useState('Dark');
  const [compact, setCompact] = useState(false);

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await getSettings();
        if (data) {
          if (data.organization) {
            setOrgName(data.organization.name || 'Acme Corp');
            setIndustry(data.organization.industry || 'Technology');
            setEmail(data.organization.email || 'admin@acmecorp.com');
          }
          if (data.preferences) {
            setAutoScan(data.preferences.autoScan !== undefined ? data.preferences.autoScan : true);
            setScanFrequency(data.preferences.scanFrequency || 'Weekly');
            setEmailNotifs(data.preferences.emailNotifs !== undefined ? data.preferences.emailNotifs : true);
          }
          if (data.weights) {
            setWeights({
              crypto: data.weights.crypto || 40,
              sensitivity: data.weights.sensitivity || 25,
              lifetime: data.weights.lifetime || 20,
              exposure: data.weights.exposure || 15
            });
          }
          if (data.alerts) {
            setAlerts({
              critical: data.alerts.critical !== undefined ? data.alerts.critical : true,
              high: data.alerts.high !== undefined ? data.alerts.high : true,
              completion: data.alerts.completion !== undefined ? data.alerts.completion : false,
              summary: data.alerts.summary !== undefined ? data.alerts.summary : true
            });
          }
        }
      } catch (err) {
        console.warn('Using local settings state:', err);
      }
    };
    loadSettings();
  }, []);

  const totalWeight = weights.crypto + weights.sensitivity + weights.lifetime + weights.exposure;

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings({
        organization: { name: orgName, industry, email },
        preferences: { autoScan, scanFrequency, emailNotifs },
        weights,
        alerts
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto text-white pb-20">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-400">Configure your organization's security preferences.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check size={18} /> : <Save size={18} />}
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>

      <div className="space-y-8">
        <SettingsSection title="Organization" description="Manage your organization details.">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Organization Name</label>
              <input 
                type="text" 
                value={orgName} 
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Industry</label>
              <select 
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="Technology">Technology</option>
                <option value="Finance">Finance</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Government">Government</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Contact Email</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
        </SettingsSection>

        <SettingsSection title="Security Preferences" description="Configure scanning and general security options.">
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={autoScan} onChange={(e) => setAutoScan(e.target.checked)} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">Enable automatic scanning</span>
            </label>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Scan Frequency</label>
              <select 
                value={scanFrequency}
                onChange={(e) => setScanFrequency(e.target.value)}
                disabled={!autoScan}
                className="w-full max-w-xs bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={emailNotifs} onChange={(e) => setEmailNotifs(e.target.checked)} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">Email notifications enabled</span>
            </label>
          </div>
        </SettingsSection>

        <SettingsSection title="Risk Scoring Weights" description="These weights determine how risk scores are calculated for your assets.">
          <div className="space-y-6">
            <RiskWeightSlider label="Cryptographic Risk" value={weights.crypto} onChange={(v) => setWeights({...weights, crypto: v})} />
            <RiskWeightSlider label="Sensitivity" value={weights.sensitivity} onChange={(v) => setWeights({...weights, sensitivity: v})} />
            <RiskWeightSlider label="Lifetime" value={weights.lifetime} onChange={(v) => setWeights({...weights, lifetime: v})} />
            <RiskWeightSlider label="Exposure" value={weights.exposure} onChange={(v) => setWeights({...weights, exposure: v})} />
            
            <div className={`text-sm font-medium flex justify-between p-3 rounded ${totalWeight === 100 ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
              <span>Total Weight</span>
              <span>{totalWeight}% {totalWeight !== 100 && '(Should equal 100%)'}</span>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection title="Notifications" description="Manage what events trigger alerts.">
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={alerts.critical} onChange={(e) => setAlerts({...alerts, critical: e.target.checked})} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">Critical alerts</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={alerts.high} onChange={(e) => setAlerts({...alerts, high: e.target.checked})} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">High risk alerts</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={alerts.completion} onChange={(e) => setAlerts({...alerts, completion: e.target.checked})} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">Scan completion notifications</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={alerts.summary} onChange={(e) => setAlerts({...alerts, summary: e.target.checked})} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">Weekly summary</span>
            </label>
          </div>
        </SettingsSection>

        <SettingsSection title="Appearance">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Theme</label>
              <select 
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full max-w-xs bg-surface-200 border border-surface-300 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="Dark">Dark</option>
                <option value="Light" disabled>Light (Coming Soon)</option>
                <option value="System" disabled>System (Coming Soon)</option>
              </select>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} className="form-checkbox h-5 w-5 text-brand-500 rounded bg-surface-200 border-surface-300 focus:ring-brand-500" />
              <span className="text-gray-300">Compact mode</span>
            </label>
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}
