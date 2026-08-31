import React, { useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, X, Boxes, Sparkles, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { DockerContainer } from '@/types';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

interface ContainerExecModalProps {
  container: DockerContainer | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ContainerExecModal: React.FC<ContainerExecModalProps> = ({
  container,
  isOpen,
  onClose
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermInstance = useRef<Terminal | null>(null);
  const currentLine = useRef<string>('');

  useEffect(() => {
    if (!isOpen || !container || !terminalRef.current) return;

    if (xtermInstance.current) {
      xtermInstance.current.dispose();
      xtermInstance.current = null;
    }

    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      fontSize: 13,
      lineHeight: 1.25,
      theme: {
        background: '#060a12',
        foreground: '#e2e8f0',
        cursor: '#38bdf8',
        selectionBackground: 'rgba(56, 189, 248, 0.3)'
      }
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();

    xtermInstance.current = term;

    term.writeln(`\x1b[1;35m==> Executing: docker exec -it ${container.name} /bin/sh\x1b[0m`);
    term.writeln(`\x1b[90mConnected to container ID: ${container.id} (Host: ${container.serverName})\x1b[0m`);
    term.writeln(`\x1b[90mLinux 6.8.0-alpine #1 SMP / Alpine Linux 3.20\x1b[0m`);
    term.write(`\r\n\x1b[1;36m/app\x1b[0m # `);

    currentLine.current = '';

    term.onData((data: string) => {
      const code = data.charCodeAt(0);
      if (code === 13) {
        term.write('\r\n');
        const cmd = currentLine.current.trim();
        handleContainerCommand(cmd, term, container);
        currentLine.current = '';
        term.write(`\x1b[1;36m/app\x1b[0m # `);
      } else if (code === 127 || code === 8) {
        if (currentLine.current.length > 0) {
          currentLine.current = currentLine.current.slice(0, -1);
          term.write('\b \b');
        }
      } else if (code >= 32) {
        currentLine.current += data;
        term.write(data);
      }
    });

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
    };
  }, [isOpen, container]);

  const handleContainerCommand = (cmd: string, term: Terminal, cnt: DockerContainer) => {
    if (!cmd) return;
    if (cmd === 'clear') {
      term.clear();
      return;
    }

    if (cmd === 'env') {
      term.writeln(`HOSTNAME=${cnt.id.slice(0, 12)}`);
      term.writeln(`NODE_ENV=production`);
      term.writeln(`PORT=8000`);
      term.writeln(`HOME=/root`);
      term.writeln(`PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`);
    } else if (cmd === 'ps' || cmd === 'ps aux') {
      term.writeln(`PID   USER     TIME  COMMAND`);
      term.writeln(`    1 root      0:15 ${cnt.command}`);
      term.writeln(`   42 root      0:01 /bin/sh`);
      term.writeln(`   58 root      0:00 ps aux`);
    } else if (cmd === 'ls' || cmd === 'ls -la') {
      term.writeln(`total 64`);
      term.writeln(`drwxr-xr-x    1 root     root          4096 Aug 30 20:12 .`);
      term.writeln(`drwxr-xr-x    1 root     root          4096 Aug 10 10:00 ..`);
      term.writeln(`drwxr-xr-x    2 root     root          4096 Aug 30 20:12 dist`);
      term.writeln(`drwxr-xr-x 1240 root     root         36864 Aug 30 20:12 node_modules`);
      term.writeln(`-rw-r--r--    1 root     root           890 Aug 30 20:12 package.json`);
    } else if (cmd === 'pwd') {
      term.writeln(`/app`);
    } else {
      term.writeln(`sh: executed: ${cmd}`);
    }
  };

  if (!isOpen || !container) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">Docker Container Interactive Exec Shell</h2>
              <Badge variant="success" size="sm" dot>
                {container.name}
              </Badge>
            </div>
            <p className="text-xs font-mono text-slate-400">
              Host: {container.serverName} • Image: {container.image} • Target: /bin/sh
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-[11px] font-mono text-slate-400">TTY Session Active (exit untuk menutup)</span>
          <Button variant="primary" size="sm" onClick={onClose}>
            Tutup Sesi
          </Button>
        </div>
      }
    >
      <div
        ref={terminalRef}
        className="w-full h-80 rounded-xl bg-[#060a12] p-3 overflow-hidden border border-slate-800"
      />
    </Modal>
  );
};
