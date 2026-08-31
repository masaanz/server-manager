import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getDnsRecords = async (req: Request, res: Response) => {
  try {
    const { domain } = req.query;
    const where = domain ? { domain: String(domain) } : {};

    const records = await prisma.dnsRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    res.json(records);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createDnsRecord = async (req: Request, res: Response) => {
  try {
    const { domain, type = 'A', name = '@', content, ttl = 1, proxied = true, comment = '' } = req.body;
    if (!domain || !content) return res.status(400).json({ error: 'domain and content are required' });

    const record = await prisma.dnsRecord.create({
      data: {
        domain,
        type,
        name,
        content,
        ttl: Number(ttl),
        proxied: Boolean(proxied),
        comment
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Created DNS Record',
        category: 'dns',
        target: `${type} ${name}.${domain} -> ${content}`,
        status: 'success'
      }
    });

    res.status(201).json(record);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const updateDnsRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { type, name, content, ttl, proxied, comment } = req.body;

    const updated = await prisma.dnsRecord.update({
      where: { id },
      data: {
        ...(type && { type }),
        ...(name && { name }),
        ...(content && { content }),
        ...(ttl !== undefined && { ttl: Number(ttl) }),
        ...(proxied !== undefined && { proxied: Boolean(proxied) }),
        ...(comment !== undefined && { comment })
      }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteDnsRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.dnsRecord.delete({ where: { id } });
    res.json({ message: 'DNS Record deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const toggleDnsProxy = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const record = await prisma.dnsRecord.findUnique({ where: { id } });
    if (!record) return res.status(404).json({ error: 'DNS Record not found' });

    const updated = await prisma.dnsRecord.update({
      where: { id },
      data: { proxied: !record.proxied }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
