import { Request, Response } from 'express';
import path from 'path';
import { prisma } from '../lib/prisma.js';
import { executeSshCommand } from '../lib/ssh.js';

function sanitizeRemotePath(inputPath: string): string {
  if (!inputPath || typeof inputPath !== 'string') return '/';
  
  // Reject shell metacharacters that could enable command injection
  if (/[\$`;&|\n\r\t]/.test(inputPath)) {
    throw new Error('Karakter tidak valid dalam path');
  }

  // Normalize path
  const normalized = path.posix.normalize(inputPath.trim());
  return normalized.startsWith('/') ? normalized : '/' + normalized;
}

export const listDirectory = async (req: Request, res: Response) => {
  try {
    const { serverId, path: rawPath = '/var/www' } = req.query;
    if (!serverId) return res.status(400).json({ error: 'serverId query param is required' });

    const server = await prisma.server.findUnique({ where: { id: serverId as string } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const cleanPath = sanitizeRemotePath(String(rawPath));

    // List files with full metadata
    const cmd = `cd "${cleanPath}" 2>/dev/null && ls -la --time-style=long-iso`;
    const result = await executeSshCommand(server as any, cmd);

    if (result.exitCode !== 0) {
      return res.status(400).json({ error: `Directory read error: ${result.stderr || 'Path does not exist'}` });
    }

    const lines = result.stdout.split('\n').filter(Boolean);
    const files = [];

    for (const line of lines) {
      if (line.startsWith('total')) continue;
      const parts = line.trim().split(/\s+/);
      if (parts.length < 8) continue;

      const permissions = parts[0];
      const isDir = permissions.startsWith('d');
      const owner = `${parts[2]}:${parts[3]}`;
      const sizeBytes = parseInt(parts[4], 10) || 0;
      const modifiedAt = `${parts[5]} ${parts[6]}`;
      const name = parts.slice(7).join(' ');

      if (name === '.' || name === '..') continue;

      const fullFilePath = cleanPath === '/' ? `/${name}` : `${cleanPath}/${name}`;

      files.push({
        id: 'f_' + Buffer.from(fullFilePath).toString('base64url').slice(0, 12),
        name,
        path: fullFilePath,
        isDir,
        sizeBytes,
        permissions,
        owner,
        modifiedAt
      });
    }

    // Sort folders first, then files alphabetically
    files.sort((a, b) => {
      if (a.isDir && !b.isDir) return -1;
      if (!a.isDir && b.isDir) return 1;
      return a.name.localeCompare(b.name);
    });

    res.json({
      path: cleanPath,
      serverName: server.name,
      files
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const readFile = async (req: Request, res: Response) => {
  try {
    const { serverId, filePath } = req.query;
    if (!serverId || !filePath) {
      return res.status(400).json({ error: 'serverId and filePath are required' });
    }

    const server = await prisma.server.findUnique({ where: { id: serverId as string } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const cleanFilePath = sanitizeRemotePath(String(filePath));

    const result = await executeSshCommand(server as any, `cat "${cleanFilePath}" | base64`);
    if (result.exitCode !== 0) {
      return res.status(400).json({ error: `File read error: ${result.stderr}` });
    }

    const content = Buffer.from(result.stdout.trim(), 'base64').toString('utf-8');

    res.json({
      filePath: cleanFilePath,
      content
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const saveFile = async (req: Request, res: Response) => {
  try {
    const { serverId, filePath, content } = req.body;
    if (!serverId || !filePath) {
      return res.status(400).json({ error: 'serverId and filePath are required' });
    }

    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const cleanFilePath = sanitizeRemotePath(String(filePath));

    // Base64 encode content to safely write to remote file
    const b64 = Buffer.from(content || '').toString('base64');
    const result = await executeSshCommand(server as any, `echo "${b64}" | base64 -d | sudo tee "${cleanFilePath}" > /dev/null`);

    if (result.exitCode !== 0) {
      return res.status(500).json({ error: `Save failed: ${result.stderr}` });
    }

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Updated Remote File',
        category: 'files',
        target: `${cleanFilePath} on ${server.name}`,
        status: 'info'
      }
    });

    res.json({ message: `File ${cleanFilePath} saved successfully on ${server.name}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createFileOrDir = async (req: Request, res: Response) => {
  try {
    const { serverId, path: rawPath, isDir, content = '' } = req.body;
    if (!serverId || !rawPath) {
      return res.status(400).json({ error: 'serverId and path are required' });
    }

    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const cleanPath = sanitizeRemotePath(String(rawPath));

    if (isDir) {
      await executeSshCommand(server as any, `sudo mkdir -p "${cleanPath}"`);
    } else {
      const b64 = Buffer.from(content).toString('base64');
      await executeSshCommand(server as any, `sudo mkdir -p "$(dirname "${cleanPath}")" && echo "${b64}" | base64 -d | sudo tee "${cleanPath}" > /dev/null`);
    }

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: `Created Remote ${isDir ? 'Directory' : 'File'}`,
        category: 'files',
        target: `${cleanPath} on ${server.name}`,
        status: 'success'
      }
    });

    res.status(201).json({ message: `${isDir ? 'Directory' : 'File'} ${cleanPath} created successfully.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteFileOrDir = async (req: Request, res: Response) => {
  try {
    const { serverId, path: rawPath } = req.body;
    if (!serverId || !rawPath) {
      return res.status(400).json({ error: 'serverId and path are required' });
    }

    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    const cleanPath = sanitizeRemotePath(String(rawPath));

    // Protect critical root directories
    const protectedDirs = ['/', '/etc', '/bin', '/sbin', '/usr', '/boot', '/lib', '/sys', '/proc', '/dev'];
    if (protectedDirs.includes(cleanPath)) {
      return res.status(403).json({ error: `Penghapusan direktori sistem ${cleanPath} diblokir untuk keamanan.` });
    }

    await executeSshCommand(server as any, `sudo rm -rf "${cleanPath}"`);

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Deleted Remote File/Dir',
        category: 'files',
        target: `${cleanPath} on ${server.name}`,
        status: 'warning'
      }
    });

    res.json({ message: `Deleted ${cleanPath} successfully.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
