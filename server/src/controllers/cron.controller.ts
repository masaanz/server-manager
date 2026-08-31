import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { executeSshCommand } from '../lib/ssh.js';

export const getCronTasks = async (req: Request, res: Response) => {
  try {
    const tasks = await prisma.cronTask.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(tasks);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createCronTask = async (req: Request, res: Response) => {
  try {
    const { serverId, name, schedule = '0 0 * * *', scheduleHuman = 'Daily at midnight', command, user = 'root' } = req.body;
    if (!name || !command || !serverId) {
      return res.status(400).json({ error: 'serverId, name, and command are required' });
    }

    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const task = await prisma.cronTask.create({
      data: {
        serverId,
        serverName: server.name,
        name,
        schedule,
        scheduleHuman,
        command,
        user,
        lastStatus: 'idle',
        active: true
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Created Cron Job',
        category: 'cron',
        target: `${name} on ${server.name}`,
        status: 'success'
      }
    });

    res.status(201).json(task);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const updateCronTask = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, schedule, scheduleHuman, command, user, active } = req.body;

    const updated = await prisma.cronTask.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(schedule && { schedule }),
        ...(scheduleHuman && { scheduleHuman }),
        ...(command && { command }),
        ...(user && { user }),
        ...(active !== undefined && { active })
      }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteCronTask = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.cronTask.delete({ where: { id } });
    res.json({ message: 'Cron task deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const runCronTask = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const task = await prisma.cronTask.findUnique({ where: { id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const server = await prisma.server.findUnique({ where: { id: task.serverId } });
    let lastStatus = 'success';
    let output = '';

    if (server) {
      const out = await executeSshCommand(server as any, task.command);
      lastStatus = out.exitCode === 0 ? 'success' : 'failed';
      output = out.stdout + (out.stderr ? '\n' + out.stderr : '');
    }

    const updated = await prisma.cronTask.update({
      where: { id },
      data: {
        lastRunAt: new Date(),
        lastStatus
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Executed Cron Job',
        category: 'cron',
        target: `${task.name} (${lastStatus})`,
        status: lastStatus === 'success' ? 'success' : 'danger',
        details: `Command: ${task.command.slice(0, 80)}`
      }
    });

    res.json({
      ...updated,
      output
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const toggleCronTask = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const task = await prisma.cronTask.findUnique({ where: { id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const updated = await prisma.cronTask.update({
      where: { id },
      data: { active: !task.active }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
