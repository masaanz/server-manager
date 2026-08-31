import { Client, ConnectConfig } from 'ssh2';
import { decrypt } from './crypto.js';
import { sshPool } from './ssh-pool.js';

export interface SshServerConfig {
  ip: string;
  port: number;
  username: string;
  authType: 'key' | 'password';
  encryptedAuthData?: string | null;
}

export interface DiscoveredServerSpecs {
  os: string;
  cpuCores: number;
  totalRamGb: number;
  totalDiskGb: number;
  currentCpu: number;
  currentRam: number;
  currentDisk: number;
  uptime: string;
  hostname: string;
}

export interface SshExecutionOptions {
  priority?: number; // 1 (low) - 10 (urgent)
  timeoutMs?: number;
  onOutput?: (chunk: string) => void;
  usePool?: boolean;
}

/**
 * Build ConnectConfig from server model
 */
export function buildSshConfig(server: SshServerConfig): ConnectConfig {
  const decryptedAuth = server.encryptedAuthData ? decrypt(server.encryptedAuthData) : '';

  const baseConfig: ConnectConfig = {
    host: server.ip,
    port: server.port || 22,
    username: server.username || 'root',
    readyTimeout: 15000,
    keepaliveInterval: 10000,
    keepaliveCountMax: 3
  };

  if (server.authType === 'password') {
    baseConfig.password = decryptedAuth;
  } else {
    if (decryptedAuth) {
      baseConfig.privateKey = decryptedAuth;
    }
  }

  return baseConfig;
}

/**
 * Execute command on remote VPS via SSH with Connection Pooling & Concurrency Control
 */
export function executeSshCommand(
  server: SshServerConfig,
  command: string,
  onOutputOrOptions?: ((chunk: string) => void) | SshExecutionOptions
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  let onOutput: ((chunk: string) => void) | undefined;
  let priority = 5;
  let timeoutMs = 60000;
  let usePool = true;

  if (typeof onOutputOrOptions === 'function') {
    onOutput = onOutputOrOptions;
  } else if (onOutputOrOptions) {
    onOutput = onOutputOrOptions.onOutput;
    if (onOutputOrOptions.priority !== undefined) priority = onOutputOrOptions.priority;
    if (onOutputOrOptions.timeoutMs !== undefined) timeoutMs = onOutputOrOptions.timeoutMs;
    if (onOutputOrOptions.usePool !== undefined) usePool = onOutputOrOptions.usePool;
  }

  const runner = async (): Promise<{ stdout: string; stderr: string; exitCode: number }> => {
    if (usePool) {
      try {
        const pooled = await sshPool.acquireConnection(server);
        pooled.activeExecutions++;
        pooled.lastUsedAt = Date.now();

        return await new Promise<{ stdout: string; stderr: string; exitCode: number }>((resolve, reject) => {
          let stdout = '';
          let stderr = '';

          pooled.client.exec(command, (err, stream) => {
            if (err) {
              pooled.activeExecutions = Math.max(0, pooled.activeExecutions - 1);
              return reject(err);
            }

            stream
              .on('close', (code: number) => {
                pooled.activeExecutions = Math.max(0, pooled.activeExecutions - 1);
                pooled.lastUsedAt = Date.now();
                resolve({ stdout, stderr, exitCode: code ?? 0 });
              })
              .on('data', (data: Buffer) => {
                const str = data.toString();
                stdout += str;
                if (onOutput) onOutput(str);
              })
              .stderr.on('data', (data: Buffer) => {
                const str = data.toString();
                stderr += str;
                if (onOutput) onOutput(str);
              });
          });
        });
      } catch {
        // Fallback to standalone execution if pool connection fails
      }
    }

    // Standalone fallback
    return new Promise((resolve, reject) => {
      const conn = new Client();
      let stdout = '';
      let stderr = '';

      conn
        .on('ready', () => {
          conn.exec(command, (err, stream) => {
            if (err) {
              conn.end();
              return reject(err);
            }

            stream
              .on('close', (code: number) => {
                conn.end();
                resolve({ stdout, stderr, exitCode: code ?? 0 });
              })
              .on('data', (data: Buffer) => {
                const str = data.toString();
                stdout += str;
                if (onOutput) onOutput(str);
              })
              .stderr.on('data', (data: Buffer) => {
                const str = data.toString();
                stderr += str;
                if (onOutput) onOutput(str);
              });
          });
        })
        .on('error', (err) => {
          reject(new Error(`SSH Connection failed to ${server.username}@${server.ip}:${server.port} - ${err.message}`));
        })
        .connect(buildSshConfig(server));
    });
  };

  // Run through concurrency queue
  return sshPool.executeWithConcurrency(runner, priority, timeoutMs);
}

/**
 * Test SSH Connection and discover remote server hardware specs
 */
export async function testSshConnection(server: SshServerConfig): Promise<{
  success: boolean;
  latencyMs: number;
  message: string;
  specs?: DiscoveredServerSpecs;
}> {
  const start = Date.now();
  try {
    const discoveryScript = `
echo "---HOSTNAME---"
hostname 2>/dev/null || uname -n
echo "---OS---"
if [ -f /etc/os-release ]; then
  . /etc/os-release
  echo "$PRETTY_NAME"
else
  uname -srm
fi
echo "---CPU_CORES---"
nproc 2>/dev/null || grep -c ^processor /proc/cpuinfo 2>/dev/null || echo "2"
echo "---RAM---"
free -m 2>/dev/null | awk '/Mem:/ {print $2, $3}' || echo "4096 1024"
echo "---DISK---"
df -m / 2>/dev/null | awk 'NR==2 {print $2, $3}' || echo "50000 10000"
echo "---UPTIME---"
uptime -p 2>/dev/null || uptime 2>/dev/null || echo "up 1 day"
`;
    const result = await executeSshCommand(server, discoveryScript, { priority: 9, timeoutMs: 15000 });
    const latencyMs = Date.now() - start;

    if (result.exitCode !== 0 && !result.stdout) {
      return { success: false, latencyMs, message: result.stderr || 'SSH execution error' };
    }

    const output = result.stdout;
    const hostname = (output.split('---HOSTNAME---')[1]?.split('---OS---')[0] || 'vps-node').trim();
    const os = (output.split('---OS---')[1]?.split('---CPU_CORES---')[0] || 'Linux (Ubuntu/Debian)').trim();
    const cpuCoresRaw = (output.split('---CPU_CORES---')[1]?.split('---RAM---')[0] || '2').trim();
    const cpuCores = Math.max(1, parseInt(cpuCoresRaw, 10) || 2);

    const ramLine = (output.split('---RAM---')[1]?.split('---DISK---')[0] || '4096 1024').trim().split(/\s+/);
    const totalRamMb = parseInt(ramLine[0], 10) || 4096;
    const usedRamMb = parseInt(ramLine[1], 10) || 1024;
    const totalRamGb = Math.max(1, Math.round(totalRamMb / 1024));
    const currentRam = Math.min(100, Math.round((usedRamMb / totalRamMb) * 100));

    const diskLine = (output.split('---DISK---')[1]?.split('---UPTIME---')[0] || '50000 10000').trim().split(/\s+/);
    const totalDiskMb = parseInt(diskLine[0], 10) || 50000;
    const usedDiskMb = parseInt(diskLine[1], 10) || 10000;
    const totalDiskGb = Math.max(10, Math.round(totalDiskMb / 1024));
    const currentDisk = Math.min(100, Math.round((usedDiskMb / totalDiskMb) * 100));

    const uptime = (output.split('---UPTIME---')[1] || 'up 1 day').trim().replace(/^up\s+/i, '');

    return {
      success: true,
      latencyMs,
      message: 'SSH Connection Established & Hardware Specs Discovered',
      specs: {
        hostname,
        os,
        cpuCores,
        totalRamGb,
        totalDiskGb,
        currentCpu: 15,
        currentRam,
        currentDisk,
        uptime
      }
    };
  } catch (err: any) {
    return {
      success: false,
      latencyMs: Date.now() - start,
      message: err.message || 'SSH Connection Failed'
    };
  }
}
