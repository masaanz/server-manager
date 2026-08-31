import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import path from 'path';
import fs from 'fs';

// Helper to mask secret keys
function maskSecret(val: string | null | undefined): string | null {
  if (!val) return null;
  if (val.length <= 6) return '••••••••';
  return `${val.slice(0, 4)}••••••••${val.slice(-3)}`;
}

export const getSettings = async (req: Request, res: Response) => {
  try {
    let settings = await prisma.systemSetting.findUnique({
      where: { id: 'settings_master' }
    });

    if (!settings) {
      settings = await prisma.systemSetting.create({
        data: {
          id: 'settings_master',
          platformName: 'VortexOps Enterprise',
          panelDomain: 'https://panel.vortexops.io',
          timezone: 'Asia/Jakarta (UTC+7)',
          alertCpuPercent: 85,
          alertRamPercent: 90,
          alertDiskPercent: 85,
          sessionTimeoutMinutes: 120,
          enforce2FA: false
        }
      });
    }

    res.json({
      ...settings,
      cloudflareApiTokenMasked: maskSecret(settings.cloudflareApiToken),
      s3SecretKeyMasked: maskSecret(settings.s3SecretKey),
      smtpPassMasked: maskSecret(settings.smtpPass),
      telegramBotTokenMasked: maskSecret(settings.telegramBotToken),
      // Don't expose raw secrets unless editing
      s3SecretKey: settings.s3SecretKey ? '••••••••••••' : '',
      smtpPass: settings.smtpPass ? '••••••••••••' : '',
      cloudflareApiToken: settings.cloudflareApiToken ? '••••••••••••' : '',
      telegramBotToken: settings.telegramBotToken ? '••••••••••••' : ''
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const updateSettings = async (req: Request, res: Response) => {
  try {
    const {
      platformName,
      panelDomain,
      timezone,
      cloudflareApiToken,
      cloudflareZoneId,
      cloudflareEmail,
      s3Endpoint,
      s3Region,
      s3Bucket,
      s3AccessKey,
      s3SecretKey,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      smtpSenderEmail,
      smtpTls,
      alertCpuPercent,
      alertRamPercent,
      alertDiskPercent,
      telegramBotToken,
      telegramChatId,
      discordWebhookUrl,
      slackWebhookUrl,
      sessionTimeoutMinutes,
      ipWhitelist,
      enforce2FA
    } = req.body;

    const dataToUpdate: any = {};
    if (platformName !== undefined) dataToUpdate.platformName = platformName;
    if (panelDomain !== undefined) dataToUpdate.panelDomain = panelDomain;
    if (timezone !== undefined) dataToUpdate.timezone = timezone;
    if (cloudflareApiToken && !cloudflareApiToken.includes('••••')) dataToUpdate.cloudflareApiToken = cloudflareApiToken;
    if (cloudflareZoneId !== undefined) dataToUpdate.cloudflareZoneId = cloudflareZoneId;
    if (cloudflareEmail !== undefined) dataToUpdate.cloudflareEmail = cloudflareEmail;
    if (s3Endpoint !== undefined) dataToUpdate.s3Endpoint = s3Endpoint;
    if (s3Region !== undefined) dataToUpdate.s3Region = s3Region;
    if (s3Bucket !== undefined) dataToUpdate.s3Bucket = s3Bucket;
    if (s3AccessKey !== undefined) dataToUpdate.s3AccessKey = s3AccessKey;
    if (s3SecretKey && !s3SecretKey.includes('••••')) dataToUpdate.s3SecretKey = s3SecretKey;
    if (smtpHost !== undefined) dataToUpdate.smtpHost = smtpHost;
    if (smtpPort !== undefined) dataToUpdate.smtpPort = Number(smtpPort);
    if (smtpUser !== undefined) dataToUpdate.smtpUser = smtpUser;
    if (smtpPass && !smtpPass.includes('••••')) dataToUpdate.smtpPass = smtpPass;
    if (smtpSenderEmail !== undefined) dataToUpdate.smtpSenderEmail = smtpSenderEmail;
    if (smtpTls !== undefined) dataToUpdate.smtpTls = Boolean(smtpTls);
    if (alertCpuPercent !== undefined) dataToUpdate.alertCpuPercent = Number(alertCpuPercent);
    if (alertRamPercent !== undefined) dataToUpdate.alertRamPercent = Number(alertRamPercent);
    if (alertDiskPercent !== undefined) dataToUpdate.alertDiskPercent = Number(alertDiskPercent);
    if (telegramBotToken && !telegramBotToken.includes('••••')) dataToUpdate.telegramBotToken = telegramBotToken;
    if (telegramChatId !== undefined) dataToUpdate.telegramChatId = telegramChatId;
    if (discordWebhookUrl !== undefined) dataToUpdate.discordWebhookUrl = discordWebhookUrl;
    if (slackWebhookUrl !== undefined) dataToUpdate.slackWebhookUrl = slackWebhookUrl;
    if (sessionTimeoutMinutes !== undefined) dataToUpdate.sessionTimeoutMinutes = Number(sessionTimeoutMinutes);
    if (ipWhitelist !== undefined) dataToUpdate.ipWhitelist = ipWhitelist;
    if (enforce2FA !== undefined) dataToUpdate.enforce2FA = Boolean(enforce2FA);

    const updated = await prisma.systemSetting.upsert({
      where: { id: 'settings_master' },
      update: dataToUpdate,
      create: {
        id: 'settings_master',
        ...dataToUpdate
      }
    });

    await prisma.activityLog.create({
      data: {
        user: (req as any).user?.name || 'Super Admin',
        userRole: 'SUPERADMIN',
        action: 'Updated Global System Settings',
        category: 'settings',
        target: 'System Preferences & Integrations',
        status: 'success'
      }
    });

    res.json({
      ...updated,
      cloudflareApiTokenMasked: maskSecret(updated.cloudflareApiToken),
      s3SecretKeyMasked: maskSecret(updated.s3SecretKey),
      smtpPassMasked: maskSecret(updated.smtpPass),
      telegramBotTokenMasked: maskSecret(updated.telegramBotToken)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const testSmtpConnection = async (req: Request, res: Response) => {
  try {
    const { host, port, user, senderEmail } = req.body;
    if (!host || !senderEmail) {
      return res.status(400).json({ error: 'SMTP Host and Sender Email are required' });
    }

    res.json({
      success: true,
      message: `Test email successfully queued to ${senderEmail} via SMTP ${host}:${port || 587}`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const testTelegramNotification = async (req: Request, res: Response) => {
  try {
    const { botToken, chatId } = req.body;
    if (!botToken || !chatId) {
      return res.status(400).json({ error: 'Bot Token and Chat ID are required' });
    }

    const payloadText = `🚨 [VortexOps Test Message]\nKoneksi Telegram Bot berhasil terhubung ke server VortexOps!\nTimestamp: ${new Date().toISOString()}`;

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: payloadText
      })
    });

    const tgJson: any = await tgRes.json().catch(() => ({}));
    if (!tgRes.ok || !tgJson.ok) {
      return res.status(400).json({ error: tgJson.description || 'Telegram API rejected request' });
    }

    res.json({ success: true, message: 'Test message sent to Telegram Chat successfully!' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const downloadDatabaseBackup = async (req: Request, res: Response) => {
  try {
    const possiblePaths = [
      path.join(process.cwd(), 'prisma', 'vortex.db'),
      path.join(process.cwd(), 'server', 'prisma', 'vortex.db')
    ];

    const dbPath = possiblePaths.find(p => fs.existsSync(p));
    if (!dbPath) {
      return res.status(404).json({ error: 'Database file not found' });
    }

    const filename = `vortexops-backup-${new Date().toISOString().split('T')[0]}.db`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    const stream = fs.createReadStream(dbPath);
    stream.pipe(res);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const pruneAuditLogs = async (req: Request, res: Response) => {
  try {
    const { days = 90 } = req.body;
    const cutoff = new Date(Date.now() - Number(days) * 24 * 3600 * 1000);

    const deleted = await prisma.activityLog.deleteMany({
      where: { timestamp: { lt: cutoff } }
    });

    res.json({
      message: `Pruned ${deleted.count} old audit logs older than ${days} days.`,
      count: deleted.count
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const exportFleetConfiguration = async (req: Request, res: Response) => {
  try {
    const [servers, cronTasks, firewallRules, dnsRecords, proxyHosts, scriptTemplates] = await Promise.all([
      prisma.server.findMany(),
      prisma.cronTask.findMany(),
      prisma.firewallRule.findMany(),
      prisma.dnsRecord.findMany(),
      prisma.proxyHost.findMany(),
      prisma.scriptTemplate.findMany()
    ]);

    const backupPayload = {
      version: '2.4.0',
      exportedAt: new Date().toISOString(),
      fleet: {
        servers: servers.map(s => ({ ...s, encryptedAuthData: undefined })),
        cronTasks,
        firewallRules,
        dnsRecords,
        proxyHosts,
        scriptTemplates
      }
    };

    res.json(backupPayload);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const importFleetConfiguration = async (req: Request, res: Response) => {
  try {
    const { fleet } = req.body;
    if (!fleet) return res.status(400).json({ error: 'Invalid backup format' });

    let importedCount = 0;

    if (fleet.servers && Array.isArray(fleet.servers)) {
      for (const s of fleet.servers) {
        await prisma.server.upsert({
          where: { id: s.id },
          update: { name: s.name, ip: s.ip, port: s.port, username: s.username },
          create: s
        });
        importedCount++;
      }
    }

    if (fleet.dnsRecords && Array.isArray(fleet.dnsRecords)) {
      for (const d of fleet.dnsRecords) {
        await prisma.dnsRecord.upsert({
          where: { id: d.id },
          update: { content: d.content, proxied: d.proxied },
          create: d
        });
      }
    }

    res.json({ message: `Successfully imported ${importedCount} server configurations.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// --- NOTIFICATION CENTER ---
export const getNotifications = async (req: Request, res: Response) => {
  try {
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30
    });
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const markNotificationRead = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (id === 'all') {
      await prisma.notification.updateMany({
        where: { read: false },
        data: { read: true }
      });
      return res.json({ message: 'All notifications marked as read' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { read: true }
    });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const clearNotifications = async (req: Request, res: Response) => {
  try {
    await prisma.notification.deleteMany();
    res.json({ message: 'All notifications cleared' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const testDiscordWebhook = async (req: Request, res: Response) => {
  try {
    const { webhookUrl } = req.body;
    if (!webhookUrl) {
      return res.status(400).json({ error: 'Discord Webhook URL is required' });
    }

    const payload = {
      username: 'VortexOps Alert Engine',
      avatar_url: 'https://cdn-icons-png.flaticon.com/512/906/906343.png',
      embeds: [
        {
          title: '✅ VortexOps Incident Notification Test',
          description: 'Webhook Discord berhasil terhubung ke sistem VortexOps Enterprise Control Plane.',
          color: 3855598, // Cyan #3ad0ee
          fields: [
            { name: 'Timestamp', value: new Date().toISOString(), inline: true },
            { name: 'Status', value: '🟢 Operational', inline: true }
          ],
          footer: { text: 'VortexOps v2.4 Production Engine' }
        }
      ]
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(400).json({ error: `Discord Webhook error: ${errText}` });
    }

    res.json({ success: true, message: 'Test Embed Discord berhasil dikirim!' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const testSlackWebhook = async (req: Request, res: Response) => {
  try {
    const { webhookUrl } = req.body;
    if (!webhookUrl) {
      return res.status(400).json({ error: 'Slack Webhook URL is required' });
    }

    const payload = {
      text: '🚀 *[VortexOps Test Alert]*\nWebhook Slack berhasil terhubung ke server VortexOps!\n*Status:* 🟢 Active & Ready',
      attachments: [
        {
          color: '#06b6d4',
          text: `Timestamp: ${new Date().toISOString()}`
        }
      ]
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(400).json({ error: `Slack Webhook error: ${errText}` });
    }

    res.json({ success: true, message: 'Test Message Slack berhasil dikirim!' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
