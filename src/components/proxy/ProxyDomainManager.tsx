import React, { useState } from 'react';
import { 
  Globe, 
  Plus, 
  ShieldCheck, 
  Lock, 
  ExternalLink, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle,
  ArrowRight,
  Server as ServerIcon,
  Layers,
  Code
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { ProxyHost } from '@/types';
import { timeAgo } from '@/lib/utils';

export const ProxyDomainManager: React.FC = () => {
  const { 
    servers, 
    proxyHosts, 
    addProxyHost, 
    deleteProxyHost, 
    requestSSLCertificate, 
    toggleProxyHost, 
    showToast 
  } = useServerContext();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const [domain, setDomain] = useState('');
  const [forwardScheme, setForwardScheme] = useState<'http' | 'https'>('http');
  const [forwardHost, setForwardHost] = useState('127.0.0.1');
  const [forwardPort, setForwardPort] = useState(8000);
  const [sslEnabled, setSslEnabled] = useState(true);
  const [websocketSupport, setWebsocketSupport] = useState(true);
  const [blockExploits, setBlockExploits] = useState(true);
  const [hsts, setHsts] = useState(true);
  const [issuingSSLId, setIssuingSSLId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain || !forwardPort) {
      showToast('error', 'Domain dan Port wajib diisi');
      return;
    }

    addProxyHost({
      serverId,
      domain,
      forwardScheme,
      forwardHost,
      forwardPort: Number(forwardPort),
      sslEnabled,
      sslType: sslEnabled ? 'letsencrypt' : 'none',
      sslExpiresAt: sslEnabled ? new Date(Date.now() + 3600 * 1000 * 24 * 90).toISOString() : undefined,
      autoRenew: true,
      websocketSupport,
      blockExploits,
      hsts
    });

    setIsAddModalOpen(false);
    setDomain('');
  };

  const handleRequestSSL = async (id: string) => {
    setIssuingSSLId(id);
    await requestSSLCertificate(id);
    setIssuingSSLId(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-cyan-400" />
            <span>Reverse Proxy & Domain SSL Manager (Nginx)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kelola domain klien, routing reverse proxy upstream ke port container, dan otomatisasi SSL Let's Encrypt gratis.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs font-bold"
        >
          Add Proxy Host
        </Button>
      </div>

      {/* Proxy Hosts List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {proxyHosts.map(host => (
          <Card key={host.id} glow="cyan" className="flex flex-col justify-between space-y-4">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white tracking-tight">{host.domain}</h3>
                    <a
                      href={`https://${host.domain}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-400 hover:text-cyan-300"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{host.serverName}</p>
                </div>

                <Badge variant={host.active ? 'success' : 'neutral'} size="sm" dot={host.active}>
                  {host.active ? 'Online' : 'Disabled'}
                </Badge>
              </div>

              {/* Upstream Routing Card */}
              <div className="p-2.5 rounded-xl bg-[#060a12] border border-slate-800 flex items-center justify-between text-xs font-mono mb-3">
                <span className="text-slate-400">Upstream:</span>
                <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                  <span>{host.forwardScheme}://</span>
                  <span>{host.forwardHost}:{host.forwardPort}</span>
                </div>
              </div>

              {/* SSL Status */}
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" /> Sertifikat SSL:
                  </span>
                  {host.sslEnabled ? (
                    <span className="text-emerald-400 font-semibold font-mono text-[11px] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Let's Encrypt (90d)
                    </span>
                  ) : (
                    <span className="text-amber-400 font-semibold text-[11px]">Tidak Terpasang</span>
                  )}
                </div>

                {host.sslExpiresAt && (
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800">
                    <span>Berlaku hingga:</span>
                    <span className="text-slate-300 font-mono">
                      {new Date(host.sslExpiresAt).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                )}
              </div>

              {/* Feature Badges */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {host.websocketSupport && (
                  <span className="px-2 py-0.5 text-[10px] rounded bg-slate-800 text-indigo-300 border border-indigo-500/30">
                    WebSocket
                  </span>
                )}
                {host.hsts && (
                  <span className="px-2 py-0.5 text-[10px] rounded bg-slate-800 text-cyan-300 border border-cyan-500/30">
                    HSTS
                  </span>
                )}
                {host.blockExploits && (
                  <span className="px-2 py-0.5 text-[10px] rounded bg-slate-800 text-emerald-300 border border-emerald-500/30">
                    Exploit Block
                  </span>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {!host.sslEnabled ? (
                  <Button
                    variant="glass"
                    size="sm"
                    isLoading={issuingSSLId === host.id}
                    onClick={() => handleRequestSSL(host.id)}
                    leftIcon={<ShieldCheck className="w-3 h-3 text-emerald-400" />}
                    className="h-7 text-xs px-2.5"
                  >
                    Request SSL
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    isLoading={issuingSSLId === host.id}
                    onClick={() => handleRequestSSL(host.id)}
                    leftIcon={<RefreshCw className="w-3 h-3 text-cyan-400" />}
                    className="h-7 text-xs text-slate-400 hover:text-white px-2"
                  >
                    Renew SSL
                  </Button>
                )}

                <button
                  onClick={() => toggleProxyHost(host.id)}
                  className={`text-[11px] font-semibold px-2 py-1 rounded-lg cursor-pointer ${
                    host.active ? 'text-slate-400 hover:text-white' : 'text-emerald-400 bg-emerald-950/40'
                  }`}
                >
                  {host.active ? 'Disable' : 'Enable'}
                </button>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteProxyHost(host.id)}
                className="h-7 w-7 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add Proxy Host Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        size="lg"
        title="Daftarkan Proxy Host & Domain Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleSubmit}>
              Simpan & Terapkan Nginx
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Target Server */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Target VPS Server *</label>
              <select
                value={serverId}
                onChange={e => setServerId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                {servers.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.ip})</option>
                ))}
              </select>
            </div>

            {/* Domain Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Domain Name / Subdomain *</label>
              <input
                type="text"
                required
                value={domain}
                onChange={e => setDomain(e.target.value)}
                placeholder="api.clientcompany.com"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>

            {/* Forward Scheme */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Upstream Scheme</label>
              <select
                value={forwardScheme}
                onChange={e => setForwardScheme(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="http">HTTP</option>
                <option value="https">HTTPS</option>
              </select>
            </div>

            {/* Forward Port */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Forward Port Upstream *</label>
              <input
                type="number"
                required
                value={forwardPort}
                onChange={e => setForwardPort(Number(e.target.value))}
                placeholder="8000"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {/* SSL & Security Toggles */}
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-200">Keamanan & Fitur Nginx</h4>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Otomatis Request SSL (Let's Encrypt)
                </p>
                <p className="text-[11px] text-slate-400">Generate sertifikat TLS gratis dengan auto-renew setiap 90 hari.</p>
              </div>
              <input
                type="checkbox"
                checked={sslEnabled}
                onChange={e => setSslEnabled(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">WebSocket Support</p>
                <p className="text-[11px] text-slate-400">Enable Upgrade header untuk Socket.io / ws / Next.js HMR.</p>
              </div>
              <input
                type="checkbox"
                checked={websocketSupport}
                onChange={e => setWebsocketSupport(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">Block Common Exploits & HSTS</p>
                <p className="text-[11px] text-slate-400">Filter SQLi, XSS bot scanner, dan paksa HTTPS via Strict-Transport-Security.</p>
              </div>
              <input
                type="checkbox"
                checked={blockExploits}
                onChange={e => setBlockExploits(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 cursor-pointer"
              />
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
};
