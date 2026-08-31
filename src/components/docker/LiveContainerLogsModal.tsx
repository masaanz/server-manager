import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, Search, Download, Trash2, Pause, Play, Copy, Check } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { DockerContainer } from '@/types';
import { api } from '@/lib/api';

interface LiveContainerLogsModalProps {
  container: DockerContainer | null;
  isOpen: boolean;
  onClose: () => void;
}

export const LiveContainerLogsModal: React.FC<LiveContainerLogsModalProps> = ({
  container,
  isOpen,
  onClose
}) => {
  const [logs, setLogs] = useState<string[]>([]);
  const [searchFilter, setSearchFilter] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Fetch real container logs from API / SSH
  const fetchLogs = async () => {
    if (!container) return;
    try {
      const res = await api.getContainerLogs(container.id, 150);
      if (res.logs && res.logs.length > 0) {
        setLogs(res.logs);
      } else {
        setLogs([`[${new Date().toISOString()}] No logs output yet from ${container.name}`]);
      }
    } catch (err: any) {
      setLogs([`[${new Date().toISOString()}] Error reading container logs: ${err.message}`]);
    }
  };

  useEffect(() => {
    if (!container || !isOpen) return;

    setIsLoading(true);
    fetchLogs().finally(() => setIsLoading(false));

    if (isPaused) return;

    // Real poll interval for live container log stream
    const interval = setInterval(() => {
      fetchLogs();
    }, 4000);

    return () => clearInterval(interval);
  }, [container, isOpen, isPaused]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (!isPaused && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isPaused]);

  if (!container) return null;

  const filteredLogs = searchFilter
    ? logs.filter(l => l.toLowerCase().includes(searchFilter.toLowerCase()))
    : logs;

  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadLogs = () => {
    const element = document.createElement('a');
    const file = new Blob([logs.join('\n')], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${container.name}-docker-logs-${new Date().toISOString().split('T')[0]}.log`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <TerminalIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">Live Container Logs (docker logs -f)</h2>
              <Badge variant={container.status === 'running' ? 'success' : 'danger'} size="sm" dot>
                {container.name}
              </Badge>
            </div>
            <p className="text-xs font-mono text-slate-400">
              Node: {container.serverName} • Image: {container.image}
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-slate-400 font-mono">
            <span>{isLoading ? 'Memuat log...' : `Menampilkan ${filteredLogs.length} baris log`}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="glass"
              size="sm"
              onClick={handleCopyLogs}
              leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copied ? 'Tersalin!' : 'Copy'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadLogs}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <div className="flex-1 max-w-sm relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value)}
              placeholder="Cari kata kunci di log (e.g. error, http, db)..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="glass"
              size="sm"
              onClick={() => setIsPaused(!isPaused)}
              leftIcon={isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
              className="text-xs h-8"
            >
              {isPaused ? 'Resume Stream' : 'Pause'}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLogs([])}
              title="Clear Log View"
              className="h-8 w-8 text-slate-400 hover:text-rose-400 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Terminal Log Console */}
        <div className="h-96 rounded-2xl bg-[#070b14] border border-slate-800/90 p-4 font-mono text-xs overflow-y-auto custom-scrollbar select-text leading-relaxed">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500">
              Tidak ada log yang cocok dengan filter pencarian.
            </div>
          ) : (
            filteredLogs.map((line, idx) => {
              const isError = line.includes('[error]') || line.includes('500') || line.includes('failed') || line.toLowerCase().includes('error');
              const isWarn = line.includes('[warn]') || line.includes('404') || line.toLowerCase().includes('warning');
              const isSuccess = line.includes('200') || line.includes('OK') || line.includes('completed') || line.includes('success');

              return (
                <div
                  key={idx}
                  className={`py-0.5 hover:bg-slate-900/60 rounded px-1 transition ${
                    isError
                      ? 'text-rose-400 font-semibold'
                      : isWarn
                      ? 'text-amber-300'
                      : isSuccess
                      ? 'text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  {line}
                </div>
              );
            })
          )}
          <div ref={logEndRef} />
        </div>
      </div>
    </Modal>
  );
};
