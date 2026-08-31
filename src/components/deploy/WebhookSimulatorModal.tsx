import React, { useState } from 'react';
import { Radio, Play, CheckCircle2, ShieldCheck, Key, Code } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { AppProject } from '@/types';
import { generateToken } from '@/lib/utils';

interface WebhookSimulatorModalProps {
  project: AppProject | null;
  isOpen: boolean;
  onClose: () => void;
  onTriggerSuccess: () => void;
}

export const WebhookSimulatorModal: React.FC<WebhookSimulatorModalProps> = ({
  project,
  isOpen,
  onClose,
  onTriggerSuccess
}) => {
  const { projects, triggerDeployment, showToast } = useServerContext();

  const [selectedProjectId, setSelectedProjectId] = useState(project?.id || projects[0]?.id || '');
  const [branch, setBranch] = useState(project?.branch || 'main');
  const [commitHash, setCommitHash] = useState(generateToken(7).toLowerCase());
  const [commitMsg, setCommitMsg] = useState('feat(checkout): add instant QRIS payment integration');
  const [authorName, setAuthorName] = useState('Senior DevOps Engineer');
  const [isSending, setIsSending] = useState(false);

  React.useEffect(() => {
    if (project) {
      setSelectedProjectId(project.id);
      setBranch(project.branch);
    }
  }, [project]);

  const targetProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProject) return;

    setIsSending(true);
    showToast('info', 'Mengirim Simulated Webhook Payload...', 'Memvalidasi header X-Hub-Signature-256 HMAC.');

    await new Promise(r => setTimeout(r, 1200));

    await triggerDeployment(targetProject.id, 'webhook', commitHash, commitMsg);
    setIsSending(false);
    onClose();
    onTriggerSuccess();
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Git Webhook Payload Tester & Simulator</h2>
            <p className="text-xs text-slate-400">Kirim simulated event `git push` dari GitHub/GitLab untuk menguji pipeline deploy.</p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            isLoading={isSending}
            onClick={handleSimulate}
            leftIcon={<Play className="w-4 h-4" />}
          >
            Kirim Webhook POST & Trigger Deploy
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSimulate} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Project CI/CD</label>
            <select
              value={selectedProjectId}
              onChange={e => {
                setSelectedProjectId(e.target.value);
                const prj = projects.find(p => p.id === e.target.value);
                if (prj) setBranch(prj.branch);
              }}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.serverName})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Git Branch</label>
            <input
              type="text"
              required
              value={branch}
              onChange={e => setBranch(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Commit Hash (SHA)</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={commitHash}
                onChange={e => setCommitHash(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommitHash(generateToken(7).toLowerCase())}
                className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl cursor-pointer"
              >
                Random
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Commit Author</label>
            <input
              type="text"
              required
              value={authorName}
              onChange={e => setAuthorName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Pesan Commit (Git Commit Message) *</label>
          <input
            type="text"
            required
            value={commitMsg}
            onChange={e => setCommitMsg(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
          />
        </div>

        {/* Generated Headers Preview */}
        <div className="p-3 rounded-xl bg-[#060a12] border border-slate-800 space-y-1 font-mono text-[11px] text-slate-400">
          <div className="flex items-center justify-between text-slate-300 pb-1 border-b border-slate-800/60 font-semibold">
            <span>Simulated Headers:</span>
            <span className="text-emerald-400 font-normal">HMAC Verified ✓</span>
          </div>
          <p><strong className="text-purple-300">X-GitHub-Event:</strong> push</p>
          <p><strong className="text-purple-300">X-Hub-Signature-256:</strong> sha256=a89f3c12d4e17... (Generated)</p>
          <p><strong className="text-purple-300">Content-Type:</strong> application/json</p>
        </div>
      </form>
    </Modal>
  );
};
