import { WebSocket } from 'ws';
import { Client } from 'ssh2';
import { prisma } from '../lib/prisma.js';
import { buildSshConfig } from '../lib/ssh.js';

export function handleTerminalConnection(ws: WebSocket, serverId: string) {
  let conn: Client | null = null;
  let stream: any = null;

  const initSsh = async () => {
    try {
      const server = await prisma.server.findUnique({ where: { id: serverId } });
      if (!server) {
        ws.send('\r\n\x1b[1;31m[VortexOps Error] Server node not found in inventory.\x1b[0m\r\n');
        ws.close();
        return;
      }

      ws.send(`\r\n\x1b[1;36m[VortexOps SSH Agentless Bridge]\x1b[0m Connecting to \x1b[1;33m${server.username}@${server.ip}:${server.port}\x1b[0m...\r\n`);

      conn = new Client();

      conn
        .on('ready', () => {
          ws.send(`\x1b[1;32m✓ SSH Authentication Succeeded. Spawning interactive PTY session...\x1b[0m\r\n\r\n`);
          
          conn!.shell({ term: 'xterm-256color', rows: 24, cols: 80 }, (err, s) => {
            if (err) {
              ws.send(`\r\n\x1b[1;31m[Error opening PTY shell]: ${err.message}\x1b[0m\r\n`);
              ws.close();
              return;
            }

            stream = s;

            stream.on('data', (data: Buffer) => {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(data.toString());
              }
            });

            stream.on('close', () => {
              ws.send('\r\n\x1b[90m[VortexOps] Session closed by remote host.\x1b[0m\r\n');
              ws.close();
            });

            stream.stderr.on('data', (data: Buffer) => {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(data.toString());
              }
            });
          });
        })
        .on('error', (err) => {
          ws.send(`\r\n\x1b[1;31m[SSH Connection Failed]\x1b[0m\r\n`);
          ws.send(`\x1b[90mTarget: ${server.username}@${server.ip}:${server.port}\x1b[0m\r\n`);
          ws.send(`\x1b[31mError Details: ${err.message}\x1b[0m\r\n`);
          ws.send(`\r\n\x1b[90mPastikan port SSH ${server.port} terbuka dan kunci/password di Server Fleet sudah benar.\x1b[0m\r\n`);
        })
        .connect(buildSshConfig(server as any));
    } catch (err: any) {
      ws.send(`\r\n\x1b[1;31m[Internal Error]: ${err.message}\x1b[0m\r\n`);
      ws.close();
    }
  };

  initSsh();

  ws.on('message', (message: Buffer | string) => {
    try {
      const msgStr = message.toString();
      if (msgStr.startsWith('{') && msgStr.includes('"type":"resize"')) {
        const parsed = JSON.parse(msgStr);
        if (stream && typeof stream.setWindow === 'function') {
          stream.setWindow(parsed.rows || 24, parsed.cols || 80);
        }
        return;
      }
    } catch {}

    if (stream && stream.writable) {
      stream.write(message);
    }
  });

  ws.on('close', () => {
    if (stream) stream.end();
    if (conn) conn.end();
  });
}
