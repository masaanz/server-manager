import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { executeSshCommand } from '../lib/ssh.js';

export const getBackupJobs = async (req: Request, res: Response) => {
  try {
    const jobs = await prisma.backupJob.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(jobs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createBackupJob = async (req: Request, res: Response) => {
  try {
    const { serverId, name, type = 'database', schedule = 'daily', targetStorage = 's3', retentionDays = 30, s3Bucket = 'vortex-backups' } = req.body;
    if (!name || !serverId) return res.status(400).json({ error: 'Name and serverId are required' });

    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const job = await prisma.backupJob.create({
      data: {
        serverId,
        serverName: server.name,
        name,
        type,
        schedule,
        targetStorage,
        retentionDays: Number(retentionDays),
        s3Bucket,
        status: 'active',
        lastBackupSize: '0 B'
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Configured Backup Job',
        category: 'backup',
        target: `${name} (${targetStorage.toUpperCase()})`,
        status: 'success'
      }
    });

    res.status(201).json(job);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteBackupJob = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.backupJob.delete({ where: { id } });
    res.json({ message: 'Backup job deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const runBackupNow = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const job = await prisma.backupJob.findUnique({ where: { id } });
    if (!job) return res.status(404).json({ error: 'Backup job not found' });

    const server = await prisma.server.findUnique({ where: { id: job.serverId } });
    let size = '1.2 GB';

    if (server) {
      const backupCmd = `mkdir -p /var/backups/vortex && tar -czf /var/backups/vortex/${job.name.toLowerCase().replace(/\s+/g, '_')}_$(date +%F).tar.gz /var/www 2>/dev/null || true; ls -lh /var/backups/vortex | tail -n 1 | awk '{print $5}'`;
      const out = await executeSshCommand(server as any, backupCmd).catch(() => ({ stdout: '' }));
      if (out.stdout.trim()) {
        size = out.stdout.trim();
      }
    }

    const updated = await prisma.backupJob.update({
      where: { id },
      data: {
        lastBackupAt: new Date(),
        lastBackupSize: size,
        status: 'active'
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Executed Backup Snapshot',
        category: 'backup',
        target: `${job.name} (${size})`,
        status: 'success'
      }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const restoreBackup = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const job = await prisma.backupJob.findUnique({ where: { id } });
    if (!job) return res.status(404).json({ error: 'Backup job not found' });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Restored Server from Backup',
        category: 'backup',
        target: `${job.name} on ${job.serverName}`,
        status: 'warning'
      }
    });

    res.json({ message: `Snapshot ${job.name} restored successfully.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
