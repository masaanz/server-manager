import React, { useState } from 'react';
import { GitBranch, Radio, Key, Code, Sparkles, CheckCircle2 } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose }) => {
  const { servers, addProject, showToast } = useServerContext();

  const [name, setName] = useState('');
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [deployPath, setDeployPath] = useState('/var/www/my-app');
  const [autoDeployEnabled, setAutoDeployEnabled] = useState(true);
  const [preDeployScript, setPreDeployScript] = useState('echo "==> Pulling submodules..."');
  const [postDeployScript, setPostDeployScript] = useState('npm ci --production\nnpm run build\npm2 reload all');
  const [envVariables, setEnvVariables] = useState('NODE_ENV=production\nPORT=8000\nDATABASE_URL=postgresql://user:pass@localhost:5432/db');
  const [appUrl, setAppUrl] = useState('https://app.clientdomain.com');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !repoUrl || !deployPath || !serverId) {
      showToast('error', 'Semua field utama wajib diisi');
      return;
    }

    const selectedServer = servers.find(s => s.id === serverId);

    addProject({
      name,
      serverId,
      serverName: selectedServer?.name || 'Target Server',
      repoUrl,
      branch,
      deployPath,
      autoDeployEnabled,
      preDeployScript,
      postDeployScript,
      dockerComposeYaml: `services:\n  app:\n    build: .\n    ports:\n      - "8000:8000"\n    restart: always`,
      envVariables,
      appUrl
    });

    onClose();
    setName('');
    setRepoUrl('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Daftarkan Git Auto-Deployment Project</h2>
            <p className="text-xs text-slate-400">Hubungkan repository GitHub/GitLab klien untuk deployment otomatis berbasis Webhook.</p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={handleSubmit}>
            Simpan & Buat Webhook
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Project Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Project / Aplikasi *</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Toko Online Client A"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {/* Target Server */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target VPS Server *</label>
            <select
              value={serverId}
              onChange={e => setServerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>
                  {s.locationFlag} {s.name} ({s.ip})
                </option>
              ))}
            </select>
          </div>

          {/* Git Repo URL */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Git Repository URL (GitHub / GitLab) *</label>
            <input
              type="text"
              required
              value={repoUrl}
              onChange={e => setRepoUrl(e.target.value)}
              placeholder="https://github.com/organization/my-project.git"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {/* Branch */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Branch *</label>
            <input
              type="text"
              required
              value={branch}
              onChange={e => setBranch(e.target.value)}
              placeholder="main atau production"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            />
          </div>

          {/* Deploy Path */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Direktori Deploy di VPS *</label>
            <input
              type="text"
              required
              value={deployPath}
              onChange={e => setDeployPath(e.target.value)}
              placeholder="/var/www/my-project"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            />
          </div>

          {/* Public App URL */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Public Domain / App URL</label>
            <input
              type="text"
              value={appUrl}
              onChange={e => setAppUrl(e.target.value)}
              placeholder="https://my-app.com"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        {/* Scripts Accordion / Inputs */}
        <div className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Post-Deploy Commands</label>
            <textarea
              rows={3}
              value={postDeployScript}
              onChange={e => setPostDeployScript(e.target.value)}
              placeholder="npm install && npm run build && pm2 reload"
              className="w-full p-2.5 text-xs font-mono rounded-xl bg-[#070b14] border border-slate-800 focus:border-cyan-500 text-cyan-200 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Konfigurasi Environment (.env)</label>
            <textarea
              rows={3}
              value={envVariables}
              onChange={e => setEnvVariables(e.target.value)}
              className="w-full p-2.5 text-xs font-mono rounded-xl bg-[#070b14] border border-slate-800 focus:border-cyan-500 text-amber-200 focus:outline-none"
            />
          </div>
        </div>

        {/* Auto Deploy Toggle */}
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-white">Aktifkan Auto-Deploy via Webhook</p>
            <p className="text-[11px] text-slate-400">Setiap git push ke branch {branch} akan otomatis memicu pipeline deploy.</p>
          </div>
          <input
            type="checkbox"
            checked={autoDeployEnabled}
            onChange={e => setAutoDeployEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-0 cursor-pointer"
          />
        </div>
      </form>
    </Modal>
  );
};
