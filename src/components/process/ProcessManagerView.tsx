import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, 
  Search, 
  RefreshCw, 
  Skull, 
  Server as ServerIcon, 
  AlertTriangle, 
  CheckCircle2, 
  Play, 
  Pause,
  Filter,
  Cpu,
  Layers,
  Clock,
  Shield,
  X
} from 'lucide-react';
import { useServerContext } from '../../context/ServerContext';
import { api } from '../../lib/api';
import { ProcessItem } from '../../types';

export const ProcessManagerView: React.FC = () => {
  const { servers } = useServerContext();
  const [selectedServerId, setSelectedServerId] = useState<string>('');
  const [processes, setProcesses] = useState<ProcessItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'cpu' | 'mem' | 'pid'>('cpu');
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(5); // 0 = off, 3, 5, 10
  const [targetKillProcess, setTargetKillProcess] = useState<ProcessItem | null>(null);
  const [killSignal, setKillSignal] = useState<'15' | '9'>('15');
  const [killLoading, setKillLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Set default selected server
  useEffect(() => {
    if (servers.length > 0 && !selectedServerId) {
      setSelectedServerId(servers[0].id);
    }
  }, [servers, selectedServerId]);

  const fetchProcesses = async (serverId: string) => {
    if (!serverId) return;
    setLoading(true);
    try {
      const res = await api.getProcesses(serverId);
      if (res.success && Array.isArray(res.data)) {
        setProcesses(res.data);
      }
    } catch (err: any) {
      console.warn('Failed to fetch processes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedServerId) {
      fetchProcesses(selectedServerId);
    }
  }, [selectedServerId]);

  // Auto-refresh timer
  useEffect(() => {
    if (autoRefreshInterval <= 0 || !selectedServerId) return;

    const timer = setInterval(() => {
      fetchProcesses(selectedServerId);
    }, autoRefreshInterval * 1000);

    return () => clearInterval(timer);
  }, [autoRefreshInterval, selectedServerId]);

  const handleKillProcess = async () => {
    if (!targetKillProcess || !selectedServerId) return;
    setKillLoading(true);
    try {
      const res = await api.killProcess(selectedServerId, targetKillProcess.pid, killSignal);
      if (res.success) {
        setStatusMessage({ type: 'success', text: res.message || `Proses PID ${targetKillProcess.pid} berhasil dihentikan.` });
        setTargetKillProcess(null);
        fetchProcesses(selectedServerId);
      } else {
        setStatusMessage({ type: 'error', text: res.message || 'Gagal menghentikan proses.' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Terjadi kesalahan saat menghentikan proses.' });
    } finally {
      setKillLoading(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const filteredProcesses = useMemo(() => {
    return processes
      .filter(p => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.pid.toString().includes(q) ||
          p.command.toLowerCase().includes(q) ||
          p.user.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'cpu') return b.cpuPercent - a.cpuPercent;
        if (sortBy === 'mem') return b.memPercent - a.memPercent;
        return a.pid - b.pid;
      });
  }, [processes, searchQuery, sortBy]);

  const selectedServer = servers.find(s => s.id === selectedServerId);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Header View */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-7 h-7 text-cyan-400" />
            Live Process Explorer
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Realtime Task Manager & Process Monitor via SSH Agentless Engine (<code className="text-cyan-400/80">top</code>/<code className="text-cyan-400/80">htop</code> Web)
          </p>
        </div>

        {/* Server Switcher & Refresh Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 shadow-sm">
            <ServerIcon className="w-4 h-4 text-cyan-400" />
            <select
              value={selectedServerId}
              onChange={e => setSelectedServerId(e.target.value)}
              className="bg-transparent text-sm text-white font-medium focus:outline-none cursor-pointer"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                  {s.name} ({s.ip})
                </option>
              ))}
            </select>
          </div>

          {/* Auto Refresh Toggle */}
          <div className="flex items-center bg-slate-800/80 border border-slate-700 rounded-xl p-1 text-xs">
            <button
              onClick={() => setAutoRefreshInterval(0)}
              className={`px-2.5 py-1 rounded-lg transition font-medium ${
                autoRefreshInterval === 0 ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pause
            </button>
            <button
              onClick={() => setAutoRefreshInterval(3)}
              className={`px-2.5 py-1 rounded-lg transition font-medium ${
                autoRefreshInterval === 3 ? 'bg-cyan-500 text-black font-semibold shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              3s
            </button>
            <button
              onClick={() => setAutoRefreshInterval(5)}
              className={`px-2.5 py-1 rounded-lg transition font-medium ${
                autoRefreshInterval === 5 ? 'bg-cyan-500 text-black font-semibold shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              5s
            </button>
          </div>

          <button
            onClick={() => selectedServerId && fetchProcesses(selectedServerId)}
            disabled={loading}
            className="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition shadow-sm disabled:opacity-50"
            title="Refresh Manual"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status Message Notification */}
      {statusMessage && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-sm animate-in fade-in duration-200 ${
          statusMessage.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          <div className="flex items-center gap-2.5">
            {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-rose-400" />}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Metric Highlights Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-750 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Total Proses Aktif</p>
            <h3 className="text-2xl font-bold text-white mt-1">{processes.length}</h3>
          </div>
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-750 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Top CPU Consumer</p>
            <h3 className="text-lg font-bold text-amber-400 mt-1 truncate max-w-[180px]">
              {processes[0] ? `${processes[0].cpuPercent}% (PID ${processes[0].pid})` : '0%'}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Cpu className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-750 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Target Node Node</p>
            <h3 className="text-lg font-bold text-white mt-1 truncate max-w-[180px]">
              {selectedServer?.name || 'Local'}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <ServerIcon className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Process Table Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        
        {/* Table Control Bar */}
        <div className="p-4 border-b border-slate-800 bg-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari PID, perintah (command), atau user..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
            />
          </div>

          {/* Sort Buttons */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Urutkan:
            </span>
            <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs">
              <button
                onClick={() => setSortBy('cpu')}
                className={`px-2.5 py-1 rounded-lg transition font-medium ${
                  sortBy === 'cpu' ? 'bg-cyan-500 text-black font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                % CPU
              </button>
              <button
                onClick={() => setSortBy('mem')}
                className={`px-2.5 py-1 rounded-lg transition font-medium ${
                  sortBy === 'mem' ? 'bg-cyan-500 text-black font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                % RAM
              </button>
              <button
                onClick={() => setSortBy('pid')}
                className={`px-2.5 py-1 rounded-lg transition font-medium ${
                  sortBy === 'pid' ? 'bg-cyan-500 text-black font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                PID
              </button>
            </div>
          </div>
        </div>

        {/* Process Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-850/80 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">PID</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">% CPU</th>
                <th className="py-3 px-4">% MEM</th>
                <th className="py-3 px-4 hidden md:table-cell">VSZ / RSS</th>
                <th className="py-3 px-4 hidden lg:table-cell">Stat</th>
                <th className="py-3 px-4 hidden sm:table-cell">Start</th>
                <th className="py-3 px-4">Command</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono">
              {filteredProcesses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 font-sans">
                    {loading ? 'Mengambil proses dari node server...' : 'Tidak ada proses yang sesuai dengan filter pencarian.'}
                  </td>
                </tr>
              ) : (
                filteredProcesses.map(p => (
                  <tr key={p.pid} className="hover:bg-slate-800/50 transition-colors group">
                    <td className="py-3 px-4 font-bold text-white">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-cyan-300">
                        {p.pid}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-sans font-medium">
                      {p.user}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${
                          p.cpuPercent > 50 ? 'text-rose-400' : p.cpuPercent > 15 ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {p.cpuPercent.toFixed(1)}%
                        </span>
                        <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className={`h-full ${
                              p.cpuPercent > 50 ? 'bg-rose-500' : p.cpuPercent > 15 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(p.cpuPercent, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-200">{p.memPercent.toFixed(1)}%</span>
                        <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-indigo-500"
                            style={{ width: `${Math.min(p.memPercent, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-400 hidden md:table-cell text-[11px]">
                      {p.vsz} / {p.rss}
                    </td>
                    <td className="py-3 px-4 text-slate-400 hidden lg:table-cell text-[11px]">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">
                        {p.stat}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 hidden sm:table-cell font-sans text-xs">
                      {p.start}
                    </td>
                    <td className="py-3 px-4 font-sans text-xs text-slate-200 max-w-xs truncate" title={p.command}>
                      {p.command}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setTargetKillProcess(p)}
                        disabled={p.pid === 1}
                        className="px-2.5 py-1 rounded-lg text-xs font-sans font-medium text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/20 transition flex items-center gap-1 ml-auto disabled:opacity-30 disabled:cursor-not-allowed"
                        title={p.pid === 1 ? 'PID 1 dilarang dihentikan' : `Hentikan proses PID ${p.pid}`}
                      >
                        <Skull className="w-3.5 h-3.5" />
                        <span>Kill</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Kill Process Confirmation Modal */}
      {targetKillProcess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-slate-900 border border-rose-500/30 rounded-2xl shadow-2xl p-6 space-y-4">
            
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
                <Skull className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Hentikan Proses (Kill Process)</h3>
                <p className="text-xs text-slate-400">Target PID: {targetKillProcess.pid} ({targetKillProcess.user})</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700 font-mono text-xs text-slate-300 break-all">
              {targetKillProcess.command}
            </div>

            {/* Signal Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Pilih Sinyal Terminasi:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setKillSignal('15')}
                  className={`p-2.5 rounded-xl border text-left text-xs transition ${
                    killSignal === '15'
                      ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-semibold'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <p className="font-bold">SIGTERM (15)</p>
                  <p className="text-[10px] opacity-80 mt-0.5">Graceful shutdown</p>
                </button>

                <button
                  type="button"
                  onClick={() => setKillSignal('9')}
                  className={`p-2.5 rounded-xl border text-left text-xs transition ${
                    killSignal === '9'
                      ? 'bg-rose-500/10 border-rose-500 text-rose-300 font-semibold'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <p className="font-bold">SIGKILL (9)</p>
                  <p className="text-[10px] opacity-80 mt-0.5">Force kill instant</p>
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setTargetKillProcess(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleKillProcess}
                disabled={killLoading}
                className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 transition shadow-lg shadow-rose-950/50 flex items-center gap-1.5 disabled:opacity-50"
              >
                {killLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Skull className="w-3.5 h-3.5" />}
                <span>Kirim Sinyal</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
