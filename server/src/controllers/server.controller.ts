import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { encrypt } from '../lib/crypto.js';
import { executeSshCommand, testSshConnection } from '../lib/ssh.js';

export const getServers = async (req: Request, res: Response) => {
  try {
    const servers = await prisma.server.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const formatted = servers.map(s => ({
      ...s,
      tags: JSON.parse(s.tags || '[]'),
      encryptedAuthData: undefined // Never expose encrypted secrets
    }));

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createServer = async (req: Request, res: Response) => {
  try {
    const {
      name,
      ip,
      port = 22,
      username = 'root',
      authType = 'key',
      authData,
      tags = [],
      os = 'Ubuntu 24.04 LTS',
      location = 'Singapore (SG1)',
      locationFlag = '🇸🇬',
      provider = 'DigitalOcean',
      autoDiscover = true
    } = req.body;

    if (!name || !ip) {
      return res.status(400).json({ error: 'Server name and IP are required.' });
    }

    const encryptedAuthData = authData ? encrypt(authData) : null;

    let specs = {
      os,
      cpuCores: 2,
      totalRamGb: 4,
      totalDiskGb: 50,
      currentCpu: 12,
      currentRam: 25,
      currentDisk: 18,
      uptime: '0d 00h 01m'
    };

    // Auto-discover hardware if autoDiscover is requested and authData is provided
    if (autoDiscover && authData) {
      const testResult = await testSshConnection({
        ip,
        port: Number(port),
        username,
        authType,
        encryptedAuthData
      });

      if (testResult.specs) {
        specs = {
          ...specs,
          os: testResult.specs.os || os,
          cpuCores: testResult.specs.cpuCores,
          totalRamGb: testResult.specs.totalRamGb,
          totalDiskGb: testResult.specs.totalDiskGb,
          currentRam: testResult.specs.currentRam,
          currentDisk: testResult.specs.currentDisk,
          uptime: testResult.specs.uptime
        };
      }
    }

    const newServer = await prisma.server.create({
      data: {
        name,
        ip,
        port: Number(port),
        username,
        authType,
        encryptedAuthData,
        tags: JSON.stringify(tags),
        os: specs.os,
        location,
        locationFlag,
        provider,
        cpuCores: specs.cpuCores,
        totalRamGb: specs.totalRamGb,
        totalDiskGb: specs.totalDiskGb,
        currentCpu: specs.currentCpu,
        currentRam: specs.currentRam,
        currentDisk: specs.currentDisk,
        status: 'online',
        uptime: specs.uptime
      }
    });

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: (req as any).user?.role?.toUpperCase() || 'SUPERADMIN',
        action: 'Provisioned Server Node',
        category: 'server',
        target: `${name} (${ip})`,
        status: 'success',
        details: `Discovered: ${specs.os}, ${specs.cpuCores} Cores, ${specs.totalRamGb} GB RAM`
      }
    });

    res.status(201).json({
      ...newServer,
      tags,
      encryptedAuthData: undefined
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const updateServer = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, ip, port, username, authType, authData, tags, os, location, locationFlag, provider } = req.body;

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (ip !== undefined) dataToUpdate.ip = ip;
    if (port !== undefined) dataToUpdate.port = Number(port);
    if (username !== undefined) dataToUpdate.username = username;
    if (authType !== undefined) dataToUpdate.authType = authType;
    if (authData) dataToUpdate.encryptedAuthData = encrypt(authData);
    if (tags !== undefined) dataToUpdate.tags = JSON.stringify(tags);
    if (os !== undefined) dataToUpdate.os = os;
    if (location !== undefined) dataToUpdate.location = location;
    if (locationFlag !== undefined) dataToUpdate.locationFlag = locationFlag;
    if (provider !== undefined) dataToUpdate.provider = provider;

    const updated = await prisma.server.update({
      where: { id },
      data: dataToUpdate
    });

    res.json({
      ...updated,
      tags: JSON.parse(updated.tags || '[]'),
      encryptedAuthData: undefined
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteServer = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    // Cleanup associated resources
    await prisma.dockerContainer.deleteMany({ where: { serverId: id } });
    await prisma.appProject.deleteMany({ where: { serverId: id } });
    await prisma.firewallRule.deleteMany({ where: { serverId: id } });
    await prisma.proxyHost.deleteMany({ where: { serverId: id } });
    await prisma.cronTask.deleteMany({ where: { serverId: id } });
    await prisma.backupJob.deleteMany({ where: { serverId: id } });

    await prisma.server.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: (req as any).user?.role?.toUpperCase() || 'SUPERADMIN',
        action: 'Deleted Server Node',
        category: 'server',
        target: `${server.name} (${server.ip})`,
        status: 'danger'
      }
    });

    res.json({ message: `Server ${server.name} and related resources deleted successfully.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const rebootServer = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    // Execute remote reboot via SSH
    try {
      await executeSshCommand(server as any, 'sudo shutdown -r now || sudo reboot');
    } catch {
      // Reboot closes SSH connection immediately, which is expected
    }

    await prisma.server.update({
      where: { id },
      data: { status: 'online', uptime: '0d 00h 01m', lastChecked: new Date() }
    });

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Rebooted Server Node',
        category: 'server',
        target: server.name,
        status: 'warning'
      }
    });

    res.json({ message: `Reboot signal dispatched successfully to ${server.name}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const shutdownServer = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    try {
      await executeSshCommand(server as any, 'sudo shutdown -h now || sudo poweroff');
    } catch {}

    await prisma.server.update({
      where: { id },
      data: { status: 'offline', lastChecked: new Date() }
    });

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Shut Down Server Node',
        category: 'server',
        target: server.name,
        status: 'danger'
      }
    });

    res.json({ message: `Poweroff signal sent to ${server.name}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const restartService = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { serviceName } = req.body;
    if (!serviceName) return res.status(400).json({ error: 'serviceName is required' });

    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const result = await executeSshCommand(server as any, `sudo systemctl restart ${serviceName}`);

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: 'SUPERADMIN',
        action: `Restarted Service ${serviceName}`,
        category: 'server',
        target: `${server.name} (${serviceName})`,
        status: result.exitCode === 0 ? 'success' : 'danger',
        details: result.exitCode === 0 ? 'Service restarted' : result.stderr
      }
    });

    res.json({
      message: `Service ${serviceName} restarted on ${server.name}`,
      exitCode: result.exitCode,
      output: result.stdout
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const pingServer = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const server = await prisma.server.findUnique({ where: { id } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const test = await testSshConnection(server as any);

    if (test.success && test.specs) {
      await prisma.server.update({
        where: { id },
        data: {
          pingMs: test.latencyMs,
          currentRam: test.specs.currentRam,
          currentDisk: test.specs.currentDisk,
          uptime: test.specs.uptime,
          status: 'online',
          lastChecked: new Date()
        }
      });
    }

    res.json({
      success: test.success,
      latencyMs: test.latencyMs,
      message: test.message,
      specs: test.specs
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const runBulkScript = async (req: Request, res: Response) => {
  try {
    const { serverIds, command, scriptName = 'Custom Shell Script' } = req.body;
    if (!Array.isArray(serverIds) || serverIds.length === 0) {
      return res.status(400).json({ error: 'serverIds array is required' });
    }
    if (!command) {
      return res.status(400).json({ error: 'command is required' });
    }

    const servers = await prisma.server.findMany({
      where: { id: { in: serverIds } }
    });

    const results = await Promise.all(
      servers.map(async (srv) => {
        const start = Date.now();
        try {
          const out = await executeSshCommand(srv as any, command);
          return {
            serverId: srv.id,
            serverName: srv.name,
            serverIp: srv.ip,
            status: out.exitCode === 0 ? 'success' : 'failed',
            exitCode: out.exitCode,
            output: (out.stdout + (out.stderr ? '\n' + out.stderr : '')).trim().split('\n'),
            durationMs: Date.now() - start
          };
        } catch (err: any) {
          return {
            serverId: srv.id,
            serverName: srv.name,
            serverIp: srv.ip,
            status: 'failed',
            exitCode: 255,
            output: [`[Error]: ${err.message}`],
            durationMs: Date.now() - start
          };
        }
      })
    );

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: 'SUPERADMIN',
        action: `Bulk Execution: ${scriptName}`,
        category: 'server',
        target: `${servers.length} Servers`,
        status: 'info',
        details: `Command: ${command.slice(0, 100)}`
      }
    });

    res.json({ results });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
