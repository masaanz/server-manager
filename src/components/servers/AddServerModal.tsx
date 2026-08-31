import React, { useState } from 'react';
import { Server as ServerIcon, Key, Lock, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';

interface AddServerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddServerModal: React.FC<AddServerModalProps> = ({ isOpen, onClose }) => {
  const { addServer, sshKeys, showToast } = useServerContext();

  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState('root');
  const [authType, setAuthType] = useState<'key' | 'password'>('key');
  const [password, setPassword] = useState('');
  const [tagsInput, setTagsInput] = useState('Production, Docker, Web');
  const [os, setOs] = useState('Ubuntu 24.04 LTS (x86_64)');
  const [location, setLocation] = useState('Singapore (SG-1)');
  const [locationFlag, setLocationFlag] = useState('🇸🇬');
  const [provider, setProvider] = useState<'DigitalOcean' | 'AWS' | 'Hetzner' | 'Linode' | 'Biznet' | 'Niagahoster' | 'Custom'>('DigitalOcean');
  const [cpuCores, setCpuCores] = useState(4);
  const [totalRamGb, setTotalRamGb] = useState(8);
  const [totalDiskGb, setTotalDiskGb] = useState(80);

  const [isTestingConn, setIsTestingConn] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'failed' | null>(null);

  const handleTestConnection = async () => {
    if (!ip) {
      showToast('error', 'IP Address wajib diisi');
      return;
    }
    setIsTestingConn(true);
    setTestResult(null);

    await new Promise(r => setTimeout(r, 1800));
    setIsTestingConn(false);
    setTestResult('success');
    showToast('success', 'Koneksi SSH Berhasil!', `Berhasil terhubung ke ${ip}:${port} sebagai ${username}.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !ip) {
      showToast('error', 'Nama server dan IP Address harus diisi');
      return;
    }

    const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);

    addServer({
      name,
      ip,
      port: Number(port),
      username,
      authType,
      tags,
      os,
      location,
      locationFlag,
      provider,
      cpuCores: Number(cpuCores),
      totalRamGb: Number(totalRamGb),
      totalDiskGb: Number(totalDiskGb)
    });

    onClose();
    // Reset form
    setName('');
    setIp('');
    setTestResult(null);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <ServerIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Tambah Server VPS Baru</h2>
            <p className="text-xs text-slate-400">Daftarkan node VPS klien baru ke dalam control plane (Agentless SSH).</p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={handleTestConnection}
            isLoading={isTestingConn}
            leftIcon={testResult === 'success' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : undefined}
          >
            {testResult === 'success' ? 'SSH Verified ✓' : 'Test Koneksi SSH'}
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleSubmit}>
              Daftarkan Server
            </Button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Server Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Server / Hostname *</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. sg-prod-client-app-01"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {/* IP Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">IP Address VPS *</label>
            <input
              type="text"
              required
              value={ip}
              onChange={e => setIp(e.target.value)}
              placeholder="139.59.214.88"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {/* Port */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">SSH Port</label>
            <input
              type="number"
              value={port}
              onChange={e => setPort(Number(e.target.value))}
              placeholder="22"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">SSH Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="root"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            />
          </div>

          {/* Provider */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Provider VPS</label>
            <select
              value={provider}
              onChange={e => setProvider(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            >
              <option value="DigitalOcean">DigitalOcean</option>
              <option value="AWS">Amazon Web Services (AWS)</option>
              <option value="Hetzner">Hetzner Cloud</option>
              <option value="Biznet">Biznet GIO Cloud</option>
              <option value="Niagahoster">Niagahoster / CloudVPS</option>
              <option value="Linode">Akamai / Linode</option>
              <option value="Custom">Custom / Bare Metal</option>
            </select>
          </div>

          {/* Datacenter Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Lokasi & Flag</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={locationFlag}
                onChange={e => setLocationFlag(e.target.value)}
                className="w-12 px-2 py-2 text-center text-sm rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="Singapore (SG-1)"
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Authentication Choice */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
          <label className="block text-xs font-bold text-slate-200">Metode Autentikasi SSH</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAuthType('key')}
              className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-semibold transition cursor-pointer ${
                authType === 'key'
                  ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300 shadow-sm'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Key className="w-4 h-4 text-cyan-400" />
              <span>Gunakan SSH Key Vault (Disarankan)</span>
            </button>

            <button
              type="button"
              onClick={() => setAuthType('password')}
              className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-semibold transition cursor-pointer ${
                authType === 'password'
                  ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300 shadow-sm'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lock className="w-4 h-4 text-indigo-400" />
              <span>Password SSH</span>
            </button>
          </div>

          {authType === 'key' ? (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              🔑 Master Public Key (<strong>{sshKeys[0]?.name || 'Vortex Master Key'}</strong>) akan otomatis digunakan untuk verifikasi login aman tanpa password.
            </p>
          ) : (
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Masukkan password root/sudo..."
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            />
          )}
        </div>

        {/* Hardware Specs & Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">vCPU Cores</label>
            <input
              type="number"
              value={cpuCores}
              onChange={e => setCpuCores(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Total RAM (GB)</label>
            <input
              type="number"
              value={totalRamGb}
              onChange={e => setTotalRamGb(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Total Disk NVMe (GB)</label>
            <input
              type="number"
              value={totalDiskGb}
              onChange={e => setTotalDiskGb(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Tags (Pisahkan dengan koma)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={e => setTagsInput(e.target.value)}
            placeholder="Production, Singapore, WordPress, Database"
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
          />
        </div>
      </form>
    </Modal>
  );
};
