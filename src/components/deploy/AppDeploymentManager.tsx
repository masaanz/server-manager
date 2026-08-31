import React, { useState } from 'react';
import { 
  GitBranch, 
  Search, 
  Plus, 
  Play, 
  RotateCw, 
  Layers, 
  ExternalLink, 
  Key, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Trash2,
  Terminal,
  Radio,
  History,
  RotateCcw
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { NewProjectModal } from './NewProjectModal';
import { ProjectDetailModal } from './ProjectDetailModal';
import { DeploymentLiveLogsModal } from './DeploymentLiveLogsModal';
import { WebhookSimulatorModal } from './WebhookSimulatorModal';
import { AppProject, DeploymentHistory } from '@/types';
import { timeAgo } from '@/lib/utils';

export const AppDeploymentManager: React.FC = () => {
  const { 
    projects, 
    deployments, 
    deleteProject, 
    triggerDeployment, 
    rollbackDeployment,
    currentUser,
    activeLiveDeployProject,
    activeLiveDeployHistory,
    setActiveLiveDeploy
  } = useServerContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<AppProject | null>(null);
  const [selectedProjectToDelete, setSelectedProjectToDelete] = useState<AppProject | null>(null);
  const [viewLogsHistory, setViewLogsHistory] = useState<DeploymentHistory | null>(null);
  const [isDeployingId, setIsDeployingId] = useState<string | null>(null);

  const isClient = currentUser.role === 'client';
  const visibleProjects = isClient
    ? projects.filter(p => currentUser.assignedProjectIds?.includes(p.id))
    : projects;

  const filteredProjects = visibleProjects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.repoUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.serverName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.branch.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleQuickDeploy = async (project: AppProject, e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeployingId(project.id);
    const history = await triggerDeployment(project.id, 'manual');
    setIsDeployingId(null);
    setViewLogsHistory(history);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <GitBranch className="w-6 h-6 text-cyan-400" />
            <span>Git Auto-Deployment & Webhook CI/CD</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Otomasi build, git pull, migrasi database, dan zero-downtime deployment berbasis Webhook.
          </p>
        </div>

        {!isClient && (
          <div className="flex items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              onClick={() => setIsSimulatorOpen(true)}
              leftIcon={<Radio className="w-4 h-4" />}
              className="text-xs font-semibold"
            >
              Test Webhook Payload
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsNewProjectModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              New Git Webhook
            </Button>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari nama project, repo Git, branch, atau host server..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
        <div className="text-xs text-slate-400 font-mono hidden sm:block">
          Total: <strong className="text-white">{visibleProjects.length}</strong> Apps
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredProjects.map(project => {
          const recentDeploy = deployments.find(d => d.projectId === project.id);

          return (
            <Card
              key={project.id}
              hoverEffect
              glow="cyan"
              className="cursor-pointer group flex flex-col justify-between"
              onClick={() => setSelectedProject(project)}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                      {project.name}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate flex items-center gap-1.5">
                      <GitBranch className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span>{project.branch}</span>
                      <span className="text-slate-600">•</span>
                      <span className="truncate">{project.repoUrl.replace('https://github.com/', '')}</span>
                    </p>
                  </div>

                  <Badge
                    variant={project.lastDeployStatus === 'success' ? 'success' : project.lastDeployStatus === 'building' ? 'warning' : 'neutral'}
                    size="sm"
                    dot
                    pulse={project.lastDeployStatus === 'building'}
                  >
                    {project.lastDeployStatus}
                  </Badge>
                </div>

                {/* Target Node */}
                <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 mb-3 text-xs flex items-center justify-between text-slate-300">
                  <span className="text-slate-500">Deploy Server:</span>
                  <span className="font-semibold text-cyan-300 font-mono text-[11px]">{project.serverName}</span>
                </div>

                {/* Latest Commit Details */}
                {recentDeploy && (
                  <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/60 mb-3 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>Commit: <strong className="text-cyan-300">{recentDeploy.commitHash}</strong></span>
                      <span>{timeAgo(recentDeploy.startedAt)}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-mono line-clamp-1">{recentDeploy.commitMessage}</p>
                  </div>
                )}

                {/* Auto deploy toggle indicator */}
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span className={`h-2 w-2 rounded-full ${project.autoDeployEnabled ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' : 'bg-slate-600'}`} />
                  <span>Auto-deploy {project.autoDeployEnabled ? 'Aktif via Webhook' : 'Manual only'}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between" onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={(e) => handleQuickDeploy(project, e)}
                    isLoading={isDeployingId === project.id}
                    leftIcon={<Play className="w-3 h-3 text-cyan-400" />}
                    className="h-7 text-xs px-2.5"
                  >
                    Deploy
                  </Button>
                  {project.appUrl && (
                    <a
                      href={project.appUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 text-slate-400 hover:text-cyan-300 rounded-lg"
                      title="Open App URL"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedProject(project)}
                    className="text-xs text-slate-400 hover:text-white h-7 px-2"
                  >
                    Config & .env →
                  </Button>
                  {!isClient && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedProjectToDelete(project)}
                      className="h-7 w-7 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modals */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
      />

      <WebhookSimulatorModal
        project={selectedProject}
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        onTriggerSuccess={() => {}}
      />

      <ProjectDetailModal
        project={selectedProject}
        isOpen={!!selectedProject}
        onClose={() => setSelectedProject(null)}
        onViewLogs={(history) => {
          setSelectedProject(null);
          setViewLogsHistory(history);
        }}
      />

      <DeploymentLiveLogsModal
        project={activeLiveDeployProject}
        history={viewLogsHistory || activeLiveDeployHistory}
        isOpen={!!viewLogsHistory || (!!activeLiveDeployProject && !!activeLiveDeployHistory)}
        onClose={() => {
          setViewLogsHistory(null);
          setActiveLiveDeploy(null, null);
        }}
      />

      {/* Delete Project Confirm */}
      <ConfirmDialog
        isOpen={!!selectedProjectToDelete}
        onClose={() => setSelectedProjectToDelete(null)}
        onConfirm={() => {
          if (selectedProjectToDelete) {
            deleteProject(selectedProjectToDelete.id);
            setSelectedProjectToDelete(null);
          }
        }}
        title="Hapus Project CI/CD"
        message={`Apakah Anda yakin ingin menghapus project deployment "${selectedProjectToDelete?.name}"? Webhook URL akan dinonaktifkan.`}
        confirmText="Hapus Project"
        variant="danger"
      />
    </div>
  );
};
