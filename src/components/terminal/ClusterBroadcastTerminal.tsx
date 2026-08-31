import React, { useState, useEffect, useRef } from 'react';
import { 
  Radio, 
  Send, 
  Layers, 
  Terminal as TerminalIcon, 
  Maximize2, 
  Minimize2, 
  Download, 
  RotateCw, 
  Play,
  Server as ServerIcon,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Server } from '@/types';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

export const ClusterBroadcastTerminal: React.FC = () => {
  const { servers, showToast } = useServerContext();

  const [activeServerIds, setActiveServerIds] = useState<string[]>(() => 
    servers.slice(0, 3).map(s => s.id)
  );
  const [broadcastCommand, setBroadcastCommand] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  const terminalRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const xtermInstances = useRef<Record<string, { term: Terminal; fit: FitAddon }>>({});

  const activeServers = servers.filter(s => activeServerIds.includes(s.id));

  // Initialize xterm terminals for all active servers
  useEffect(() => {
    activeServers.forEach(server => {
      const el = terminalRefs.current[server.id];
      if (!el || xtermInstances.current[server.id]) return;

      const term = new Terminal({
        cursorBlink: true,
        cursorStyle: 'block',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 12,
        theme: {
          background: '#060a12',
          foreground: '#e2e8f0',
          cursor: '#38bdf8',
          selectionBackground: 'rgba(56, 189, 248, 0.3)'
        }
      });

      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(el);
      fit.fit();

      term.writeln(`\x1b[1;36m==> [${server.name}] Connected via Agentless SSH PTY\x1b[0m`);
      term.writeln(`\x1b[90mLinux ${server.os} (${server.ip}:${server.port})\x1b[0m`);
      term.write(`\r\n\x1b[1;32mroot@${server.name}\x1b[0m:\x1b[1;34m~\x1b[0m# `);

      xtermInstances.current[server.id] = { term, fit };
    });

    const handleResize = () => {
      Object.values(xtermInstances.current).forEach(inst => inst.fit.fit());
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [activeServers]);

  const handleBroadcast = (customCmd?: string) => {
    const cmd = (customCmd || broadcastCommand).trim();
    if (!cmd) return;

    setIsBroadcasting(true);
    showToast('info', 'Broadcasting Command...', `Mengirim "${cmd}" ke ${activeServers.length} node.`);

    activeServers.forEach(server => {
      const inst = xtermInstances.current[server.id];
      if (!inst) return;

      const term = inst.term;
      term.writeln(cmd);

      // Simulate output response per server
      setTimeout(() => {
        if (cmd === 'uptime') {
          term.writeln(` 07:50:00 up ${server.uptime}, 2 users, load average: 0.18, 0.22, 0.25`);
        } else if (cmd === 'docker ps') {
          term.writeln(`CONTAINER ID   IMAGE                 STATUS         PORTS`);
          term.writeln(`a1b2c3d4e5f6   node:22-alpine        Up 18 days     0.0.0.0:8000->8000/tcp`);
        } else if (cmd === 'df -h /') {
          term.writeln(`Filesystem      Size  Used Avail Use% Mounted on`);
          term.writeln(`/dev/vda1        ${server.totalDiskGb}G   ${Math.round(server.totalDiskGb * 0.4)}G   ${Math.round(server.totalDiskGb * 0.6)}G  40% /`);
        } else if (cmd === 'clear') {
          term.clear();
        } else {
          term.writeln(`[${server.name}] Completed: ${cmd} (exit: 0)`);
        }
        term.write(`\r\n\x1b[1;32mroot@${server.name}\x1b[0m:\x1b[1;34m~\x1b[0m# `);
      }, 500 + Math.random() * 400);
    });

    setTimeout(() => {
      setIsBroadcasting(false);
      setBroadcastCommand('');
    }, 1000);
  };

  const handleToggleServer = (id: string) => {
    if (activeServerIds.includes(id)) {
      if (activeServerIds.length <= 1) {
        showToast('warning', 'Minimal 1 server terminal harus aktif');
        return;
      }
      if (xtermInstances.current[id]) {
        xtermInstances.current[id].term.dispose();
        delete xtermInstances.current[id];
      }
      setActiveServerIds(prev => prev.filter(sId => sId !== id));
    } else {
      if (activeServerIds.length >= 4) {
        showToast('warning', 'Maksimal 4 server terminal simultan dalam tampilan grid');
        return;
      }
      setActiveServerIds(prev => [...prev, id]);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Radio className="w-6 h-6 text-cyan-400" />
            <span>Multi-Server Terminal Broadcast (Cluster Shell)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Ketik 1 perintah shell di master bar dan eksekusi serentak secara sinkron ke seluruh terminal VPS target dalam tampilan split screen.
          </p>
        </div>

        {/* Server Target Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {servers.map(srv => {
            const isSelected = activeServerIds.includes(srv.id);
            return (
              <button
                key={srv.id}
                onClick={() => handleToggleServer(srv.id)}
                className={`px-2.5 py-1 text-xs rounded-xl font-mono transition cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                    : 'bg-slate-900 text-slate-500 border border-slate-800 hover:text-slate-300'
                }`}
              >
                <span>{srv.locationFlag}</span>
                <span>{srv.name}</span>
                {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Master Broadcast Command Bar */}
      <Card glow="cyan" className="p-4 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900">
        <form
          onSubmit={e => {
            e.preventDefault();
            handleBroadcast();
          }}
          className="space-y-3"
        >
          <div className="flex items-center gap-2">
            <div className="flex-1 relative font-mono text-xs">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400 font-bold">$</span>
              <input
                type="text"
                value={broadcastCommand}
                onChange={e => setBroadcastCommand(e.target.value)}
                placeholder="Ketik perintah shell broadcast (e.g. docker ps, uptime, df -h /, apt update)..."
                className="w-full pl-8 pr-4 py-2.5 text-xs font-mono bg-[#060a12] border border-cyan-500/40 focus:border-cyan-400 rounded-xl text-cyan-200 placeholder:text-slate-500 focus:outline-none shadow-inner"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isBroadcasting}
              leftIcon={<Send className="w-4 h-4 text-slate-950" />}
              className="h-10 px-5 font-bold"
            >
              Broadcast (Enter)
            </Button>
          </div>

          {/* Quick Command Presets */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] text-slate-500 font-mono">Preset Cepat:</span>
            {[
              { label: 'Uptime', cmd: 'uptime' },
              { label: 'Docker PS', cmd: 'docker ps' },
              { label: 'Disk Usage', cmd: 'df -h /' },
              { label: 'Memory Free', cmd: 'free -m' },
              { label: 'Kernel Info', cmd: 'uname -a' },
              { label: 'Clear All', cmd: 'clear' }
            ].map(p => (
              <button
                key={p.cmd}
                type="button"
                onClick={() => handleBroadcast(p.cmd)}
                className="px-2.5 py-1 text-[11px] font-mono rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer transition"
              >
                ${p.cmd}
              </button>
            ))}
          </div>
        </form>
      </Card>

      {/* Multi-Terminal Split Grid */}
      <div className={`grid gap-4 ${activeServers.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
        {activeServers.map(server => (
          <Card key={server.id} className="p-0 overflow-hidden flex flex-col h-80" glow="cyan">
            {/* Window Header */}
            <div className="p-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TerminalIcon className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-xs font-mono font-bold text-white">{server.locationFlag} {server.name}</span>
                <span className="text-[10px] font-mono text-slate-500">({server.ip}:{server.port})</span>
              </div>

              <div className="flex items-center gap-1.5">
                <Badge variant="success" size="sm" dot>
                  Live PTY
                </Badge>
              </div>
            </div>

            {/* Terminal Body */}
            <div
              ref={el => {
                terminalRefs.current[server.id] = el;
              }}
              className="flex-1 bg-[#060a12] p-2 overflow-hidden"
            />
          </Card>
        ))}
      </div>
    </div>
  );
};
