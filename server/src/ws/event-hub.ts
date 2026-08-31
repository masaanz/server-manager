import { WebSocket } from 'ws';

export interface HubEvent {
  channel: string; // e.g. 'metrics:srv_01', 'deploy:proj_01', 'broadcast'
  event: string;
  data: any;
  timestamp: string;
}

class EventHub {
  private subscribers: Map<string, Set<WebSocket>> = new Map();
  private socketSubscriptions: Map<WebSocket, Set<string>> = new Map();

  /**
   * Subscribe a WebSocket client to a specific topic/channel
   */
  public subscribe(ws: WebSocket, channel: string) {
    if (!this.subscribers.has(channel)) {
      this.subscribers.set(channel, new Set());
    }
    this.subscribers.get(channel)!.add(ws);

    if (!this.socketSubscriptions.has(ws)) {
      this.socketSubscriptions.set(ws, new Set());
    }
    this.socketSubscriptions.get(ws)!.add(channel);
  }

  /**
   * Unsubscribe a WebSocket client from a channel
   */
  public unsubscribe(ws: WebSocket, channel: string) {
    const channelSubs = this.subscribers.get(channel);
    if (channelSubs) {
      channelSubs.delete(ws);
      if (channelSubs.size === 0) {
        this.subscribers.delete(channel);
      }
    }

    const clientSubs = this.socketSubscriptions.get(ws);
    if (clientSubs) {
      clientSubs.delete(channel);
    }
  }

  /**
   * Clean up all subscriptions when a client disconnects
   */
  public removeClient(ws: WebSocket) {
    const channels = this.socketSubscriptions.get(ws);
    if (channels) {
      for (const ch of channels) {
        const set = this.subscribers.get(ch);
        if (set) {
          set.delete(ws);
          if (set.size === 0) this.subscribers.delete(ch);
        }
      }
      this.socketSubscriptions.delete(ws);
    }
  }

  /**
   * Broadcast an event to all subscribers of a channel
   */
  public publish(channel: string, event: string, data: any) {
    const subs = this.subscribers.get(channel);
    if (!subs || subs.size === 0) return;

    const payload: HubEvent = {
      channel,
      event,
      data,
      timestamp: new Date().toISOString()
    };

    const message = JSON.stringify(payload);

    for (const ws of subs) {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(message);
        } catch {
          this.removeClient(ws);
        }
      }
    }
  }

  /**
   * Broadcast globally across all connected subscribers
   */
  public broadcastAll(event: string, data: any) {
    const payload: HubEvent = {
      channel: 'global',
      event,
      data,
      timestamp: new Date().toISOString()
    };
    const message = JSON.stringify(payload);

    for (const ws of this.socketSubscriptions.keys()) {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(message);
        } catch {}
      }
    }
  }

  /**
   * Get active subscriber count
   */
  public getStats() {
    return {
      activeChannels: this.subscribers.size,
      connectedClients: this.socketSubscriptions.size
    };
  }
}

export const eventHub = new EventHub();
