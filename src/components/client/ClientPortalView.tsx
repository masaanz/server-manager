import React, { useState } from 'react';
import { 
  Users, 
  Server as ServerIcon, 
  Boxes, 
  GitBranch, 
  RotateCw, 
  ExternalLink, 
  ShieldAlert, 
  CheckCircle2, 
  Cpu, 
  HardDrive,
  Activity,
  Terminal,
  Lock
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { timeAgo } from '@/lib/utils';

export const ClientPortalView: React.FC = () => {
  const { 
    servers, 
    containers, 
    projects, 
    deployments, 
    rebootServer, 
    restartContainer, 
    currentUser, 
    switchUserRole 
  } = useServerContext();

  const [showRebootConfirm, setShowRebootConfirm] = useState(false);
  const [isRebooting, setIsRebooting] = useState(false);

  // Client server is srv_03
  const clientServer = servers.find(s => s.id === 'srv_03') || servers[0];
  const clientContainers = containers.filter(c => c.serverId === clientServer.id);
  const clientProject = projects.find(p => p.serverId === clientServer.id) || projects[1];
  const clientDeployments = deployments.filter(d => d.projectId === clientProject?.id);

  const handleClientReboot = async () => {
    setIsRebooting(true);
    await rebootServer(clientServer.id);
    setIsRebooting(false);
    setShowRebootConfirm(false);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* RBAC Notice Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-950/60 via-slate-900 to-indigo-950/60 border border-purple-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Portal Klien (Role-Based Access Control)</span>
              <Badge variant="purple" size="sm">Client View</Badge>
            </h2>
            <p className="text-xs text-slate-300">
              Klien hanya melihat resource miliknya (<strong>PT Klien Utama</strong>) tanpa izin terminal SSH root atau konfigurasi server lain.
            </p>
          </div>
        </div>

        <Button
          variant="glass"
          size="sm"
          onClick={() => switchUserRole(currentUser.role === 'client' ? 'superadmin' : 'client')}
          className="text-xs"
        >
          {currentUser.role === 'client' ? 'Kembali ke Superadmin' : 'Pratinjau Mode Klien'}
        </Button>
      </div>

      {/* Client Server Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Server Stats & Safe Controls */}
        <Card className="lg:col-span-2 space-y-4" glow="cyan">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <ServerIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">{clientServer.name}</h3>
                  <span>{clientServer.locationFlag}</span>
                  <Badge variant={clientServer.status === 'online' ? 'success' : 'warning'} size="sm" dot>
                    {clientServer.status}
                  </Badge>
                </div>
                <p className="text-xs font-mono text-slate-400">
                  IP: {clientServer.ip} • Lokasi: {clientServer.location} • Uptime: {clientServer.uptime}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowRebootConfirm(true)}
              leftIcon={<RotateCw className="w-3.5 h-3.5 text-amber-400" />}
              className="text-xs border-slate-700"
            >
              Reboot Safe
            </Button>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>CPU Load</span>
                <span className="font-mono font-bold text-white">{clientServer.currentCpu}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${clientServer.currentCpu}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>RAM Usage</span>
                <span className="font-mono font-bold text-white">{clientServer.currentRam}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${clientServer.currentRam}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Disk Storage</span>
                <span className="font-mono font-bold text-white">{clientServer.currentDisk}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${clientServer.currentDisk}%` }} />
              </div>
            </div>
          </div>

          {/* Client Containers */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2">Aplikasi & Service Berjalan</h4>
            <div className="space-y-2">
              {clientContainers.map(cnt => (
                <div key={cnt.id} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="text-xs font-bold text-white">{cnt.name}</h5>
                      <Badge variant="success" size="sm">{cnt.status}</Badge>
                    </div>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">{cnt.ports.join(', ')}</p>
                  </div>
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => restartContainer(cnt.id)}
                    leftIcon={<RotateCw className="w-3 h-3 text-cyan-400" />}
                    className="text-xs h-7 px-2.5"
                  >
                    Restart App
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Right: Restricted Security Notice & Git Deployments */}
        <div className="space-y-4">
          <Card className="bg-slate-900/90 border-purple-500/20">
            <div className="flex items-center gap-2 text-purple-300 font-bold text-xs mb-2">
              <Lock className="w-4 h-4" />
              <span>Hak Akses Terproteksi (Client Role)</span>
            </div>
            <ul className="text-xs text-slate-400 space-y-2 leading-relaxed">
              <li className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Melihat utilisasi hardware & status aplikasi</span>
              </li>
              <li className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Melakukan restart service aplikasi</span>
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                <span className="line-through">Akses Shell Root SSH (Dinonaktifkan)</span>
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                <span className="line-through">Mengubah Rule Firewall / SSH Keys</span>
              </li>
            </ul>
          </Card>

          {/* Project Details */}
          {clientProject && (
            <Card>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white">{clientProject.name}</span>
                <Badge variant="success" size="sm">Active</Badge>
              </div>
              <p className="text-xs text-slate-400 font-mono mb-3">{clientProject.repoUrl}</p>
              {clientProject.appUrl && (
                <a
                  href={clientProject.appUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-cyan-500/20 transition"
                >
                  <span>Kunjungi Website Live</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Reboot Confirm */}
      <ConfirmDialog
        isOpen={showRebootConfirm}
        onClose={() => setShowRebootConfirm(false)}
        onConfirm={handleClientReboot}
        isLoading={isRebooting}
        title="Reboot Safe VPS Klien"
        message={`Apakah Anda yakin ingin me-restart server "${clientServer.name}"? Proses akan membutuhkan waktu sekitar 15-30 detik.`}
        confirmText="Reboot Sekarang"
        variant="warning"
      />
    </div>
  );
};
