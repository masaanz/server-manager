import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getTeamMembers = async (req: Request, res: Response) => {
  try {
    const members = await prisma.teamMember.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const formatted = members.map(m => ({
      ...m,
      assignedServerIds: JSON.parse(m.assignedServerIds || '[]')
    }));

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createTeamMember = async (req: Request, res: Response) => {
  try {
    const { name, email, role = 'developer', avatarUrl, assignedServerIds = [] } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

    const member = await prisma.teamMember.create({
      data: {
        name,
        email,
        role,
        avatarUrl: avatarUrl || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
        assignedServerIds: JSON.stringify(assignedServerIds),
        lastActiveAt: 'Just now'
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Invited Team Member',
        category: 'team',
        target: `${name} (${role})`,
        status: 'success'
      }
    });

    res.status(201).json({
      ...member,
      assignedServerIds
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const updateTeamMember = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, role, assignedServerIds } = req.body;

    const updated = await prisma.teamMember.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(role && { role }),
        ...(assignedServerIds && { assignedServerIds: JSON.stringify(assignedServerIds) })
      }
    });

    res.json({
      ...updated,
      assignedServerIds: JSON.parse(updated.assignedServerIds || '[]')
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteTeamMember = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const member = await prisma.teamMember.findUnique({ where: { id } });
    if (!member) return res.status(404).json({ error: 'Member not found' });

    await prisma.teamMember.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Removed Team Member',
        category: 'team',
        target: member.name,
        status: 'warning'
      }
    });

    res.json({ message: `Team member ${member.name} removed.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
