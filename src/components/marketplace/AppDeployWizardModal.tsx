import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Server as ServerIcon, 
  Globe, 
  ShieldCheck, 
  Database, 
  Key, 
  Sparkles, 
  Code,
  Layers,
  Cpu,
  FileCode2,
  Copy,
  Check
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { AppTemplate } from '@/types';
import { generateToken } from '@/lib/utils';

interface AppDeployWizardModalProps {
  template: AppTemplate | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AppDeployWizardModal: React.FC<AppDeployWizardModalProps> = ({
  template,
  isOpen,
  onClose
}) => {
  const { servers, deployAppTemplate, showToast } = useServerContext();

  const [activeTab, setActiveTab] = useState<'config' | 'compose'>('config');
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const [appName, setAppName] = useState('');
  const [domain, setDomain] = useState('');
  const [port, setPort] = useState(8080);
  const [enableSsl, setEnableSsl] = useState(true);
  const [envContent, setEnvContent] = useState('');
  const [composeYaml, setComposeYaml] = useState('');
  const [isDeploying, setIsDeploying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (template) {
      setAppName(template.slug + '-prod');
      setPort(template.defaultPort);
      setEnvContent(template.defaultEnvVariables);
      setComposeYaml(template.defaultComposeYaml);
      setDomain(`${template.slug}.${servers[0]?.name ? 'app.vortexops.io' : 'local'}`);
      setActiveTab('config');
    }
  }, [template, servers]);

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template || !appName || !serverId) {
      showToast('error', 'Semua field konfigurasi wajib diisi');
      return;
    }

    setIsDeploying(true);
    try {
      await deployAppTemplate({
        templateId: template.id,
        serverId,
        appName,
        domain: domain || undefined,
        port: Number(port),
        envContent,
        enableSsl,
        composeYaml
      });
      onClose();
    } catch (err: any) {
      showToast('error', err.message || 'Deployment stack gagal');
    } finally {
      setIsDeploying(false);
    }
  };

  const handleGenerateDbPassword = () => {
    const newPass = 'Sec_' + generateToken(16) + '!';
    setEnvContent(prev => prev.replace(/PASSWORD=.*$/m, `PASSWORD=${newPass}`));
    showToast('info', 'Password database baru di-generate secara acak!');
  };

  const handleCopyCompose = () => {
    navigator.clipboard.writeText(composeYaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('info', 'Docker Compose YAML disalin ke clipboard');
  };

  if (!isOpen || !template) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <div className="flex items-center gap-3">
          <div className="text-2xl p-2 rounded-xl bg-slate-900 border border-slate-800 shadow-inner">
            {template.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">{template.name}</h2>
              {template.badge && (
                <Badge variant={template.badge.includes('Laravel') ? 'danger' : 'purple'} size="sm">
                  {template.badge}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-400">1-Click Automated Production Stack Deployment</p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-[11px] text-slate-400 font-mono hidden sm:flex items-center gap-2">
            <span>Rekomendasi:</span>
            <span className="text-cyan-400">{template.minRamGb || 1} GB RAM</span>
            <span>•</span>
            <span className="text-purple-400">{template.minCpuCores || 1} CPU Core</span>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isDeploying}
              onClick={handleDeploy}
              leftIcon={<Sparkles className="w-4 h-4 text-slate-950" />}
              className="font-bold shadow-lg shadow-cyan-500/25"
            >
              Deploy Stack Sekarang
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Topology Banner */}
        {template.architectureTopology && (
          <div className="p-3 rounded-xl bg-gradient-to-r from-purple-950/30 to-slate-900 border border-purple-500/30 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono text-purple-300 truncate">
              <Layers className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="font-semibold text-white">Topology:</span>
              <span className="text-purple-300 truncate">{template.architectureTopology}</span>
            </div>
            <div className="flex gap-1 shrink-0">
              {template.tags.slice(0, 3).map(t => (
                <span key={t} className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-[10px] font-mono">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tab Selector */}
        <div className="flex border-b border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={`px-4 py-2 text-xs font-bold transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
              activeTab === 'config'
                ? 'border-purple-500 text-purple-300 bg-purple-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ServerIcon className="w-3.5 h-3.5" />
            <span>Konfigurasi & Kredensial</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('compose')}
            className={`px-4 py-2 text-xs font-bold transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
              activeTab === 'compose'
                ? 'border-cyan-500 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Blueprint & Docker Compose YAML</span>
          </button>
        </div>

        {activeTab === 'config' ? (
          <form onSubmit={handleDeploy} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Target Server */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Target VPS Server *</label>
                <select
                  value={serverId}
                  onChange={e => setServerId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  {servers.map(s => (
                    <option key={s.id} value={s.id}>{s.locationFlag} {s.name} ({s.ip})</option>
                  ))}
                </select>
              </div>

              {/* App Instance Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Instance Container *</label>
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={e => setAppName(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Custom Domain */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Domain / Subdomain (Opsional)</label>
                <input
                  type="text"
                  value={domain}
                  onChange={e => setDomain(e.target.value)}
                  placeholder="e.g. app.mycompany.com"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Port */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Port Upstream Akses *</label>
                <input
                  type="number"
                  required
                  value={port}
                  onChange={e => setPort(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {/* SSL Toggle */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Otomatis Aktifkan Let's Encrypt SSL & Reverse Proxy
                </p>
                <p className="text-[11px] text-slate-400">Hubungkan domain ke port upstream dan terapkan sertifikat HTTPS otomatis.</p>
              </div>
              <input
                type="checkbox"
                checked={enableSsl}
                onChange={e => setEnableSsl(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 cursor-pointer"
              />
            </div>

            {/* Environment Variables Editor */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300">Environment Variables (.env)</label>
                {template.requiresDatabase && (
                  <button
                    type="button"
                    onClick={handleGenerateDbPassword}
                    className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Key className="w-3 h-3" /> Re-generate Random Passwords
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={envContent}
                onChange={e => setEnvContent(e.target.value)}
                className="w-full p-2.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 text-cyan-200 focus:outline-none focus:border-purple-500 custom-scrollbar"
              />
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Docker Compose Definition (docker-compose.yml)</span>
              <button
                type="button"
                onClick={handleCopyCompose}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer font-mono"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin!' : 'Salin YAML'}</span>
              </button>
            </div>
            <textarea
              rows={12}
              value={composeYaml}
              onChange={e => setComposeYaml(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-xl bg-[#04070d] border border-slate-800 text-purple-200 focus:outline-none focus:border-cyan-500 custom-scrollbar"
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
