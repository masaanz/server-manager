import React, { useState } from 'react';
import { 
  Zap, 
  Play, 
  RotateCw, 
  Server as ServerIcon, 
  HardDrive, 
  Activity, 
  Cpu, 
  Wifi, 
  Trophy, 
  CheckCircle2, 
  Clock, 
  BarChart3,
  TrendingUp,
  FileText
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { BenchmarkResult } from '@/types';

export const VpsBenchmarkRunner: React.FC = () => {
  const { servers, benchmarkResults, runServerBenchmark, showToast } = useServerContext();

  const [selectedServerId, setSelectedServerId] = useState<string>(servers[0]?.id || '');
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [activeLogModalResult, setActiveLogModalResult] = useState<BenchmarkResult | null>(null);

  const handleStartBenchmark = async () => {
    if (!selectedServerId) return;
    setIsRunning(true);
    setCurrentStep('Menginisiasi pengujian benchmark...');

    try {
      await runServerBenchmark(selectedServerId, (step) => {
        setCurrentStep(step);
      });
    } catch (err: any) {
      showToast('error', 'Benchmark gagal', err.message);
    } finally {
      setIsRunning(false);
      setCurrentStep('');
    }
  };

  const topBenchmark = benchmarkResults[0];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-amber-400" />
            <span>VPS Benchmark & Performance Stress Test</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Uji performa komputasi CPU (Sysbench), kecepatan Disk I/O (FIO 4K IOPS), dan Throughput Jaringan antar armada VPS.
          </p>
        </div>

        <Badge variant="warning" size="md" pulse>
          Live Benchmarking Suite
        </Badge>
      </div>

      {/* Benchmark Action Control Card */}
      <Card glow="cyan" className="p-5 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Play className="w-4 h-4 text-cyan-400" /> Jalankan Stress Test Performa Baru
            </h3>
            <p className="text-xs text-slate-400">
              Pilih target node VPS dan mulai pengujian otomatis selama ~5 detik.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedServerId}
              onChange={e => setSelectedServerId(e.target.value)}
              disabled={isRunning}
              className="px-3 py-2 text-xs font-mono rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-bold focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>{s.locationFlag} {s.name} ({s.provider})</option>
              ))}
            </select>

            <Button
              variant="primary"
              size="sm"
              isLoading={isRunning}
              onClick={handleStartBenchmark}
              leftIcon={<Zap className="w-4 h-4 text-slate-950" />}
              className="h-10 px-5 font-bold whitespace-nowrap"
            >
              {isRunning ? 'Benchmarking...' : 'Run Benchmark Now'}
            </Button>
          </div>
        </div>

        {/* Live Step Progress Banner */}
        {isRunning && (
          <div className="mt-4 p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs font-mono text-cyan-300 animate-pulse flex items-center gap-2">
            <RotateCw className="w-4 h-4 animate-spin text-cyan-400" />
            <span>{currentStep}</span>
          </div>
        )}
      </Card>

      {/* Top Performer Showcase Cards */}
      {topBenchmark && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-cyan-400" /> CPU Single-Core</span>
              <Badge variant="cyan" size="sm">Sysbench</Badge>
            </div>
            <p className="text-2xl font-black font-mono text-white tracking-tight">
              {topBenchmark.cpuSingleScore.toLocaleString()} <span className="text-xs font-normal text-slate-400">pts</span>
            </p>
            <p className="text-[11px] text-slate-500 font-mono">Multi: {topBenchmark.cpuMultiScore.toLocaleString()} pts</p>
          </Card>

          <Card className="p-4 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="flex items-center gap-1.5"><HardDrive className="w-3.5 h-3.5 text-emerald-400" /> Disk Sequential</span>
              <Badge variant="success" size="sm">FIO NVMe</Badge>
            </div>
            <p className="text-2xl font-black font-mono text-white tracking-tight">
              {topBenchmark.diskReadMb} <span className="text-xs font-normal text-slate-400">MB/s Read</span>
            </p>
            <p className="text-[11px] text-slate-500 font-mono">Write: {topBenchmark.diskWriteMb} MB/s ({topBenchmark.diskIops.toLocaleString()} IOPS)</p>
          </Card>

          <Card className="p-4 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="flex items-center gap-1.5"><Wifi className="w-3.5 h-3.5 text-purple-400" /> Net Bandwidth</span>
              <Badge variant="purple" size="sm">Global</Badge>
            </div>
            <p className="text-2xl font-black font-mono text-white tracking-tight">
              {topBenchmark.netDownloadMbps} <span className="text-xs font-normal text-slate-400">Mbps Down</span>
            </p>
            <p className="text-[11px] text-slate-500 font-mono">Upload: {topBenchmark.netUploadMbps} Mbps ({topBenchmark.netLatencyMs}ms ping)</p>
          </Card>

          <Card className="p-4 space-y-2" glow="cyan">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="flex items-center gap-1.5"><Trophy className="w-3.5 h-3.5 text-amber-400" /> VortexScore</span>
              <Badge variant="warning" size="sm">Elite Tier</Badge>
            </div>
            <p className="text-2xl font-black font-mono text-amber-300 tracking-tight">
              {topBenchmark.overallScore} <span className="text-xs font-normal text-slate-400">/ 100</span>
            </p>
            <p className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Top Node: {topBenchmark.serverName}
            </p>
          </Card>
        </div>
      )}

      {/* Benchmark History & Leaderboard Table */}
      <Card className="p-0 overflow-hidden" glow="indigo">
        <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              VPS Fleet Performance Leaderboard
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">{benchmarkResults.length} Pengujian Tercatat</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Rank</th>
                <th className="p-3.5">Server Node</th>
                <th className="p-3.5">Provider</th>
                <th className="p-3.5">CPU Score (S/M)</th>
                <th className="p-3.5">Disk Speed (R/W)</th>
                <th className="p-3.5">Network Speed</th>
                <th className="p-3.5">VortexScore</th>
                <th className="p-3.5 text-right">Logs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {benchmarkResults.map((bmk, idx) => (
                <tr key={bmk.id} className="hover:bg-slate-800/30 transition">
                  <td className="p-3.5 font-bold text-slate-400">
                    #{idx + 1}
                  </td>
                  <td className="p-3.5 font-bold text-white">
                    {bmk.serverName}
                    <div className="text-[10px] text-slate-500 font-normal">{bmk.date}</div>
                  </td>
                  <td className="p-3.5">
                    <Badge variant="outline" size="sm">
                      {bmk.provider}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-cyan-300">
                    {bmk.cpuSingleScore} / <span className="text-slate-300">{bmk.cpuMultiScore}</span>
                  </td>
                  <td className="p-3.5 text-emerald-400">
                    {bmk.diskReadMb} / {bmk.diskWriteMb} MB/s
                    <div className="text-[10px] text-slate-500">{bmk.diskIops.toLocaleString()} IOPS</div>
                  </td>
                  <td className="p-3.5 text-purple-300">
                    ↓{bmk.netDownloadMbps} ↑{bmk.netUploadMbps} Mbps
                  </td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                      {bmk.overallScore} / 100
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveLogModalResult(bmk)}
                      leftIcon={<FileText className="w-3.5 h-3.5 text-cyan-400" />}
                      className="text-xs font-mono"
                    >
                      View Logs
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Benchmark Log Modal */}
      {activeLogModalResult && (
        <Modal
          isOpen={!!activeLogModalResult}
          onClose={() => setActiveLogModalResult(null)}
          size="lg"
          title={`Benchmark Output Logs — ${activeLogModalResult.serverName}`}
          footer={
            <Button variant="outline" size="sm" onClick={() => setActiveLogModalResult(null)}>
              Tutup
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#060a12] border border-slate-800 font-mono text-xs text-cyan-300 space-y-1.5 max-h-96 overflow-y-auto custom-scrollbar">
              {activeLogModalResult.logs.map((log, i) => (
                <div key={i} className="leading-relaxed">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
