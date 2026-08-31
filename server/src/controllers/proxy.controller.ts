import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { executeSshCommand } from '../lib/ssh.js';

function generateNginxConfig(domain: string, forwardHost: string, forwardPort: number, websocketSupport = true, blockExploits = true, hsts = true): string {
  return `
# VortexOps Managed Reverse Proxy for ${domain}
server {
    listen 80;
    listen [::]:80;
    server_name ${domain};

    client_max_body_size 100M;

    ${blockExploits ? `
    # Block Common Exploits & Injections
    location ~* (\\.(sql|bak|env|git|htaccess|config)|wp-config\\.php) {
        deny all;
        return 403;
    }
    ` : ''}

    ${hsts ? `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;` : ''}

    location / {
        proxy_pass http://${forwardHost}:${forwardPort};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        ${websocketSupport ? `
        # WebSocket Upgrade
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 86400;
        ` : ''}
    }
}
`.trim();
}

export const getProxyHosts = async (req: Request, res: Response) => {
  try {
    const hosts = await prisma.proxyHost.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(hosts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const createProxyHost = async (req: Request, res: Response) => {
  try {
    const {
      serverId,
      domain,
      forwardScheme = 'http',
      forwardHost = '127.0.0.1',
      forwardPort = 80,
      sslEnabled = true,
      websocketSupport = true,
      blockExploits = true,
      hsts = true,
      customNginxConfig
    } = req.body;

    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });

    // Generate Nginx configuration and apply to VPS
    const nginxConf = customNginxConfig || generateNginxConfig(domain, forwardHost, Number(forwardPort), websocketSupport, blockExploits, hsts);
    const b64 = Buffer.from(nginxConf).toString('base64');
    const writeCmd = `
echo "${b64}" | base64 -d | sudo tee "/etc/nginx/conf.d/${domain}.conf" > /dev/null
sudo nginx -t 2>/dev/null && sudo systemctl reload nginx 2>/dev/null || true
`;
    await executeSshCommand(server as any, writeCmd).catch(() => {});

    const host = await prisma.proxyHost.create({
      data: {
        serverId,
        serverName: server.name,
        domain,
        forwardScheme,
        forwardHost,
        forwardPort: Number(forwardPort),
        sslEnabled,
        sslType: sslEnabled ? 'letsencrypt' : 'none',
        sslExpiresAt: sslEnabled ? new Date(Date.now() + 3600 * 1000 * 24 * 90) : null,
        websocketSupport,
        blockExploits,
        hsts,
        customNginxConfig
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Created Nginx Proxy Host',
        category: 'proxy',
        target: `${domain} -> ${forwardHost}:${forwardPort}`,
        status: 'success'
      }
    });

    res.status(201).json(host);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const updateProxyHost = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { forwardScheme, forwardHost, forwardPort, websocketSupport, blockExploits, hsts, customNginxConfig } = req.body;

    const host = await prisma.proxyHost.findUnique({ where: { id } });
    if (!host) return res.status(404).json({ error: 'Proxy host not found' });

    const server = await prisma.server.findUnique({ where: { id: host.serverId } });
    if (server) {
      const nginxConf = customNginxConfig || generateNginxConfig(
        host.domain,
        forwardHost ?? host.forwardHost,
        Number(forwardPort ?? host.forwardPort),
        websocketSupport ?? host.websocketSupport,
        blockExploits ?? host.blockExploits,
        hsts ?? host.hsts
      );
      const b64 = Buffer.from(nginxConf).toString('base64');
      await executeSshCommand(server as any, `echo "${b64}" | base64 -d | sudo tee "/etc/nginx/conf.d/${host.domain}.conf" > /dev/null && sudo nginx -t && sudo systemctl reload nginx`).catch(() => {});
    }

    const updated = await prisma.proxyHost.update({
      where: { id },
      data: {
        ...(forwardScheme && { forwardScheme }),
        ...(forwardHost && { forwardHost }),
        ...(forwardPort && { forwardPort: Number(forwardPort) }),
        ...(websocketSupport !== undefined && { websocketSupport }),
        ...(blockExploits !== undefined && { blockExploits }),
        ...(hsts !== undefined && { hsts }),
        ...(customNginxConfig !== undefined && { customNginxConfig })
      }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteProxyHost = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const host = await prisma.proxyHost.findUnique({ where: { id } });
    if (!host) return res.status(404).json({ error: 'Proxy host not found' });

    const server = await prisma.server.findUnique({ where: { id: host.serverId } });
    if (server) {
      await executeSshCommand(server as any, `sudo rm -f "/etc/nginx/conf.d/${host.domain}.conf" && sudo nginx -t && sudo systemctl reload nginx`).catch(() => {});
    }

    await prisma.proxyHost.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Deleted Nginx Proxy Host',
        category: 'proxy',
        target: host.domain,
        status: 'danger'
      }
    });

    res.json({ message: `Proxy host ${host.domain} removed.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const requestSSL = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const host = await prisma.proxyHost.findUnique({ where: { id } });
    if (!host) return res.status(404).json({ error: 'Proxy host not found' });

    const server = await prisma.server.findUnique({ where: { id: host.serverId } });
    if (server) {
      const out = await executeSshCommand(server as any, `sudo certbot --nginx -d ${host.domain} --non-interactive --agree-tos -m admin@vortexops.io --redirect`);
      if (out.exitCode !== 0 && !out.stdout.includes('Congratulations')) {
        return res.status(500).json({ error: `Certbot SSL Error: ${out.stderr || out.stdout}` });
      }
    }

    const updated = await prisma.proxyHost.update({
      where: { id },
      data: {
        sslEnabled: true,
        sslType: 'letsencrypt',
        sslExpiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 90),
        autoRenew: true
      }
    });

    await prisma.activityLog.create({
      data: {
        user: 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Issued SSL Certificate',
        category: 'proxy',
        target: host.domain,
        status: 'success',
        details: "Let's Encrypt TLS Certificate issued"
      }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const toggleProxyHost = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const host = await prisma.proxyHost.findUnique({ where: { id } });
    if (!host) return res.status(404).json({ error: 'Proxy host not found' });

    const updated = await prisma.proxyHost.update({
      where: { id },
      data: { active: !host.active }
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
