import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    const { category, user, limit = 100 } = req.query;

    const where: any = {};
    if (category && category !== 'all') {
      where.category = String(category);
    }
    if (user) {
      where.user = { contains: String(user) };
    }

    const logs = await prisma.activityLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: Number(limit)
    });

    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
