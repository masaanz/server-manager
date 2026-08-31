import React, { useState, useEffect } from 'react';
import { 
  GitBranch, 
  Copy, 
  Check, 
  Key, 
  Lock, 
  Eye, 
  EyeOff, 
  Play, 
  Save, 
  History, 
  Layers, 
  ExternalLink, 
  ShieldCheck, 
  AlertTriangle,
  RotateCw,
  RotateCcw
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { api } from '@/lib/api';
import { Modal } from '@/components/common/Modal';
import { Tabs } from '@/components/common/Tabs';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { AppProject, DeploymentHistory } from '@/types';
import { timeAgo } from '@/lib/utils';

interface ProjectDetailModalProps {
  project: AppProject | null;
  isOpen: boolean;
  onClose: () => void;
  onViewLogs: (history: DeploymentHistory) => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  project,
  isOpen,
  onClose,
  onViewLogs
}) => {
  const { 
    saveEnvVariables, 
    triggerDeployment, 
    deployments, 
    showToast,
    refreshAllData,
    currentUser
  } = useServerContext();

  const [activeTab, setActiveTab] = useState<string>('webhook');
  const [envContent, setEnvContent] = useState(project?.envVariables || '');
  const [isMasked, setIsMasked] = useState(true);
  const [restartOnSave, setRestartOnSave] = useState(true);
  const [isSavingEnv, setIsSavingEnv] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [isRollingBack, setIsRollingBack] = useState<string | null>(null);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  React.useEffect(() => {
    if (project) {
      setEnvContent(project.envVariables);
    }
  }, [project]);

  if (!project) return null;

  const isClient = currentUser.role === 'client';
  const projectDeployments = deployments.filter(d => d.projectId === project.id);
  const webhookUrl = `https://app.vortexops.io/api/webhooks/deploy/${project.webhookToken}`;

  const tabs = [
    { id: 'webhook', label: 'Webhook CI/CD', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'env', label: 'Environment (.env) Editor', icon: <Lock className="w-3.5 h-3.5" /> },
    { id: 'history', label: 'Riwayat Deploy', icon: <History className="w-3.5 h-3.5" />, badge: projectDeployments.length }
  ];

  const handleCopy = (text: string, type: 'url' | 'secret') => {
    navigator.clipboard.writeText(text);
    if (type === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } else {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
    showToast('info', 'Tersalin ke Clipboard!');
  };

  const handleSaveEnv = async () => {
    setIsSavingEnv(true);
    await saveEnvVariables(project.id, envContent, restartOnSave);
    setIsSavingEnv(false);
  };

  const handleManualDeploy = async () => {
    setIsDeploying(true);
    const result = await triggerDeployment(project.id, 'manual');
    setIsDeploying(false);
    onViewLogs(result);
  };

  const handleRollback = async (dep: DeploymentHistory) => {
    if (!window.confirm(`Revert project "${project.name}" ke versi commit #${dep.commitHash}?`)) return;
    setIsRollingBack(dep.id);
    try {
      const res = await api.rollbackProject(project.id, dep.commitHash, dep.id);
      showToast('success', res.message || `Rollback ke commit ${dep.commitHash} berhasil!`);
      refreshAllData();
      onClose();
    } catch (err: any) {
      showToast('error', err.message || 'Gagal melakukan rollback');
    } finally {
      setIsRollingBack(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">{project.name}</h2>
              <Badge
                variant={project.lastDeployStatus === 'success' ? 'success' : project.lastDeployStatus === 'building' ? 'warning' : 'neutral'}
                size="sm"
                dot
              >
                {project.lastDeployStatus}
              </Badge>
            </div>
            <p className="text-xs font-mono text-slate-400">
              Host: {project.serverName} • Branch: {project.branch} • Path: {project.deployPath}
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-slate-400">
            Terakhir deploy: <strong className="text-slate-200">{timeAgo(project.lastDeployedAt)}</strong>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              isLoading={isDeploying}
              onClick={handleManualDeploy}
              leftIcon={<Play className="w-3.5 h-3.5" />}
            >
              Trigger Manual Deploy
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        {/* Tab 1: Webhook Guide & Info */}
        {activeTab === 'webhook' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Payload Webhook URL (GitHub / GitLab)</span>
                <Badge variant="cyan" size="sm">POST Request</Badge>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={webhookUrl}
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 text-cyan-300 select-all"
                />
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => handleCopy(webhookUrl, 'url')}
                  leftIcon={copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                >
                  {copiedUrl ? 'Tersalin' : 'Copy URL'}
                </Button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Secret Token (HMAC SHA256 Verification)</span>
                <Badge variant="purple" size="sm">Secret</Badge>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={project.webhookSecret}
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 text-purple-300 select-all"
                />
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => handleCopy(project.webhookSecret, 'secret')}
                  leftIcon={copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                >
                  {copiedSecret ? 'Tersalin' : 'Copy Secret'}
                </Button>
              </div>
            </div>

            {/* Instruction Steps */}
            <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-800/30 text-xs space-y-2 text-slate-300">
              <p className="font-bold text-indigo-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Cara Pasang di GitHub / GitLab Repo Settings:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed text-slate-400 pl-1">
                <li>Buka repository GitHub/GitLab Anda &gt; <strong>Settings &gt; Webhooks</strong>.</li>
                <li>Tempelkan <strong>Payload URL</strong> dan <strong>Secret</strong> di atas.</li>
                <li>Pilih Content type: <code>application/json</code>.</li>
                <li>Pilih event trigger: <strong>Just the push event</strong> lalu klik <em>Add Webhook</em>.</li>
              </ol>
            </div>
          </div>
        )}

        {/* Tab 2: Environment Variables (.env) Editor */}
        {activeTab === 'env' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-200">Secure Environment Variables (.env)</p>
                <p className="text-[11px] text-slate-400">Edit variabel environment langsung tanpa perlu masuk via SSH / FTP.</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMasked(!isMasked)}
                  leftIcon={isMasked ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                  className="text-xs"
                >
                  {isMasked ? 'Tampilkan Value' : 'Sembunyikan'}
                </Button>
              </div>
            </div>

            <div className="relative">
              <textarea
                rows={10}
                value={envContent}
                onChange={e => setEnvContent(e.target.value)}
                className={`w-full p-3.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 focus:border-cyan-500 text-amber-200 focus:outline-none custom-scrollbar leading-relaxed ${
                  isMasked ? 'blur-[1.5px] hover:blur-none transition-all' : ''
                }`}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={restartOnSave}
                  onChange={e => setRestartOnSave(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500 cursor-pointer"
                />
                <span className="text-slate-300">Otomatis restart service / container setelah .env disimpan</span>
              </label>

              <Button
                variant="primary"
                size="sm"
                isLoading={isSavingEnv}
                onClick={handleSaveEnv}
                leftIcon={<Save className="w-3.5 h-3.5" />}
              >
                Simpan .env
              </Button>
            </div>
          </div>
        )}

        {/* Tab 3: Deployment History */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            {projectDeployments.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 rounded-xl bg-slate-900/40 border border-slate-800">
                Belum ada riwayat deployment untuk project ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 rounded-xl bg-slate-900/60 border border-slate-800 overflow-hidden">
                {projectDeployments.map(dep => (
                  <div key={dep.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={dep.status === 'success' ? 'success' : dep.status === 'building' ? 'warning' : 'danger'}
                          size="sm"
                        >
                          {dep.status}
                        </Badge>
                        <span className="font-mono text-xs font-bold text-white">#{dep.commitHash}</span>
                        <span className="text-xs text-slate-400">• {dep.branch}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-mono mt-1 line-clamp-1">{dep.commitMessage}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Triggered by {dep.author} via {dep.triggerSource} • {timeAgo(dep.startedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {dep.status === 'success' && !isClient && (
                        <Button
                          variant="glass"
                          size="sm"
                          disabled={isRollingBack === dep.id}
                          onClick={() => handleRollback(dep)}
                          className="text-xs h-7 px-2.5 text-amber-400 hover:text-amber-300 bg-amber-500/10 border-amber-500/20"
                          title="1-Click Rollback ke versi ini"
                        >
                          <RotateCcw className={`w-3 h-3 ${isRollingBack === dep.id ? 'animate-spin' : ''}`} />
                          <span className="ml-1">Rollback</span>
                        </Button>
                      )}
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => onViewLogs(dep)}
                        className="text-xs h-7 px-2.5 shrink-0"
                      >
                        View Logs
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
