import React, { useState } from 'react';
import { 
  Server as ServerIcon, 
  Cpu, 
  HardDrive, 
  Activity, 
  Terminal, 
  RotateCw, 
  Power, 
  Boxes, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle,
  Play,
  Square,
  RefreshCw,
  Clock,
  Layers,
  Zap,
  Globe
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Tabs } from '@/components/common/Tabs';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Server } from '@/types';

interface ServerDetailModalProps {
  server: Server | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenTerminal: (server: Server) => void;
}

export const ServerDetailModal: React.FC<ServerDetailModalProps> = ({
  server,
  isOpen,
  onClose,
  onOpenTerminal
}) => {
  const { 
    containers, 
    rebootServer, 
    shutdownServer, 
    restartService, 
    pingServer, 
    restartContainer, 
    stopContainer, 
    startContainer 
  } = useServerContext();

  const [activeTab, setActiveTab] = useState<string>('metrics');
  const [showRebootConfirm, setShowRebootConfirm] = useState(false);
  const [showShutdownConfirm, setShowShutdownConfirm] = useState(false);
  const [isRebooting, setIsRebooting] = useState(false);
  const [isRestartingSvc, setIsRestartingSvc] = useState<string | null>(null);

  if (!server) return null;

  const serverContainers = containers.filter(c => c.serverId === server.id);

  const tabs = [
    { id: 'metrics', label: 'Overview & Metrik', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'services', label: 'Services & Daemons', icon: <Layers className="w-3.5 h-3.5" />, badge: server.services.length },
    { id: 'docker', label: 'Docker Containers', icon: <Boxes className="w-3.5 h-3.5" />, badge: serverContainers.length },
    { id: 'power', label: 'Power & Maintenance', icon: <Zap className="w-3.5 h-3.5" /> }
  ];

  const handleReboot = async () => {
    setIsRebooting(true);
    await rebootServer(server.id);
    setIsRebooting(false);
    setShowRebootConfirm(false);
  };

  const handleShutdown = async () => {
    await shutdownServer(server.id);
    setShowShutdownConfirm(false);
  };

  const handleRestartService = async (serviceName: string) => {
    setIsRestartingSvc(serviceName);
    await restartService(server.id, serviceName);
    setIsRestartingSvc(null);
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="2xl"
        title={
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <ServerIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-white tracking-tight">{server.name}</span>
                <span className="text-sm">{server.locationFlag}</span>
                <Badge
                  variant={server.status === 'online' ? 'success' : server.status === 'warning' ? 'warning' : 'danger'}
                  size="sm"
                  dot
                  pulse={server.status === 'online'}
                >
                  {server.status}
                </Badge>
              </div>
              <p className="text-xs font-mono text-slate-400">
                {server.ip}:{server.port} • {server.os} • Provider: {server.provider || 'Custom'}
              </p>
            </div>
          </div>
        }
        footer={
          <div className="flex items-center justify-between w-full">
            <div className="text-xs text-slate-400 font-mono flex items-center gap-3">
              <span>Ping: <strong className="text-emerald-400">{server.pingMs}ms</strong></span>
              <span>Uptime: <strong className="text-slate-200">{server.uptime}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => pingServer(server.id)}
                leftIcon={<Activity className="w-3.5 h-3.5" />}
              >
                Ping Check
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenTerminal(server);
                }}
                leftIcon={<Terminal className="w-3.5 h-3.5 text-slate-950" />}
              >
                Launch WebSSH
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Navigation Tabs */}
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

          {/* Tab 1: Live Metrics */}
          {activeTab === 'metrics' && (
            <div className="space-y-5">
              {/* Gauges row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* CPU Gauge */}
                <Card className="bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-cyan-400" /> CPU Load
                    </span>
                    <span className="text-sm font-mono font-bold text-white">{server.currentCpu}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        server.currentCpu > 80 ? 'bg-rose-500' : server.currentCpu > 60 ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${server.currentCpu}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">{server.cpuCores} vCPU Cores Active</p>
                </Card>

                {/* RAM Gauge */}
                <Card className="bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-indigo-400" /> RAM Memory
                    </span>
                    <span className="text-sm font-mono font-bold text-white">{server.currentRam}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        server.currentRam > 85 ? 'bg-rose-500' : server.currentRam > 70 ? 'bg-amber-400' : 'bg-indigo-400'
                      }`}
                      style={{ width: `${server.currentRam}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {((server.totalRamGb * server.currentRam) / 100).toFixed(1)} GB / {server.totalRamGb} GB Digunakan
                  </p>
                </Card>

                {/* Disk Gauge */}
                <Card className="bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-emerald-400" /> Disk NVMe
                    </span>
                    <span className="text-sm font-mono font-bold text-white">{server.currentDisk}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-emerald-400 rounded-full"
                      style={{ width: `${server.currentDisk}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {Math.round((server.totalDiskGb * server.currentDisk) / 100)} GB / {server.totalDiskGb} GB Digunakan
                  </p>
                </Card>
              </div>

              {/* Hardware Spec Table */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Spesifikasi & Informasi Node</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Sistem Operasi</span>
                    <span className="font-semibold text-slate-200">{server.os}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Lokasi Datacenter</span>
                    <span className="font-semibold text-slate-200">{server.location}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Metode Auth</span>
                    <span className="font-semibold text-slate-200 uppercase font-mono">SSH {server.authType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Traffic I/O</span>
                    <span className="font-semibold text-cyan-300 font-mono">{server.networkTrafficMb} MB/s</span>
                  </div>
                </div>
              </div>

              {/* Tags & Client Assignment */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Tag Server:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {server.tags.map(t => (
                      <span key={t} className="px-2 py-0.5 rounded-md bg-slate-800 text-cyan-300 border border-cyan-500/30 text-[11px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
                {server.clientName && (
                  <div className="text-slate-400 text-right">
                    <span className="text-slate-500">Client:</span> <strong className="text-slate-200">{server.clientName}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Services & Daemons */}
          {activeTab === 'services' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Daftar service krusial di dalam VPS klien:</span>
                <span className="text-emerald-400 font-semibold">{server.services.filter(s => s.status === 'active').length} / {server.services.length} Active</span>
              </div>

              <div className="divide-y divide-slate-800/80 rounded-xl bg-slate-900/60 border border-slate-800 overflow-hidden">
                {server.services.map(svc => (
                  <div key={svc.name} className="p-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                      <div>
                        <h4 className="text-xs font-bold text-white">{svc.displayName}</h4>
                        <p className="text-[11px] font-mono text-slate-400">systemd unit: {svc.name}.service {svc.uptime ? `(Uptime: ${svc.uptime})` : ''}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {svc.memoryUsageMb && (
                        <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                          RAM: {svc.memoryUsageMb} MB
                        </span>
                      )}
                      <Button
                        variant="glass"
                        size="sm"
                        isLoading={isRestartingSvc === svc.name}
                        onClick={() => handleRestartService(svc.name)}
                        leftIcon={<RotateCw className="w-3 h-3 text-cyan-400" />}
                        className="text-xs h-7 px-2.5"
                      >
                        Restart Service
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Docker Containers */}
          {activeTab === 'docker' && (
            <div className="space-y-3">
              {serverContainers.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-slate-800">
                  <Boxes className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">Tidak ada container Docker yang berjalan di server ini.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {serverContainers.map(container => (
                    <div key={container.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">{container.name}</h4>
                          <Badge variant={container.status === 'running' ? 'success' : 'danger'} size="sm">
                            {container.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">{container.image} • {container.ports.join(', ')}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {container.status === 'running' ? (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => restartContainer(container.id)}
                              title="Restart Container"
                              className="h-7 w-7 text-cyan-400"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => stopContainer(container.id)}
                              title="Stop Container"
                              className="h-7 w-7 text-rose-400"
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
                            className="h-7 w-7 text-emerald-400"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Power & Maintenance Controls */}
          {activeTab === 'power' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-800/40 space-y-3">
                <div className="flex items-center gap-2 text-rose-300 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Zona Kendali Daya & Reboot (High Privilege)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Perintah ini akan dikirimkan langsung melalui koneksi SSH root. Pastikan tidak ada transaksi database aktif sebelum melakukan reboot.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setShowRebootConfirm(true)}
                    leftIcon={<RotateCw className="w-3.5 h-3.5" />}
                  >
                    Reboot Server
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowShutdownConfirm(true)}
                    leftIcon={<Power className="w-3.5 h-3.5 text-rose-400" />}
                    className="border-rose-900/60 hover:bg-rose-950/40 text-rose-300"
                  >
                    Shutdown Node
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Reboot Confirm */}
      <ConfirmDialog
        isOpen={showRebootConfirm}
        onClose={() => setShowRebootConfirm(false)}
        onConfirm={handleReboot}
        isLoading={isRebooting}
        title="Konfirmasi Reboot Server"
        message={`Apakah Anda yakin ingin me-reboot server "${server.name}" (${server.ip})? Semua koneksi client dan proses aktif akan di-restart.`}
        confirmText="Reboot Sekarang"
        variant="danger"
      />

      {/* Shutdown Confirm */}
      <ConfirmDialog
        isOpen={showShutdownConfirm}
        onClose={() => setShowShutdownConfirm(false)}
        onConfirm={handleShutdown}
        title="Konfirmasi Matikan Server (Shutdown)"
        message={`PERINGATAN: Mematikan server "${server.name}" akan membuat VPS offline. Anda mungkin perlu menyalakannya kembali melalui dashboard provider VPS.`}
        confirmText="Matikan Server"
        variant="danger"
      />
    </>
  );
};
