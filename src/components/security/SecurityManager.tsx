import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Key, 
  Lock, 
  Unlock, 
  Globe, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw,
  Copy,
  Check,
  Server as ServerIcon
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Tabs } from '@/components/common/Tabs';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FirewallRule, BannedIp, SSHKey } from '@/types';
import { timeAgo } from '@/lib/utils';

export const SecurityManager: React.FC = () => {
  const { 
    servers, 
    firewallRules, 
    bannedIps, 
    sshKeys, 
    addFirewallRule, 
    deleteFirewallRule, 
    toggleFirewallRule, 
    unbanIp, 
    banIp, 
    addSSHKey, 
    deleteSSHKey, 
    showToast 
  } = useServerContext();

  const [activeTab, setActiveTab] = useState<string>('firewall');

  // Firewall modal state
  const [isAddRuleModalOpen, setIsAddRuleModalOpen] = useState(false);
  const [fwServerId, setFwServerId] = useState(servers[0]?.id || '');
  const [fwPort, setFwPort] = useState('8080');
  const [fwProtocol, setFwProtocol] = useState<'tcp' | 'udp' | 'both'>('tcp');
  const [fwAction, setFwAction] = useState<'ALLOW' | 'DENY'>('ALLOW');
  const [fwFromIp, setFwFromIp] = useState('0.0.0.0/0');
  const [fwComment, setFwComment] = useState('');

  // Ban IP modal state
  const [isBanModalOpen, setIsBanModalOpen] = useState(false);
  const [banServerId, setBanServerId] = useState(servers[0]?.id || '');
  const [banIpInput, setBanIpInput] = useState('');
  const [banJail, setBanJail] = useState<BannedIp['jail']>('sshd');

  // SSH Key modal state
  const [isAddKeyModalOpen, setIsAddKeyModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [publicKey, setPublicKey] = useState('');

  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const tabs = [
    { id: 'firewall', label: 'Centralized Firewall (UFW)', icon: <ShieldCheck className="w-3.5 h-3.5" />, badge: firewallRules.length },
    { id: 'fail2ban', label: 'Fail2Ban Sentinel (Banned IPs)', icon: <AlertTriangle className="w-3.5 h-3.5" />, badge: bannedIps.length },
    { id: 'ssh', label: 'SSH Key Vault & Distribution', icon: <Key className="w-3.5 h-3.5" />, badge: sshKeys.length }
  ];

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fwPort) {
      showToast('error', 'Port wajib diisi');
      return;
    }

    addFirewallRule({
      serverId: fwServerId,
      port: fwPort,
      protocol: fwProtocol,
      action: fwAction,
      fromIp: fwFromIp,
      comment: fwComment || `Port ${fwPort} ${fwAction}`
    });

    setIsAddRuleModalOpen(false);
    setFwPort('');
    setFwComment('');
  };

  const handleBanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!banIpInput) return;

    banIp(banServerId, banIpInput, banJail);
    setIsBanModalOpen(false);
    setBanIpInput('');
  };

  const handleAddSSHKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName || !publicKey) {
      showToast('error', 'Nama dan Public Key wajib diisi');
      return;
    }

    addSSHKey({
      name: keyName,
      publicKey
    });

    setIsAddKeyModalOpen(false);
    setKeyName('');
    setPublicKey('');
  };

  const handleCopyKey = (key: SSHKey) => {
    navigator.clipboard.writeText(key.publicKey);
    setCopiedKeyId(key.id);
    setTimeout(() => setCopiedKeyId(null), 2000);
    showToast('info', 'Public Key Tersalin!');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span>Manajemen Keamanan Terpusat (Security Suite)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Konfigurasi firewall UFW, proteksi brute-force Fail2Ban, dan vault distribusi SSH Key ke seluruh VPS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'firewall' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddRuleModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Add Firewall Rule
            </Button>
          )}
          {activeTab === 'fail2ban' && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setIsBanModalOpen(true)}
              leftIcon={<AlertTriangle className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Manual Ban IP
            </Button>
          )}
          {activeTab === 'ssh' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddKeyModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Register SSH Key
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: Centralized Firewall (UFW) */}
      {activeTab === 'firewall' && (
        <Card className="p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Aturan Port Firewall (UFW Rules)</h3>
              <p className="text-xs text-slate-400">Buka atau tutup port server langsung dari dashboard tanpa perintah manual.</p>
            </div>
            <Badge variant="success" size="sm" dot>UFW Active on All Nodes</Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Server Node</th>
                  <th className="p-3.5">Port & Protocol</th>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">From IP (Source)</th>
                  <th className="p-3.5">Keterangan</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {firewallRules.map(rule => (
                  <tr key={rule.id} className="hover:bg-slate-800/30 transition">
                    <td className="p-3.5 text-slate-200 font-sans font-bold">
                      {rule.serverName}
                    </td>
                    <td className="p-3.5 text-cyan-300 font-bold">
                      {rule.port} / {rule.protocol.toUpperCase()}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        rule.action === 'ALLOW' ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/50' : 'bg-rose-950 text-rose-400 border border-rose-700/50'
                      }`}>
                        {rule.action}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-300">
                      {rule.fromIp}
                    </td>
                    <td className="p-3.5 text-slate-400 font-sans">
                      {rule.comment}
                    </td>
                    <td className="p-3.5 font-sans">
                      <button
                        onClick={() => toggleFirewallRule(rule.id)}
                        className={`text-[10px] px-2 py-0.5 rounded font-semibold cursor-pointer ${
                          rule.active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {rule.active ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="p-3.5 text-right font-sans">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteFirewallRule(rule.id)}
                        className="h-7 w-7 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: Fail2Ban Sentinel */}
      {activeTab === 'fail2ban' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Daftar IP Diblokir (Brute-Force Sentinel)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                IP yang mencoba login berulang kali dengan kredensial salah otomatis diblokir oleh daemon Fail2Ban.
              </p>
            </div>
            <Badge variant="danger" size="sm">{bannedIps.length} Banned IPs</Badge>
          </div>

          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5">IP Address Target</th>
                    <th className="p-3.5">Negara Asal</th>
                    <th className="p-3.5">Target Server</th>
                    <th className="p-3.5">Jail Name</th>
                    <th className="p-3.5">Percobaan Gagal</th>
                    <th className="p-3.5">Waktu Banned</th>
                    <th className="p-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {bannedIps.map(item => (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition">
                      <td className="p-3.5 font-bold text-rose-400">
                        {item.ip}
                      </td>
                      <td className="p-3.5 font-sans text-slate-200">
                        {item.countryCode} {item.country}
                      </td>
                      <td className="p-3.5 font-sans text-slate-300">
                        {item.serverName}
                      </td>
                      <td className="p-3.5">
                        <Badge variant="purple" size="sm">{item.jail}</Badge>
                      </td>
                      <td className="p-3.5 font-bold text-amber-400">
                        {item.failures}x fails
                      </td>
                      <td className="p-3.5 font-sans text-slate-400">
                        {timeAgo(item.bannedAt)}
                      </td>
                      <td className="p-3.5 text-right font-sans">
                        <Button
                          variant="glass"
                          size="sm"
                          onClick={() => unbanIp(item.id)}
                          leftIcon={<Unlock className="w-3 h-3 text-emerald-400" />}
                          className="h-7 text-xs px-2.5"
                        >
                          Unban IP
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SSH Key Vault */}
      {activeTab === 'ssh' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sshKeys.map(key => (
              <Card key={key.id} glow="cyan" className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                      <Key className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{key.name}</h4>
                      <p className="text-[11px] font-mono text-slate-400">Created on {key.createdAt}</p>
                    </div>
                  </div>
                  <Badge variant="cyan" size="sm">
                    {key.associatedServersCount} Nodes Active
                  </Badge>
                </div>

                <div className="p-2.5 rounded-xl bg-[#060a12] border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 font-mono uppercase block">Fingerprint</span>
                  <p className="text-xs font-mono text-cyan-300 truncate">{key.fingerprint}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => handleCopyKey(key)}
                    leftIcon={copiedKeyId === key.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    className="text-xs h-7"
                  >
                    {copiedKeyId === key.id ? 'Tersalin' : 'Copy Public Key'}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteSSHKey(key.id)}
                    className="text-xs text-slate-500 hover:text-rose-400 h-7"
                  >
                    Revoke Key
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Add Firewall Rule Modal */}
      <Modal
        isOpen={isAddRuleModalOpen}
        onClose={() => setIsAddRuleModalOpen(false)}
        size="md"
        title="Tambah Aturan Firewall UFW Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddRuleModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleCreateRule}>
              Simpan & Terapkan
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateRule} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Server</label>
            <select
              value={fwServerId}
              onChange={e => setFwServerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.ip})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Port Number</label>
              <input
                type="text"
                required
                value={fwPort}
                onChange={e => setFwPort(e.target.value)}
                placeholder="8080 atau 3000-4000"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Protocol</label>
              <select
                value={fwProtocol}
                onChange={e => setFwProtocol(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="tcp">TCP</option>
                <option value="udp">UDP</option>
                <option value="both">TCP & UDP</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Action</label>
              <select
                value={fwAction}
                onChange={e => setFwAction(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="ALLOW">ALLOW (Buka Port)</option>
                <option value="DENY">DENY (Blokir Port)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">From IP / Subnet</label>
              <input
                type="text"
                value={fwFromIp}
                onChange={e => setFwFromIp(e.target.value)}
                placeholder="0.0.0.0/0 (Semua)"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Keterangan / Label</label>
            <input
              type="text"
              value={fwComment}
              onChange={e => setFwComment(e.target.value)}
              placeholder="e.g. Ingress Gateway Port"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* Manual Ban IP Modal */}
      <Modal
        isOpen={isBanModalOpen}
        onClose={() => setIsBanModalOpen(false)}
        size="md"
        title="Blokir IP Manual (Fail2Ban)"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsBanModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="danger" size="sm" onClick={handleBanSubmit}>
              Blokir IP Sekarang
            </Button>
          </div>
        }
      >
        <form onSubmit={handleBanSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Server</label>
            <select
              value={banServerId}
              onChange={e => setBanServerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.ip})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">IP Address yang Ingin Diblokir *</label>
            <input
              type="text"
              required
              value={banIpInput}
              onChange={e => setBanIpInput(e.target.value)}
              placeholder="185.220.101.5"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Fail2Ban Jail Target</label>
            <select
              value={banJail}
              onChange={e => setBanJail(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              <option value="sshd">sshd (SSH Brute-Force)</option>
              <option value="nginx-http-auth">nginx-http-auth (Web Auth)</option>
              <option value="postfix">postfix (Mail Spam)</option>
              <option value="custom">custom filter</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Register SSH Key Modal */}
      <Modal
        isOpen={isAddKeyModalOpen}
        onClose={() => setIsAddKeyModalOpen(false)}
        size="md"
        title="Daftarkan SSH Public Key Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddKeyModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleAddSSHKeySubmit}>
              Simpan & Distribusikan
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddSSHKeySubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama / Label Kunci *</label>
            <input
              type="text"
              required
              value={keyName}
              onChange={e => setKeyName(e.target.value)}
              placeholder="e.g. John Doe Laptop (ED25519)"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Public Key String *</label>
            <textarea
              rows={4}
              required
              value={publicKey}
              onChange={e => setPublicKey(e.target.value)}
              placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... user@machine"
              className="w-full p-2.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 text-cyan-200 focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
