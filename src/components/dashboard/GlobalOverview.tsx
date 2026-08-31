import React, { useState } from 'react';
import { 
  Server as ServerIcon, 
  Boxes, 
  Cpu, 
  HardDrive, 
  Activity, 
  Zap, 
  Terminal, 
  GitBranch, 
  Plus
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { StatsCard } from '@/components/common/StatsCard';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { timeAgo } from '@/lib/utils';
import { Server } from '@/types';

interface GlobalOverviewProps {
  onSelectServer: (server: Server) => void;
  onOpenAddServer: () => void;
  onOpenNewProject: () => void;
  onOpenTerminal: (server?: Server) => void;
  onOpenBulkRunner: () => void;
  onNavigateTab: (tab: any) => void;
}

export const GlobalOverview: React.FC<GlobalOverviewProps> = ({
  onSelectServer,
  onOpenAddServer,
  onOpenNewProject,
  onOpenTerminal,
  onNavigateTab
}) => {
  const { servers, containers, deployments, pingServer, runBulkSystemUpdate } = useServerContext();
  const [isUpdatingAll, setIsUpdatingAll] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string>('all');

  // Stats calculation
  const totalServers = servers.length;
  const onlineServers = servers.filter(s => s.status === 'online').length;
  const warningServers = servers.filter(s => s.status === 'warning').length;
  const totalContainers = containers.length;
  const runningContainers = containers.filter(c => c.status === 'running').length;

  const avgCpu = totalServers > 0 ? Math.round(servers.reduce((acc, s) => acc + s.currentCpu, 0) / totalServers) : 0;
  const totalRamGb = servers.reduce((acc, s) => acc + s.totalRamGb, 0);
  const usedRamGb = Math.round(servers.reduce((acc, s) => acc + (s.totalRamGb * s.currentRam) / 100, 0));
  const ramAvgPercent = totalRamGb > 0 ? Math.round((usedRamGb / totalRamGb) * 100) : 0;

  const allTags = Array.from(new Set(servers.flatMap(s => s.tags || [])));

  const filteredServers = selectedTag === 'all' 
    ? servers 
    : servers.filter(s => (s.tags || []).includes(selectedTag));

  // Chart data aggregated
  const chartData = [
    { time: '18:00', cpuAvg: 32, ramAvg: 54, netIn: 180, netOut: 340 },
    { time: '19:00', cpuAvg: 38, ramAvg: 56, netIn: 240, netOut: 480 },
    { time: '20:00', cpuAvg: 46, ramAvg: 61, netIn: 320, netOut: 620 },
    { time: '21:00', cpuAvg: 41, ramAvg: 59, netIn: 280, netOut: 530 },
    { time: '22:00', cpuAvg: 35, ramAvg: 58, netIn: 210, netOut: 410 },
    { time: '23:00', cpuAvg: avgCpu, ramAvg: ramAvgPercent, netIn: 195, netOut: 390 },
  ];

  const handleBulkUpdate = async () => {
    setIsUpdatingAll(true);
    await runBulkSystemUpdate(servers.map(s => s.id));
    setIsUpdatingAll(false);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Banner & Quick Operations Bar */}
      <div className="relative rounded-3xl p-6 lg:p-8 bg-gradient-to-r from-[#0b1b36] via-[#0d162a] to-[#120e28] border border-cyan-500/20 shadow-2xl overflow-hidden">
        {/* Glow blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>Centralized Infrastructure Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Pusat Kendali Server & Git CI/CD
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Pantau armada VPS, streaming log container Docker, dan kelola rilis otomatis berbasis Git webhook dalam satu dashboard terpadu.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="md"
              onClick={() => onOpenTerminal()}
              leftIcon={<Terminal className="w-4 h-4 text-slate-950" />}
              className="text-xs font-bold"
            >
              Open WebSSH
            </Button>
            <Button
              variant="accent"
              size="md"
              onClick={handleBulkUpdate}
              isLoading={isUpdatingAll}
              leftIcon={<Zap className="w-4 h-4" />}
              className="text-xs font-semibold"
            >
              Bulk Update (apt)
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={onOpenNewProject}
              leftIcon={<GitBranch className="w-4 h-4 text-indigo-400" />}
              className="text-xs font-semibold bg-slate-900/60"
            >
              New Git Hook
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          title="Total Server Fleet"
          value={`${onlineServers}/${totalServers}`}
          subtitle={`${warningServers} perlu perhatian • 100% Uptime`}
          icon={<ServerIcon className="w-5 h-5 text-cyan-400" />}
          glow="cyan"
          progress={{
            current: onlineServers,
            max: totalServers || 1,
            unit: 'Online'
          }}
          onClick={() => onNavigateTab('servers')}
        />

        <StatsCard
          title="Docker Containers"
          value={runningContainers}
          subtitle={`${totalContainers - runningContainers} container berhenti`}
          icon={<Boxes className="w-5 h-5 text-indigo-400" />}
          glow="indigo"
          progress={{
            current: runningContainers,
            max: totalContainers || 1,
            unit: 'Active'
          }}
          onClick={() => onNavigateTab('docker')}
        />

        <StatsCard
          title="Rata-rata Beban CPU"
          value={`${avgCpu}%`}
          subtitle="Load normal pada seluruh node"
          icon={<Cpu className="w-5 h-5 text-emerald-400" />}
          glow="emerald"
          progress={{
            current: avgCpu,
            max: 100,
            unit: '%'
          }}
        />

        <StatsCard
          title="Penggunaan RAM Armada"
          value={`${usedRamGb} GB`}
          subtitle={`Dari total alokasi ${totalRamGb} GB`}
          icon={<HardDrive className="w-5 h-5 text-purple-400" />}
          glow="none"
          progress={{
            current: usedRamGb,
            max: totalRamGb || 1,
            unit: 'GB'
          }}
        />
      </div>

      {/* Charts & Deployments Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Fleet Performance Chart */}
        <Card className="lg:col-span-2" glow="cyan">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>Metrik Beban & Bandwidth Armada</span>
              </CardTitle>
              <CardDescription>Pemantauan utilisasi CPU, RAM, dan I/O Network dalam 6 jam terakhir</CardDescription>
            </div>
            <Badge variant="cyan" size="sm" dot pulse>Live 4s</Badge>
          </CardHeader>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="ramGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0d1424', 
                    borderColor: '#334155', 
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="cpuAvg" 
                  name="Avg CPU (%)" 
                  stroke="#06b6d4" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#cpuGradient)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="ramAvg" 
                  name="Avg RAM (%)" 
                  stroke="#6366f1" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#ramGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-center gap-6 pt-3 border-t border-slate-800 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              <span>CPU Utilization (%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
              <span>RAM Allocation (%)</span>
            </div>
          </div>
        </Card>

        {/* Recent CI/CD Deployments Activity */}
        <Card glow="indigo">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-indigo-400" />
                <span>Rilis Webhook Terbaru</span>
              </CardTitle>
              <CardDescription>Riwayat deploy otomatis via Git</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigateTab('deploy')} className="text-xs text-cyan-400 p-0 h-auto">
              Lihat Semua →
            </Button>
          </CardHeader>

          <div className="space-y-3">
            {deployments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 font-mono">
                Belum ada rilis deployment tercatat.
              </div>
            ) : (
              deployments.slice(0, 3).map(dep => (
                <div key={dep.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white truncate max-w-[170px]">{dep.projectName}</span>
                    <Badge variant={dep.status === 'success' ? 'success' : dep.status === 'building' ? 'warning' : 'danger'} size="sm">
                      {dep.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1 font-mono">{dep.commitMessage}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60 font-mono">
                    <span>Commit: {dep.commitHash}</span>
                    <span>{timeAgo(dep.startedAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Server Fleet Grid with Tag Filtering */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <ServerIcon className="w-5 h-5 text-cyan-400" />
              <span>Status Node Server</span>
            </h2>
            <p className="text-xs text-slate-400">Klik pada server untuk membuka detail metrik, container, dan kontrol service.</p>
          </div>

          {/* Tag Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-1">
            <button
              onClick={() => setSelectedTag('all')}
              className={`px-3 py-1 text-xs rounded-lg font-medium transition cursor-pointer ${
                selectedTag === 'all'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Semua ({servers.length})
            </button>
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition whitespace-nowrap cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>

        {/* Server Cards Grid */}
        {filteredServers.length === 0 ? (
          <Card glow="cyan" className="p-10 text-center col-span-full space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
              <ServerIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Belum Ada Node VPS yang Terdaftar</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Hubungkan server VPS pertama Anda (Ubuntu 22/24 / Debian) menggunakan arsitektur Master-SSH tanpa perlu instalasi agent di server klien.
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={onOpenAddServer}
              leftIcon={<Plus className="w-4 h-4" />}
              className="shadow-lg shadow-cyan-500/25"
            >
              Hubungkan Node VPS Pertama
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredServers.map(server => (
            <Card
              key={server.id}
              hoverEffect
              glow={server.status === 'warning' ? 'rose' : 'cyan'}
              className="group cursor-pointer flex flex-col justify-between"
              onClick={() => onSelectServer(server)}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{server.locationFlag}</span>
                      <h3 className="text-sm font-bold text-white truncate group-hover:text-cyan-300 transition-colors">
                        {server.name}
                      </h3>
                    </div>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">{server.ip}:{server.port}</p>
                  </div>
                  <Badge
                    variant={server.status === 'online' ? 'success' : server.status === 'warning' ? 'warning' : 'danger'}
                    size="sm"
                    dot
                    pulse={server.status === 'online'}
                  >
                    {server.status}
                  </Badge>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {(server.tags || []).slice(0, 3).map(tag => (
                    <span key={tag} className="px-2 py-0.5 text-[10px] rounded-md bg-slate-800/80 text-slate-300 border border-slate-700/50">
                      {tag}
                    </span>
                  ))}
                  {(server.tags || []).length > 3 && (
                    <span className="px-1.5 py-0.5 text-[10px] rounded-md bg-slate-800/50 text-slate-400">
                      +{(server.tags || []).length - 3}
                    </span>
                  )}
                </div>

                {/* Resource Gauges */}
                <div className="grid grid-cols-3 gap-2.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 mb-3">
                  {/* CPU */}
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>CPU</span>
                      <span className="font-mono font-semibold text-slate-200">{server.currentCpu}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          server.currentCpu > 80 ? 'bg-rose-500' : server.currentCpu > 60 ? 'bg-amber-400' : 'bg-cyan-400'
                        }`}
                        style={{ width: `${server.currentCpu}%` }}
                      />
                    </div>
                  </div>

                  {/* RAM */}
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>RAM</span>
                      <span className="font-mono font-semibold text-slate-200">{server.currentRam}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          server.currentRam > 85 ? 'bg-rose-500' : server.currentRam > 70 ? 'bg-amber-400' : 'bg-indigo-400'
                        }`}
                        style={{ width: `${server.currentRam}%` }}
                      />
                    </div>
                  </div>

                  {/* Disk */}
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>DISK</span>
                      <span className="font-mono font-semibold text-slate-200">{server.currentDisk}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          server.currentDisk > 85 ? 'bg-rose-500' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${server.currentDisk}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Active services pills */}
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span className="text-slate-500">Services:</span>
                  {(server.services || []).slice(0, 4).map(s => (
                    <span
                      key={s.name}
                      className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono flex items-center gap-1"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {s.name}
                    </span>
                  ))}
                  {(server.services || []).length > 4 && (
                    <span className="text-slate-500">+{(server.services || []).length - 4}</span>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                  <span>Ping: <strong className="text-emerald-400">{server.pingMs}ms</strong></span>
                  <span>Uptime: {(server.uptime || '0d').split(' ')[0]}</span>
                </div>

                <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => pingServer(server.id)}
                    title="Ping Check"
                    className="h-7 w-7 text-slate-400 hover:text-cyan-300 rounded-lg p-1"
                  >
                    <Activity className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => onOpenTerminal(server)}
                    leftIcon={<Terminal className="w-3 h-3 text-cyan-400" />}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    SSH
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  </div>
);
};
