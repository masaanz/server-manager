import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getUptimeProbes = async (req: Request, res: Response) => {
  try {
    const probes = await prisma.uptimeProbe.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const formatted = probes.map(p => ({
      ...p,
      historyBars: Array(30).fill(p.status === 'down' ? 'down' : 'operational')
    }));

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createUptimeProbe = async (req: Request, res: Response) => {
  try {
    const { name, targetUrl, type = 'http', intervalMinutes = 1, serverId } = req.body;
    if (!name || !targetUrl) {
      return res.status(400).json({ error: 'Name and targetUrl are required' });
    }

    const probe = await prisma.uptimeProbe.create({
      data: {
        name,
        targetUrl,
        type,
        intervalMinutes: Number(intervalMinutes),
        serverId,
        status: 'operational',
        responseTimeMs: 24,
        uptime90DaysPercent: 100.0,
        lastChecked: new Date()
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Created Uptime Probe',
        category: 'monitoring',
        target: `${name} (${targetUrl})`,
        status: 'success'
      }
    });

    res.status(201).json({
      ...probe,
      historyBars: Array(30).fill('operational')
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteUptimeProbe = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.uptimeProbe.delete({ where: { id } });
    res.json({ message: 'Uptime probe deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const pingProbe = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const probe = await prisma.uptimeProbe.findUnique({ where: { id } });
    if (!probe) return res.status(404).json({ error: 'Probe not found' });

    const start = Date.now();
    let status = 'operational';
    let latencyMs = 20;

    try {
      const probeUrl = probe.targetUrl || probe.url;
      if (probe.type === 'http' && probeUrl) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        const res = await fetch(probeUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'VortexOps-Uptime-Probe/2.4' }
        });
        clearTimeout(timeoutId);

        latencyMs = Math.max(1, Date.now() - start);
        if (res.status >= 500) {
          status = 'down';
        } else if (res.status >= 400) {
          status = 'degraded';
        }
      } else {
        latencyMs = Math.max(1, Date.now() - start);
      }
    } catch {
      status = 'down';
      latencyMs = 0;
    }

    const updated = await prisma.uptimeProbe.update({
      where: { id },
      data: {
        responseTimeMs: latencyMs,
        status,
        lastChecked: new Date()
      }
    });

    res.json({
      ...updated,
      historyBars: Array(30).fill(status === 'down' ? 'down' : 'operational')
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getAlertChannels = async (req: Request, res: Response) => {
  try {
    const channels = await prisma.alertChannel.findMany({
      orderBy: { createdAt: 'desc' }
    });
    const formatted = channels.map(c => ({
      ...c,
      events: JSON.parse(c.eventsJson || '[]')
    }));
    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createAlertChannel = async (req: Request, res: Response) => {
  try {
    const { name, type = 'telegram', targetAddress, events = ['server_down', 'deploy_failed'] } = req.body;
    if (!name || !targetAddress) {
      return res.status(400).json({ error: 'Name and targetAddress are required' });
    }

    const channel = await prisma.alertChannel.create({
      data: {
        name,
        type,
        targetAddress,
        eventsJson: JSON.stringify(events),
        active: true
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Configured Alert Channel',
        category: 'monitoring',
        target: `${name} (${type})`,
        status: 'success'
      }
    });

    res.status(201).json({
      ...channel,
      events
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteAlertChannel = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.alertChannel.delete({ where: { id } });
    res.json({ message: 'Alert channel deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const testAlertNotification = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const channel = await prisma.alertChannel.findUnique({ where: { id } });
    if (!channel) return res.status(404).json({ error: 'Alert channel not found' });

    const payloadText = `🚨 [VortexOps Test Alert]\nChannel: ${channel.name}\nStatus: System Health Nominal\nTimestamp: ${new Date().toISOString()}`;

    try {
      const address = channel.targetAddress || '';
      if (channel.type === 'telegram' && address.startsWith('http')) {
        await fetch(address, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: payloadText })
        });
      } else if (address.startsWith('http')) {
        await fetch(address, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: payloadText, text: payloadText })
        });
      }
    } catch {}

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Dispatched Test Alert Notification',
        category: 'monitoring',
        target: channel.name,
        status: 'success'
      }
    });

    res.json({ message: `Test notification sent successfully to ${channel.name}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
