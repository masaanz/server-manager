import React, { useEffect, useRef, useState } from 'react';
import { GitBranch, CheckCircle2, AlertCircle, Loader2, Copy, Check, Terminal, ExternalLink, Sparkles } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { AppProject, DeploymentHistory } from '@/types';
import { AiLogDiagnosisModal } from '../ai/AiLogDiagnosisModal';

interface DeploymentLiveLogsModalProps {
  project: AppProject | null;
  history: DeploymentHistory | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DeploymentLiveLogsModal: React.FC<DeploymentLiveLogsModalProps> = ({
  project,
  history,
  isOpen,
  onClose
}) => {
  const logEndRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  useEffect(() => {
    if (isOpen && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history?.logs, isOpen]);

  if (!project && !history) return null;

  const currentStatus = history?.status || project?.lastDeployStatus || 'idle';
  const logs = history?.logs || [];

  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">
                {history ? `Deployment #${history.id} • ${history.projectName}` : project?.name}
              </h2>
              <Badge
                variant={currentStatus === 'success' ? 'success' : currentStatus === 'building' ? 'warning' : 'danger'}
                size="sm"
                dot
                pulse={currentStatus === 'building'}
              >
                {currentStatus}
              </Badge>
            </div>
            <p className="text-xs font-mono text-slate-400">
              Branch: {history?.branch || project?.branch} • Node: {history?.serverName || project?.serverName} • Commit: {history?.commitHash || 'latest'}
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
            {history?.durationSeconds && (
              <span>Duration: <strong className="text-cyan-300">{history.durationSeconds}s</strong></span>
            )}
            {project?.appUrl && (
              <a
                href={project.appUrl}
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:underline flex items-center gap-1 ml-2"
              >
                <span>Buka Aplikasi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <div className="flex items-center gap-2">
            {logs.length > 0 && (
              <Button
                variant="glass"
                size="sm"
                onClick={() => setIsAiModalOpen(true)}
                leftIcon={<Sparkles className="w-3.5 h-3.5 text-cyan-400" />}
                className="bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20"
              >
                ✨ AI Diagnose
              </Button>
            )}
            <Button
              variant="glass"
              size="sm"
              onClick={handleCopyLogs}
              leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copied ? 'Tersalin' : 'Copy Log'}
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Selesai
            </Button>
          </div>
        </div>
      }
    >
      <AiLogDiagnosisModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        logText={logs.join('\n')}
        contextTitle={`Log Pipeline: ${project?.name || history?.projectName}`}
        contextType="deploy"
      />
      <div className="space-y-3">
        {/* Status Pipeline Banner */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {currentStatus === 'building' ? (
              <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
            ) : currentStatus === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            )}
            <div>
              <p className="text-xs font-bold text-slate-200">
                {currentStatus === 'building' ? 'Deployment Sedang Berjalan...' : currentStatus === 'success' ? 'Deployment Berhasil & Service Aktif' : 'Deployment Gagal'}
              </p>
              <p className="text-[11px] text-slate-400 font-mono">
                {history?.commitMessage || 'Triggered via Webhook pipeline'}
              </p>
            </div>
          </div>
        </div>

        {/* Live Terminal Log Viewer */}
        <div className="h-96 rounded-2xl bg-[#060a12] border border-slate-800 p-4 font-mono text-xs overflow-y-auto custom-scrollbar leading-relaxed">
          {logs.map((line, index) => {
            const isSuccess = line.includes('✅') || line.includes('SUCCESSFUL');
            const isError = line.includes('❌') || line.includes('failed');
            const isHook = line.includes('⚙️') || line.includes('⚡');
            const isBuilding = line.includes('📦') || line.includes('Building');

            return (
              <div
                key={index}
                className={`py-0.5 whitespace-pre-wrap ${
                  isSuccess
                    ? 'text-emerald-300 font-bold'
                    : isError
                    ? 'text-rose-400 font-bold'
                    : isHook
                    ? 'text-cyan-300'
                    : isBuilding
                    ? 'text-indigo-300'
                    : 'text-slate-300'
                }`}
              >
                {line}
              </div>
            );
          })}
          <div ref={logEndRef} />
        </div>
      </div>
    </Modal>
  );
};
