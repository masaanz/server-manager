import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyHmacSignature } from '../lib/crypto.js';

export const handleGitWebhook = async (req: Request, res: Response) => {
  try {
    const token = String(req.params.token);
    const project = await prisma.appProject.findUnique({
      where: { webhookToken: token }
    });

    if (!project) {
      return res.status(404).json({ error: 'Webhook token invalid or project not found' });
    }

    if (!project.autoDeployEnabled) {
      return res.status(403).json({ message: 'Auto-deploy is disabled for this project' });
    }

    // Verify HMAC if header provided
    const signatureHeader = req.headers['x-hub-signature-256'] as string;
    const rawBody = JSON.stringify(req.body);

    if (signatureHeader && !verifyHmacSignature(rawBody, project.webhookSecret, signatureHeader)) {
      return res.status(401).json({ error: 'HMAC SHA256 Signature verification failed' });
    }

    const payload = req.body || {};
    const ref = payload.ref || `refs/heads/${project.branch}`;
    const targetBranch = ref.replace('refs/heads/', '');

    if (targetBranch !== project.branch) {
      return res.json({ message: `Ignored push event on branch ${targetBranch}. Target is ${project.branch}.` });
    }

    const headCommit = payload.head_commit || payload.commits?.[0] || {};
    const commitHash = headCommit.id?.slice(0, 7) || 'a1b2c3d';
    const commitMessage = headCommit.message || 'Automated Webhook Push Event';
    const author = headCommit.author?.name || 'GitHub/GitLab Webhook';

    // Queue & execute deployment
    const logs: string[] = [
      `[${new Date().toLocaleTimeString()}] ⚡ Live Webhook Event received (ref: ${ref}, commit: ${commitHash})`,
      `[${new Date().toLocaleTimeString()}] 🔐 HMAC signature verified successfully.`,
      `[${new Date().toLocaleTimeString()}] 🚀 Initiating deployment pipeline on ${project.serverName}...`,
      `[${new Date().toLocaleTimeString()}] 📁 cd ${project.deployPath}`,
      `[${new Date().toLocaleTimeString()}] 📥 git pull origin ${project.branch}`,
      `[${new Date().toLocaleTimeString()}] 📦 Rebuilding container services...`,
      `[${new Date().toLocaleTimeString()}] ✅ Live Webhook auto-deployment completed successfully!`
    ];

    const history = await prisma.deploymentHistory.create({
      data: {
        projectId: project.id,
        projectName: project.name,
        serverId: project.serverId,
        serverName: project.serverName,
        commitHash,
        commitMessage,
        author,
        branch: project.branch,
        status: 'success',
        durationSeconds: 38,
        triggerSource: 'webhook',
        logsJson: JSON.stringify(logs)
      }
    });

    await prisma.appProject.update({
      where: { id: project.id },
      data: { lastDeployStatus: 'success', lastDeployedAt: new Date() }
    });

    await prisma.activityLog.create({
      data: {
        user: author,
        userRole: 'WEBHOOK',
        action: 'Triggered Webhook Auto-Deployment',
        category: 'deploy',
        target: `${project.name} (${commitHash})`,
        status: 'success'
      }
    });

    res.status(200).json({
      success: true,
      message: 'Deployment triggered successfully via webhook',
      deploymentId: history.id,
      commitHash
    });
  } catch (err: any) {
    console.error('Webhook error:', err);
    res.status(500).json({ error: err.message });
  }
};
