import React, { useState } from 'react';
import { 
  Server as ServerIcon, 
  Search, 
  Plus, 
  Terminal, 
  Activity, 
  RotateCw, 
  Trash2, 
  Layers, 
  ExternalLink,
  Cpu,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Server } from '@/types';

interface ServerListProps {
  onSelectServer: (server: Server) => void;
  onOpenAddServer: () => void;
  onOpenTerminal: (server: Server) => void;
}

export const ServerList: React.FC<ServerListProps> = ({
  onSelectServer,
  onOpenAddServer,
  onOpenTerminal
}) => {
  const { servers, deleteServer, rebootServer, pingServer, runBulkSystemUpdate, currentUser } = useServerContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'warning' | 'offline'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedServerToDelete, setSelectedServerToDelete] = useState<Server | null>(null);
  const [selectedServerIds, setSelectedServerIds] = useState<string[]>([]);
  const [isBulkRunning, setIsBulkRunning] = useState(false);

  const isClient = currentUser.role === 'client';
  const visibleServers = isClient
    ? servers.filter(s => currentUser.assignedServerIds?.includes(s.id))
    : servers;

  const allTags = Array.from(new Set(visibleServers.flatMap(s => s.tags)));

  const filteredServers = visibleServers.filter(server => {
    const matchesSearch = 
      server.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      server.ip.includes(searchQuery) ||
      server.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesTag = selectedTag === 'all' || server.tags.includes(selectedTag);
    const matchesStatus = statusFilter === 'all' || server.status === statusFilter;

    return matchesSearch && matchesTag && matchesStatus;
  });

  const toggleSelectAll = () => {
    if (selectedServerIds.length === filteredServers.length) {
      setSelectedServerIds([]);
    } else {
      setSelectedServerIds(filteredServers.map(s => s.id));
    }
  };

  const toggleSelectServer = (id: string) => {
    setSelectedServerIds(prev => 
      prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]
    );
  };

  const handleBulkUpdateSelected = async () => {
    if (selectedServerIds.length === 0) return;
    setIsBulkRunning(true);
    await runBulkSystemUpdate(selectedServerIds);
    setIsBulkRunning(false);
    setSelectedServerIds([]);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <ServerIcon className="w-6 h-6 text-cyan-400" />
            <span>Manajemen Node VPS (Server Fleet)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Total {visibleServers.length} server terdaftar dalam jaringan control plane.
          </p>
        </div>

        {!isClient && (
          <div className="flex items-center gap-2.5">
            {selectedServerIds.length > 0 && (
              <Button
                variant="accent"
                size="sm"
                isLoading={isBulkRunning}
                onClick={handleBulkUpdateSelected}
                leftIcon={<Zap className="w-3.5 h-3.5" />}
                className="text-xs"
              >
                Update {selectedServerIds.length} Server (apt)
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenAddServer}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Add Server
            </Button>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter nama server, IP, atau tag..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="online">Online</option>
            <option value="warning">Warning / High Load</option>
            <option value="offline">Offline</option>
          </select>

          {/* Tag Filter */}
          <select
            value={selectedTag}
            onChange={e => setSelectedTag(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
          >
            <option value="all">Semua Tag</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>#{tag}</option>
            ))}
          </select>

          {/* View switcher */}
          <div className="flex rounded-xl bg-slate-950 border border-slate-800 p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition cursor-pointer ${
                viewMode === 'grid' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition cursor-pointer ${
                viewMode === 'table' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Grid View */}
      {filteredServers.length === 0 ? (
        <Card glow="cyan" className="p-12 text-center col-span-full space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
            <ServerIcon className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">Belum Ada Server VPS yang Terdaftar</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Hubungkan server VPS pertama Anda (Ubuntu 22/24 / Debian) menggunakan arsitektur Master-SSH tanpa perlu instalasi agent di server klien.
            </p>
          </div>
          {!isClient && (
            <Button
              variant="primary"
              size="md"
              onClick={onOpenAddServer}
              leftIcon={<Plus className="w-4 h-4" />}
              className="shadow-lg shadow-cyan-500/25"
            >
              Hubungkan Node VPS Pertama
            </Button>
          )}
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServers.map(server => (
            <Card
              key={server.id}
              hoverEffect
              glow={server.status === 'warning' ? 'rose' : 'cyan'}
              className="cursor-pointer group flex flex-col justify-between"
              onClick={() => onSelectServer(server)}
            >
              <div>
                {/* Header with checkbox & status */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {!isClient && (
                      <input
                        type="checkbox"
                        checked={selectedServerIds.includes(server.id)}
                        onChange={e => {
                          e.stopPropagation();
                          toggleSelectServer(server.id);
                        }}
                        className="mt-1 h-3.5 w-3.5 rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0 cursor-pointer"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{server.locationFlag}</span>
                        <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                          {server.name}
                        </h3>
                      </div>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">{server.ip}:{server.port}</p>
                    </div>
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
                  {server.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 text-[10px] rounded-md bg-slate-800 text-slate-300 border border-slate-700/60">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Resource Gauges */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 mb-3">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>CPU</span>
                      <span className="font-mono font-semibold text-slate-200">{server.currentCpu}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${server.currentCpu > 80 ? 'bg-rose-500' : 'bg-cyan-400'}`}
                        style={{ width: `${server.currentCpu}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>RAM</span>
                      <span className="font-mono font-semibold text-slate-200">{server.currentRam}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${server.currentRam > 80 ? 'bg-rose-500' : 'bg-indigo-400'}`}
                        style={{ width: `${server.currentRam}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span>DISK</span>
                      <span className="font-mono font-semibold text-slate-200">{server.currentDisk}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full"
                        style={{ width: `${server.currentDisk}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Specs Pill */}
                <p className="text-[11px] text-slate-400">
                  {server.cpuCores} vCPU • {server.totalRamGb} GB RAM • {server.totalDiskGb} GB NVMe • {server.provider || 'Custom'}
                </p>
              </div>

              {/* Footer */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between" onClick={e => e.stopPropagation()}>
                <div className="text-[11px] font-mono text-slate-400">
                  Ping: <strong className="text-emerald-400">{server.pingMs}ms</strong>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => onOpenTerminal(server)}
                    leftIcon={<Terminal className="w-3 h-3 text-cyan-400" />}
                    className="h-7 text-xs px-2.5"
                  >
                    SSH
                  </Button>
                  {!isClient && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedServerToDelete(server)}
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
      ) : (
        /* Table View */
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  {!isClient && (
                    <th className="p-3.5 w-10">
                      <input
                        type="checkbox"
                        checked={selectedServerIds.length === filteredServers.length && filteredServers.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-slate-700 bg-slate-900 text-cyan-500 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="p-3.5">Server Node</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">CPU Load</th>
                  <th className="p-3.5">RAM Usage</th>
                  <th className="p-3.5">Disk</th>
                  <th className="p-3.5">Latency</th>
                  <th className="p-3.5">Uptime</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredServers.map(server => (
                  <tr
                    key={server.id}
                    onClick={() => onSelectServer(server)}
                    className="hover:bg-slate-800/40 cursor-pointer transition"
                  >
                    {!isClient && (
                      <td className="p-3.5" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedServerIds.includes(server.id)}
                          onChange={() => toggleSelectServer(server.id)}
                          className="rounded border-slate-700 bg-slate-900 text-cyan-500 cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <span>{server.locationFlag}</span>
                        <div>
                          <p className="font-bold text-white">{server.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">{server.ip}:{server.port}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <Badge
                        variant={server.status === 'online' ? 'success' : server.status === 'warning' ? 'warning' : 'danger'}
                        size="sm"
                        dot
                      >
                        {server.status}
                      </Badge>
                    </td>
                    <td className="p-3.5 font-mono font-semibold text-slate-200">
                      {server.currentCpu}%
                    </td>
                    <td className="p-3.5 font-mono text-slate-200">
                      {server.currentRam}% ({((server.totalRamGb * server.currentRam) / 100).toFixed(1)} GB)
                    </td>
                    <td className="p-3.5 font-mono text-slate-200">
                      {server.currentDisk}%
                    </td>
                    <td className="p-3.5 font-mono text-emerald-400 font-semibold">
                      {server.pingMs}ms
                    </td>
                    <td className="p-3.5 text-slate-300">
                      {server.uptime}
                    </td>
                    <td className="p-3.5 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="glass"
                          size="sm"
                          onClick={() => onOpenTerminal(server)}
                          leftIcon={<Terminal className="w-3 h-3 text-cyan-400" />}
                          className="h-7 text-xs px-2"
                        >
                          SSH
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Server Confirm */}
      <ConfirmDialog
        isOpen={!!selectedServerToDelete}
        onClose={() => setSelectedServerToDelete(null)}
        onConfirm={() => {
          if (selectedServerToDelete) {
            deleteServer(selectedServerToDelete.id);
            setSelectedServerToDelete(null);
          }
        }}
        title="Hapus Server dari Dashboard"
        message={`Apakah Anda yakin ingin menghapus "${selectedServerToDelete?.name}" (${selectedServerToDelete?.ip}) dari control plane? Data di server fisik tidak akan dihapus.`}
        confirmText="Hapus Server"
        variant="danger"
      />
    </div>
  );
};
