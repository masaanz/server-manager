import React, { useState } from 'react';
import { Key, Copy, Check, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { ApiToken } from '@/types';

interface NewApiTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewApiTokenModal: React.FC<NewApiTokenModalProps> = ({ isOpen, onClose }) => {
  const { generateApiToken, showToast } = useServerContext();

  const [name, setName] = useState('');
  const [role, setRole] = useState<ApiToken['role']>('deploy-only');
  const [expiresDays, setExpiresDays] = useState(90);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      showToast('error', 'Nama token wajib diisi');
      return;
    }

    const permissions = 
      role === 'admin' 
        ? ['servers:all', 'docker:all', 'terminal:exec', 'deploy:all']
        : role === 'deploy-only'
        ? ['deploy:trigger', 'projects:read']
        : ['servers:read', 'metrics:read', 'uptime:read'];

    try {
      setIsLoading(true);
      const { secretKey } = await generateApiToken(name, role, Number(expiresDays), permissions);
      setGeneratedKey(secretKey);
    } catch {
      // Handled in context toast
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    showToast('success', 'API Token tersalin ke clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setGeneratedKey(null);
    setName('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      title="Generate Personal API Access Token"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button type="button" variant={generatedKey ? 'primary' : 'outline'} size="sm" onClick={handleClose}>
            {generatedKey ? 'Selesai' : 'Batal'}
          </Button>
          {!generatedKey && (
            <Button type="button" variant="primary" size="sm" isLoading={isLoading} onClick={handleGenerate}>
              Generate Key
            </Button>
          )}
        </div>
      }
    >
      {!generatedKey ? (
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Token / Keterangan *</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. GitHub Actions CI/CD Runner"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Izin Akses Role *</label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="deploy-only">Deploy Only (Trigger CI/CD Pipeline)</option>
                <option value="read-only">Read Only (Metrics & Uptime Probes)</option>
                <option value="admin">Full Admin (CLI & Fleet Management)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Masa Berlaku *</label>
              <select
                value={expiresDays}
                onChange={e => setExpiresDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value={30}>30 Hari</option>
                <option value={90}>90 Hari</option>
                <option value={365}>1 Tahun</option>
                <option value={-1}>Tanpa Batas (Never Expire)</option>
              </select>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-300 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" /> Simpan API Token Ini Sekarang!
            </p>
            <p className="text-[11px] text-slate-300">
              Token ini hanya akan ditampilkan satu kali demi alasan keamanan.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#060a12] border border-cyan-500/40 font-mono text-xs text-cyan-300 flex items-center justify-between gap-2 break-all">
            <span>{generatedKey}</span>
            <Button
              variant="accent"
              size="icon"
              onClick={handleCopy}
              className="h-8 w-8 shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>

          <div className="text-[11px] text-slate-400 space-y-1 font-mono">
            <p className="font-bold text-slate-300">Contoh cURL Request:</p>
            <div className="p-2 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px]">
              curl -H "Authorization: Bearer {generatedKey}" http://127.0.0.1:3001/api/servers
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
