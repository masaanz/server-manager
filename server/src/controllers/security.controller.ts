import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { executeSshCommand } from '../lib/ssh.js';
import crypto from 'crypto';

// --- FIREWALL RULES ---
export const getFirewallRules = async (req: Request, res: Response) => {
  try {
    const rules = await prisma.firewallRule.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(rules);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createFirewallRule = async (req: Request, res: Response) => {
  try {
    const { serverId, port, protocol = 'tcp', action = 'ALLOW', fromIp = '0.0.0.0/0', comment = '' } = req.body;
    if (!port) return res.status(400).json({ error: 'Port is required' });

    let serverName = 'All Fleet Nodes';
    if (serverId) {
      const server = await prisma.server.findUnique({ where: { id: serverId } });
      if (server) {
        serverName = server.name;
        // Execute UFW command on server
        const ufwAction = action.toLowerCase() === 'allow' ? 'allow' : 'deny';
        await executeSshCommand(server as any, `sudo ufw ${ufwAction} ${port}/${protocol}`).catch(() => {});
      }
    }

    const rule = await prisma.firewallRule.create({
      data: {
        serverId: serverId || 'all',
        serverName,
        port: String(port),
        protocol,
        action,
        fromIp,
        comment,
        active: true
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Created Firewall Rule',
        category: 'security',
        target: `Port ${port}/${protocol} -> ${action}`,
        status: 'warning'
      }
    });

    res.status(201).json(rule);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteFirewallRule = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const rule = await prisma.firewallRule.findUnique({ where: { id } });
    if (!rule) return res.status(404).json({ error: 'Rule not found' });

    if (rule.serverId && rule.serverId !== 'all') {
      const server = await prisma.server.findUnique({ where: { id: rule.serverId } });
      if (server) {
        const ufwAction = rule.action.toLowerCase() === 'allow' ? 'allow' : 'deny';
        await executeSshCommand(server as any, `sudo ufw delete ${ufwAction} ${rule.port}/${rule.protocol}`).catch(() => {});
      }
    }

    await prisma.firewallRule.delete({ where: { id } });
    res.json({ message: 'Firewall rule deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const toggleFirewallRule = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const rule = await prisma.firewallRule.findUnique({ where: { id } });
    if (!rule) return res.status(404).json({ error: 'Rule not found' });

    const updated = await prisma.firewallRule.update({
      where: { id },
      data: { active: !rule.active }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// --- BANNED IPS (FAIL2BAN) ---
export const getBannedIps = async (req: Request, res: Response) => {
  try {
    const bans = await prisma.bannedIp.findMany({
      orderBy: { bannedAt: 'desc' }
    });
    res.json(bans);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const banIp = async (req: Request, res: Response) => {
  try {
    const { serverId, ip, jail = 'sshd' } = req.body;
    if (!ip) return res.status(400).json({ error: 'IP address is required' });

    let serverName = 'Target Server';
    if (serverId) {
      const server = await prisma.server.findUnique({ where: { id: serverId } });
      if (server) {
        serverName = server.name;
        await executeSshCommand(server as any, `sudo fail2ban-client set ${jail} banip ${ip}`).catch(() => {});
      }
    }

    const newBan = await prisma.bannedIp.create({
      data: {
        serverId: serverId || 'all',
        serverName,
        ip,
        jail,
        country: 'Manual Ban',
        countryCode: '🌐',
        failures: 99,
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 7)
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Banned IP Address',
        category: 'security',
        target: `${ip} (${jail})`,
        status: 'danger'
      }
    });

    res.status(201).json(newBan);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const unbanIp = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const ban = await prisma.bannedIp.findUnique({ where: { id } });
    if (!ban) return res.status(404).json({ error: 'Ban record not found' });

    if (ban.serverId && ban.serverId !== 'all') {
      const server = await prisma.server.findUnique({ where: { id: ban.serverId } });
      if (server) {
        await executeSshCommand(server as any, `sudo fail2ban-client set ${ban.jail} unbanip ${ban.ip}`).catch(() => {});
      }
    }

    await prisma.bannedIp.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Unbanned IP Address',
        category: 'security',
        target: ban.ip,
        status: 'success'
      }
    });

    res.json({ message: `IP ${ban.ip} unbanned successfully.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// --- SSH KEYS VAULT ---
export const getSSHKeys = async (req: Request, res: Response) => {
  try {
    const keys = await prisma.sSHKey.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(keys.map(k => ({ ...k, encryptedPrivateKey: undefined })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createSSHKey = async (req: Request, res: Response) => {
  try {
    const { name, publicKey, generateNew = false } = req.body;
    if (!name) return res.status(400).json({ error: 'Key name is required' });

    let finalPublicKey = publicKey;
    let finalPrivateKey: string | undefined;

    if (generateNew || !publicKey) {
      // Generate ED25519 Keypair
      const keypair = crypto.generateKeyPairSync('ed25519', {
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
      });
      finalPublicKey = keypair.publicKey.replace(/\n/g, '').replace('-----BEGIN PUBLIC KEY-----', '').replace('-----END PUBLIC KEY-----', '');
      finalPublicKey = `ssh-ed25519 ${finalPublicKey} ${name.toLowerCase().replace(/\s+/g, '-')}@vortexops.io`;
      finalPrivateKey = keypair.privateKey;
    }

    const fingerprint = 'SHA256:' + crypto.createHash('sha256').update(finalPublicKey).digest('base64').replace(/=+$/, '');
    const serverCount = await prisma.server.count();

    const created = await prisma.sSHKey.create({
      data: {
        name,
        publicKey: finalPublicKey,
        fingerprint,
        associatedServersCount: serverCount
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Created SSH Key in Vault',
        category: 'security',
        target: name,
        status: 'success'
      }
    });

    res.status(201).json({
      ...created,
      privateKey: finalPrivateKey
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteSSHKey = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.sSHKey.delete({ where: { id } });
    res.json({ message: 'SSH key deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// --- SCRIPT TEMPLATES ---
export const getScriptTemplates = async (req: Request, res: Response) => {
  try {
    const templates = await prisma.scriptTemplate.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(templates);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createScriptTemplate = async (req: Request, res: Response) => {
  try {
    const { name, description = '', category = 'maintenance', command } = req.body;
    if (!name || !command) return res.status(400).json({ error: 'Name and command are required' });

    const template = await prisma.scriptTemplate.create({
      data: {
        name,
        description,
        category,
        command,
        isDefault: false
      }
    });

    res.status(201).json(template);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteScriptTemplate = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.scriptTemplate.delete({ where: { id } });
    res.json({ message: 'Script template deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
