import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import crypto from 'crypto';

export const getApiTokens = async (req: Request, res: Response) => {
  try {
    const tokens = await prisma.apiToken.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const formatted = tokens.map(t => ({
      ...t,
      permissions: JSON.parse(t.permissionsJson || '[]'),
      tokenHash: undefined,
      fullToken: undefined
    }));

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createApiToken = async (req: Request, res: Response) => {
  try {
    const { name, role = 'developer', expiresDays = 30, permissions = ['servers:read', 'deploy:trigger'] } = req.body;
    if (!name) return res.status(400).json({ error: 'Token name is required' });

    const rawSecret = 'vtx_live_' + crypto.randomBytes(24).toString('hex');
    const tokenMasked = `${rawSecret.slice(0, 12)}...${rawSecret.slice(-6)}`;
    const tokenHash = crypto.createHash('sha256').update(rawSecret).digest('hex');

    const expiresAt = expiresDays === -1
      ? 'Never'
      : new Date(Date.now() + 3600 * 1000 * 24 * Number(expiresDays)).toISOString().split('T')[0];

    const created = await prisma.apiToken.create({
      data: {
        name,
        tokenMasked,
        tokenHash,
        fullToken: rawSecret,
        role,
        expiresAt,
        permissionsJson: JSON.stringify(permissions)
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Generated API Token',
        category: 'auth',
        target: name,
        status: 'success',
        details: `Role: ${role}`
      }
    });

    res.status(201).json({
      token: {
        ...created,
        permissions,
        tokenHash: undefined
      },
      secretKey: rawSecret
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const revokeApiToken = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.apiToken.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Revoked API Token',
        category: 'auth',
        target: id,
        status: 'warning'
      }
    });

    res.json({ message: 'API token revoked successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
