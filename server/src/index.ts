import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { WebSocketServer, WebSocket } from 'ws';
import { config } from './config/index.js';
import apiRouter from './routes/api.js';
import { handleTerminalConnection } from './ws/terminal.ws.js';
import { eventHub } from './ws/event-hub.js';
import { startBackgroundScheduler } from './lib/scheduler.js';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());

// API Routes
app.use('/api', apiRouter);

// HTTP Server
const server = http.createServer(app);

// WebSocket Server
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws: WebSocket, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const serverId = url.searchParams.get('serverId') || 'srv_01';
  const type = url.searchParams.get('type') || 'terminal';
  const channel = url.searchParams.get('channel');

  if (type === 'terminal') {
    handleTerminalConnection(ws, serverId);
  } else if (type === 'events' || channel) {
    const targetChannel = channel || `server:${serverId}`;
    eventHub.subscribe(ws, targetChannel);

    ws.on('message', (data: string | Buffer) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.action === 'subscribe' && msg.channel) {
          eventHub.subscribe(ws, msg.channel);
        } else if (msg.action === 'unsubscribe' && msg.channel) {
          eventHub.unsubscribe(ws, msg.channel);
        }
      } catch {}
    });

    ws.on('close', () => {
      eventHub.removeClient(ws);
    });

    // Send connection acknowledgement
    ws.send(JSON.stringify({
      channel: targetChannel,
      event: 'connected',
      data: { status: 'subscribed', serverId },
      timestamp: new Date().toISOString()
    }));
  }
});

server.listen(config.port, config.host, () => {
  console.log(`=================================================`);
  console.log(`🚀 VortexOps Backend Daemon is running!`);
  console.log(`📡 REST API:   http://${config.host}:${config.port}/api`);
  console.log(`⚡ WebSocket:  ws://${config.host}:${config.port}/ws`);
  console.log(`🔐 Webhook:    http://${config.host}:${config.port}/api/webhooks/deploy/:token`);
  console.log(`=================================================`);

  startBackgroundScheduler();
});
