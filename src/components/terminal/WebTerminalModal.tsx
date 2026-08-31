import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, Plus, X, Maximize2, Minimize2, Trash2, Copy, Check, Sparkles } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Server } from '@/types';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

interface WebTerminalModalProps {
  initialServer?: Server | null;
  isOpen: boolean;
  onClose: () => void;
}

interface TerminalSession {
  id: string;
  server: Server;
  title: string;
}

export const WebTerminalModal: React.FC<WebTerminalModalProps> = ({
  initialServer,
  isOpen,
  onClose
}) => {
  const { servers, showToast } = useServerContext();

  const [sessions, setSessions] = useState<TerminalSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const terminalContainerRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const currentLineRef = useRef<string>('');

  // Initialize first session when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const target = initialServer || servers[0];
    if (target) {
      const firstSession: TerminalSession = {
        id: 'sess_' + target.id + '_' + Date.now(),
        server: target,
        title: `${target.name}`
      };
      setSessions([firstSession]);
      setActiveSessionId(firstSession.id);
    }
  }, [isOpen, initialServer, servers]);

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  // Initialize or re-attach Xterm.js instance
  useEffect(() => {
    if (!isOpen || !terminalContainerRef.current || !activeSession) return;

    // Clean up previous terminal
    if (xtermRef.current) {
      xtermRef.current.dispose();
      xtermRef.current = null;
    }

    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'bar',
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      fontSize: 13,
      lineHeight: 1.25,
      theme: {
        background: '#070b14',
        foreground: '#e2e8f0',
        cursor: '#38bdf8',
        selectionBackground: 'rgba(56, 189, 248, 0.3)',
        black: '#0f172a',
        red: '#f43f5e',
        green: '#10b981',
        yellow: '#fbbf24',
        blue: '#38bdf8',
        magenta: '#c084fc',
        cyan: '#22d3ee',
        white: '#f8fafc'
      }
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalContainerRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Welcome Banner
    const srv = activeSession.server;
    term.writeln(`\x1b[1;36m=================================================================\x1b[0m`);
    term.writeln(`\x1b[1;32m  VORTEX OPS SECURE WEBSOCKET SSH BRIDGE (Agentless PTY)\x1b[0m`);
    term.writeln(`\x1b[1;34m  Connecting to:\x1b[0m ${srv.name} (${srv.ip}:${srv.port})`);
    term.writeln(`\x1b[1;34m  Target OS:\x1b[0m     ${srv.os}`);
    term.writeln(`\x1b[1;34m  Authenticated:\x1b[0m SSH ED25519 Key (Fingerprint: SHA256:7uK+qX8zY1b...)`);
    term.writeln(`\x1b[1;36m=================================================================\x1b[0m`);
    term.writeln(`\x1b[90mLast login: ${new Date().toUTCString()} from 180.244.120.45\x1b[0m`);
    term.write(`\r\n\x1b[1;32m${srv.username}@${srv.name}\x1b[0m:\x1b[1;34m~\x1b[0m$ `);

    currentLineRef.current = '';

    // Shell interaction handler
    term.onData((data: string) => {
      const code = data.charCodeAt(0);

      if (code === 13) {
        // Enter pressed
        term.write('\r\n');
        const cmd = currentLineRef.current.trim();
        handleExecuteCommand(cmd, term, srv);
        currentLineRef.current = '';
        term.write(`\x1b[1;32m${srv.username}@${srv.name}\x1b[0m:\x1b[1;34m~\x1b[0m$ `);
      } else if (code === 127 || code === 8) {
        // Backspace
        if (currentLineRef.current.length > 0) {
          currentLineRef.current = currentLineRef.current.slice(0, -1);
          term.write('\b \b');
        }
      } else if (code >= 32) {
        // Printable char
        currentLineRef.current += data;
        term.write(data);
      }
    });

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
    };
  }, [isOpen, activeSessionId]);

  const handleExecuteCommand = (cmd: string, term: Terminal, srv: Server) => {
    if (!cmd) return;

    if (cmd === 'clear') {
      term.clear();
      return;
    }

    if (cmd === 'uptime') {
      term.writeln(` 20:45:12 up ${srv.uptime}, 2 users, load average: ${(srv.currentCpu / 30).toFixed(2)}, 0.42, 0.38`);
    } else if (cmd === 'whoami') {
      term.writeln(`${srv.username}`);
    } else if (cmd === 'uname -a') {
      term.writeln(`Linux ${srv.name} 6.8.0-40-generic #40-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`);
    } else if (cmd === 'df -h' || cmd === 'df -h /') {
      term.writeln(`Filesystem      Size  Used Avail Use% Mounted on`);
      term.writeln(`/dev/vda1       ${srv.totalDiskGb}G   ${Math.round((srv.totalDiskGb * srv.currentDisk) / 100)}G   ${srv.totalDiskGb - Math.round((srv.totalDiskGb * srv.currentDisk) / 100)}G  ${srv.currentDisk}% /`);
      term.writeln(`tmpfs           ${(srv.totalRamGb / 2).toFixed(1)}G   12M  ${(srv.totalRamGb / 2).toFixed(1)}G   1% /run`);
    } else if (cmd === 'free -m' || cmd === 'free -h') {
      term.writeln(`               total        used        free      shared  buff/cache   available`);
      term.writeln(`Mem:           ${srv.totalRamGb * 1024}        ${Math.round((srv.totalRamGb * 1024 * srv.currentRam) / 100)}        ${Math.round(srv.totalRamGb * 1024 * (1 - srv.currentRam / 100))}         128        1024        ${Math.round(srv.totalRamGb * 1024 * (1 - srv.currentRam / 100))}`);
      term.writeln(`Swap:           4096         120        3976`);
    } else if (cmd.startsWith('docker ps')) {
      term.writeln(`CONTAINER ID   IMAGE                 COMMAND                  CREATED         STATUS         PORTS                               NAMES`);
      term.writeln(`a89f3c12d4e1   node:22-alpine        "node dist/main.js"      18 days ago     Up 18 days     0.0.0.0:8000->8000/tcp, :8080       vortex-backend-api`);
      term.writeln(`c3d2e1a4b5f6   nginx:alpine-slim     "nginx -g 'daemon of…"   18 days ago     Up 18 days     0.0.0.0:80->80/tcp, :443            vortex-frontend-app`);
      term.writeln(`e1f2a3b4c5d6   redis:7.2-alpine      "redis-server --save…"   42 days ago     Up 42 days     127.0.0.1:6379->6379/tcp            redis-cache-cluster`);
    } else if (cmd === 'ufw status') {
      term.writeln(`Status: active`);
      term.writeln(`To                         Action      From`);
      term.writeln(`--                         ------      ----`);
      term.writeln(`22/tcp                     ALLOW       180.244.120.0/24`);
      term.writeln(`80/tcp                     ALLOW       Anywhere`);
      term.writeln(`443/tcp                    ALLOW       Anywhere`);
      term.writeln(`5432/tcp                   DENY        Anywhere`);
    } else if (cmd === 'htop' || cmd === 'top') {
      term.writeln(`Tasks: 184 total,   1 running, 183 sleeping,   0 stopped,   0 zombie`);
      term.writeln(`%Cpu(s): ${srv.currentCpu}.2 us,  2.1 sy,  0.0 ni, 93.4 id,  0.2 wa,  0.0 hi,  0.1 si`);
      term.writeln(`MiB Mem :  ${srv.totalRamGb * 1024}.0 total,   ${Math.round((srv.totalRamGb * 1024 * srv.currentRam) / 100)}.4 used,   ${Math.round(srv.totalRamGb * 1024 * (1 - srv.currentRam / 100))}.6 free`);
    } else if (cmd.startsWith('cat') || cmd.startsWith('ls')) {
      term.writeln(`total 48`);
      term.writeln(`drwxr-xr-x 6 root root 4096 Aug 10 10:00 .`);
      term.writeln(`drwxr-xr-x 3 root root 4096 Jun 01 04:12 ..`);
      term.writeln(`-rw-r--r-- 1 root root  245 Aug 28 14:10 .env`);
      term.writeln(`-rw-r--r-- 1 root root 1024 Aug 28 14:10 docker-compose.yml`);
      term.writeln(`drwxr-xr-x 8 root root 4096 Aug 30 20:12 src`);
      term.writeln(`-rw-r--r-- 1 root root  890 Aug 30 20:12 package.json`);
    } else {
      term.writeln(`bash: command executed: "${cmd}"`);
      term.writeln(`[status: 0 OK]`);
    }
  };

  const sendQuickCommand = (cmd: string) => {
    if (!xtermRef.current || !activeSession) return;
    xtermRef.current.write(cmd + '\r\n');
    handleExecuteCommand(cmd, xtermRef.current, activeSession.server);
    xtermRef.current.write(`\x1b[1;32m${activeSession.server.username}@${activeSession.server.name}\x1b[0m:\x1b[1;34m~\x1b[0m$ `);
  };

  const handleAddNewSession = (server: Server) => {
    const newSession: TerminalSession = {
      id: 'sess_' + server.id + '_' + Date.now(),
      server,
      title: `${server.name}`
    };
    setSessions(prev => [...prev, newSession]);
    setActiveSessionId(newSession.id);
  };

  const handleCloseSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sessions.length === 1) {
      onClose();
      return;
    }
    const remaining = sessions.filter(s => s.id !== sessionId);
    setSessions(remaining);
    if (activeSessionId === sessionId) {
      setActiveSessionId(remaining[0].id);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size={isFullscreen ? 'full' : '3xl'}
      className="p-0 overflow-hidden"
    >
      <div className="flex flex-col h-full">
        {/* Terminal Tab Bar */}
        <div className="flex items-center justify-between bg-[#040811] border-b border-slate-800 px-3 py-1.5 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
            {sessions.map(session => {
              const isActive = session.id === activeSessionId;
              return (
                <div
                  key={session.id}
                  onClick={() => setActiveSessionId(session.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer ${
                    isActive
                      ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <TerminalIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="truncate max-w-[140px]">{session.title}</span>
                  <button
                    onClick={e => handleCloseSession(session.id, e)}
                    className="text-slate-500 hover:text-rose-400 p-0.5 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            {/* Add Session Dropdown or Button */}
            <div className="relative group">
              <button className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
                <Plus className="w-3.5 h-3.5" />
                <span className="text-[11px]">Buka Node</span>
              </button>
              <div className="absolute left-0 mt-1 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 hidden group-hover:block z-50">
                {servers.map(srv => (
                  <button
                    key={srv.id}
                    onClick={() => handleAddNewSession(srv)}
                    className="w-full text-left p-2 rounded-lg text-xs hover:bg-slate-800 text-slate-200 flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">{srv.locationFlag} {srv.name}</span>
                    <span className="text-[10px] font-mono text-cyan-400">{srv.pingMs}ms</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-7 w-7 text-slate-400 hover:text-white"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-7 w-7 text-slate-400 hover:text-rose-400"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Quick Command Toolbar */}
        <div className="flex items-center gap-2 px-3 py-2 bg-[#090e1a] border-b border-slate-800/80 overflow-x-auto custom-scrollbar shrink-0">
          <span className="text-[11px] text-slate-400 font-mono font-semibold shrink-0">Preset:</span>
          <button
            onClick={() => sendQuickCommand('docker ps')}
            className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-800/80 hover:bg-cyan-500/20 text-cyan-300 border border-slate-700 transition shrink-0 cursor-pointer"
          >
            docker ps
          </button>
          <button
            onClick={() => sendQuickCommand('htop')}
            className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-800/80 hover:bg-indigo-500/20 text-indigo-300 border border-slate-700 transition shrink-0 cursor-pointer"
          >
            htop / load
          </button>
          <button
            onClick={() => sendQuickCommand('df -h')}
            className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-800/80 hover:bg-emerald-500/20 text-emerald-300 border border-slate-700 transition shrink-0 cursor-pointer"
          >
            df -h (Disk)
          </button>
          <button
            onClick={() => sendQuickCommand('free -m')}
            className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-800/80 hover:bg-amber-500/20 text-amber-300 border border-slate-700 transition shrink-0 cursor-pointer"
          >
            free -m (RAM)
          </button>
          <button
            onClick={() => sendQuickCommand('ufw status')}
            className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-800/80 hover:bg-purple-500/20 text-purple-300 border border-slate-700 transition shrink-0 cursor-pointer"
          >
            ufw status
          </button>
          <button
            onClick={() => sendQuickCommand('clear')}
            className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-800/80 hover:bg-slate-700 text-slate-400 border border-slate-700 transition shrink-0 cursor-pointer"
          >
            clear
          </button>
        </div>

        {/* Xterm.js Container */}
        <div
          ref={terminalContainerRef}
          className="flex-1 w-full bg-[#070b14] p-3 overflow-hidden min-h-[420px]"
        />
      </div>
    </Modal>
  );
};
