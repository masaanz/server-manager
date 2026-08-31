import React, { useState } from 'react';
import { 
  Boxes, 
  Search, 
  Play, 
  Square, 
  RotateCw, 
  RefreshCw, 
  Trash2, 
  Terminal, 
  Plus, 
  CheckCircle2, 
  AlertCircle,
  Cpu,
  HardDrive,
  Layers,
  ArrowUpRight,
  Code
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LiveContainerLogsModal } from './LiveContainerLogsModal';
import { ComposeDeployModal } from './ComposeDeployModal';
import { ContainerExecModal } from './ContainerExecModal';
import { DockerContainer } from '@/types';

export const DockerManager: React.FC = () => {
  const { 
    containers, 
    servers, 
    startContainer, 
    stopContainer, 
    restartContainer, 
    rebuildContainer, 
    removeContainer,
    currentUser
  } = useServerContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServerId, setSelectedServerId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'running' | 'stopped'>('all');
  const [viewLogsContainer, setViewLogsContainer] = useState<DockerContainer | null>(null);
  const [execContainer, setExecContainer] = useState<DockerContainer | null>(null);
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);
  const [containerToDelete, setContainerToDelete] = useState<DockerContainer | null>(null);

  const isClient = currentUser.role === 'client';
  const visibleContainers = isClient
    ? containers.filter(c => currentUser.assignedServerIds?.includes(c.serverId))
    : containers;

  const filteredContainers = visibleContainers.filter(container => {
    const matchesSearch = 
      container.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      container.image.toLowerCase().includes(searchQuery.toLowerCase()) ||
      container.serverName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesServer = selectedServerId === 'all' || container.serverId === selectedServerId;
    const matchesStatus = selectedStatus === 'all' || container.status === selectedStatus;

    return matchesSearch && matchesServer && matchesStatus;
  });

  const runningCount = visibleContainers.filter(c => c.status === 'running').length;
  const stoppedCount = visibleContainers.length - runningCount;

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Boxes className="w-6 h-6 text-indigo-400" />
            <span>Manajemen Container Docker & Compose</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kendali container (Start, Stop, Restart, Rebuild), live logs stream, dan interactive shell exec.
          </p>
        </div>

        {!isClient && (
          <Button
            variant="accent"
            size="sm"
            onClick={() => setIsComposeModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs font-bold"
          >
            Deploy Docker Compose
          </Button>
        )}
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Containers</p>
            <h3 className="text-xl font-bold text-white mt-1">{visibleContainers.length} Container</h3>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Container Running</p>
            <h3 className="text-xl font-bold text-emerald-400 mt-1">{runningCount} Running</h3>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Container Stopped</p>
            <h3 className="text-xl font-bold text-slate-300 mt-1">{stoppedCount} Stopped</h3>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-400">
            <Square className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari nama container, image, atau server..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Server selector */}
          <select
            value={selectedServerId}
            onChange={e => setSelectedServerId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
          >
            <option value="all">Semua Server Node</option>
            {servers.map(s => (
              <option key={s.id} value={s.id}>{s.locationFlag} {s.name}</option>
            ))}
          </select>

          {/* Status selector */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="running">Running</option>
            <option value="stopped">Stopped</option>
          </select>
        </div>
      </div>

      {/* Containers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredContainers.map(container => (
          <Card key={container.id} hoverEffect glow="indigo" className="flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">{container.name}</h3>
                    <Badge variant={container.status === 'running' ? 'success' : 'danger'} size="sm" dot>
                      {container.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">Image: {container.image}</p>
                </div>
              </div>

              {/* Node location */}
              <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 mb-3 text-xs flex items-center justify-between text-slate-300">
                <span className="text-slate-500">Host Server:</span>
                <span className="font-semibold text-cyan-300 font-mono text-[11px]">{container.serverName}</span>
              </div>

              {/* Ports */}
              <div className="mb-3">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Port Bindings:</span>
                <div className="flex flex-wrap gap-1">
                  {container.ports.map((port, idx) => (
                    <span key={idx} className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {port}
                    </span>
                  ))}
                </div>
              </div>

              {/* Usage stats */}
              {container.status === 'running' && (
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/60 mb-2">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>CPU Usage</span>
                      <span className="font-mono font-semibold text-slate-200">{container.cpuPercent}%</span>
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${container.cpuPercent * 5}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>Memory</span>
                      <span className="font-mono font-semibold text-slate-200">{container.memoryUsageMb} MB</span>
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-400 rounded-full"
                        style={{ width: `${(container.memoryUsageMb / container.memoryLimitMb) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Actions Footer */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => setViewLogsContainer(container)}
                  leftIcon={<Terminal className="w-3 h-3 text-cyan-400" />}
                  className="text-xs h-7 px-2"
                >
                  Logs
                </Button>
                {container.status === 'running' && (
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => setExecContainer(container)}
                    leftIcon={<Code className="w-3 h-3 text-indigo-400" />}
                    className="text-xs h-7 px-2"
                  >
                    Exec
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-1">
                {container.status === 'running' ? (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => restartContainer(container.id)}
                      title="Restart Container"
                      className="h-7 w-7 text-cyan-400 hover:bg-slate-800"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => rebuildContainer(container.id)}
                      title="Rebuild Container Image"
                      className="h-7 w-7 text-amber-400 hover:bg-slate-800"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => stopContainer(container.id)}
                      title="Stop Container"
                      className="h-7 w-7 text-rose-400 hover:bg-slate-800"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => startContainer(container.id)}
                    title="Start Container"
                    className="h-7 w-7 text-emerald-400 hover:bg-slate-800"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </Button>
                )}

                {!isClient && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setContainerToDelete(container)}
                    title="Remove Container"
                    className="h-7 w-7 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Live Logs Modal */}
      <LiveContainerLogsModal
        container={viewLogsContainer}
        isOpen={!!viewLogsContainer}
        onClose={() => setViewLogsContainer(null)}
      />

      {/* Exec Container Modal */}
      <ContainerExecModal
        container={execContainer}
        isOpen={!!execContainer}
        onClose={() => setExecContainer(null)}
      />

      {/* Compose Deploy Modal */}
      <ComposeDeployModal
        isOpen={isComposeModalOpen}
        onClose={() => setIsComposeModalOpen(false)}
      />

      {/* Remove Container Confirm */}
      <ConfirmDialog
        isOpen={!!containerToDelete}
        onClose={() => setContainerToDelete(null)}
        onConfirm={() => {
          if (containerToDelete) {
            removeContainer(containerToDelete.id);
            setContainerToDelete(null);
          }
        }}
        title="Hapus Container Docker"
        message={`Apakah Anda yakin ingin menghapus container "${containerToDelete?.name}" di ${containerToDelete?.serverName}?`}
        confirmText="Hapus Container"
        variant="danger"
      />
    </div>
  );
};
