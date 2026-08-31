import { Client, ConnectConfig } from 'ssh2';
import { SshServerConfig, buildSshConfig } from './ssh.js';

interface PooledConnection {
  key: string;
  client: Client;
  config: ConnectConfig;
  activeExecutions: number;
  lastUsedAt: number;
  isReady: boolean;
  destroyed: boolean;
}

interface QueuedTask<T> {
  id: string;
  priority: number; // Higher number = higher priority
  execute: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: any) => void;
  enqueuedAt: number;
  timeoutMs: number;
}

class SshPoolManager {
  private pool: Map<string, PooledConnection> = new Map();
  private maxIdleTimeMs: number = 60000; // 60 seconds idle timeout
  private maxChannelsPerConnection: number = 10; // SSH session multiplexing channel limit
  private maxGlobalConcurrency: number = 40; // Max simultaneous active SSH commands
  private activeGlobalCommands: number = 0;
  private queue: QueuedTask<any>[] = [];
  private reapInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startReaper();
  }

  private getKey(server: SshServerConfig): string {
    return `${server.username}@${server.ip}:${server.port || 22}`;
  }

  private startReaper() {
    this.reapInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, item] of this.pool.entries()) {
        if (item.activeExecutions === 0 && now - item.lastUsedAt > this.maxIdleTimeMs) {
          this.closeConnection(key, 'Idle timeout exceeded');
        }
      }
    }, 15000);
    if (this.reapInterval.unref) this.reapInterval.unref();
  }

  private closeConnection(key: string, reason: string) {
    const item = this.pool.get(key);
    if (!item) return;
    item.destroyed = true;
    try {
      item.client.end();
    } catch {}
    this.pool.delete(key);
  }

  /**
   * Acquire or establish a persistent multiplexed SSH client
   */
  public async acquireConnection(server: SshServerConfig): Promise<PooledConnection> {
    const key = this.getKey(server);
    const existing = this.pool.get(key);

    if (existing && existing.isReady && !existing.destroyed && existing.activeExecutions < this.maxChannelsPerConnection) {
      existing.lastUsedAt = Date.now();
      return existing;
    }

    if (existing && existing.destroyed) {
      this.pool.delete(key);
    }

    // Connect new client
    const config = buildSshConfig(server);
    const client = new Client();

    return new Promise((resolve, reject) => {
      let isSettled = false;

      const pooledItem: PooledConnection = {
        key,
        client,
        config,
        activeExecutions: 0,
        lastUsedAt: Date.now(),
        isReady: false,
        destroyed: false
      };

      client
        .on('ready', () => {
          pooledItem.isReady = true;
          this.pool.set(key, pooledItem);
          if (!isSettled) {
            isSettled = true;
            resolve(pooledItem);
          }
        })
        .on('error', (err) => {
          this.closeConnection(key, `SSH Error: ${err.message}`);
          if (!isSettled) {
            isSettled = true;
            reject(new Error(`SSH Connection failed to ${key}: ${err.message}`));
          }
        })
        .on('close', () => {
          this.closeConnection(key, 'Connection closed by remote host');
        })
        .on('end', () => {
          this.closeConnection(key, 'Connection ended');
        })
        .connect(config);
    });
  }

  /**
   * Enqueue and execute with Concurrency Rate Limiter
   */
  public executeWithConcurrency<T>(
    fn: () => Promise<T>,
    priority: number = 1,
    timeoutMs: number = 60000
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const task: QueuedTask<T> = {
        id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        priority,
        execute: fn,
        resolve,
        reject,
        enqueuedAt: Date.now(),
        timeoutMs
      };

      this.queue.push(task);
      this.queue.sort((a, b) => b.priority - a.priority); // Higher priority first
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.activeGlobalCommands >= this.maxGlobalConcurrency || this.queue.length === 0) {
      return;
    }

    const task = this.queue.shift();
    if (!task) return;

    this.activeGlobalCommands++;

    const timeoutTimer = setTimeout(() => {
      task.reject(new Error(`SSH Execution Timeout after ${task.timeoutMs}ms in worker queue`));
    }, task.timeoutMs);

    try {
      const result = await task.execute();
      clearTimeout(timeoutTimer);
      task.resolve(result);
    } catch (err) {
      clearTimeout(timeoutTimer);
      task.reject(err);
    } finally {
      this.activeGlobalCommands--;
      // Process next task
      setImmediate(() => this.processQueue());
    }
  }

  /**
   * Get Pool statistics for monitoring dashboard
   */
  public getStats() {
    return {
      activeConnections: this.pool.size,
      activeCommands: this.activeGlobalCommands,
      queuedCommands: this.queue.length,
      maxGlobalConcurrency: this.maxGlobalConcurrency
    };
  }
}

export const sshPool = new SshPoolManager();
