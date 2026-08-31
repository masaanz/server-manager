import { Router } from 'express';
import { 
  login, 
  getMe, 
  updateProfile, 
  changePassword, 
  setup2FA, 
  verify2FA, 
  disable2FA 
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  getServers,
  createServer,
  updateServer,
  deleteServer,
  rebootServer,
  shutdownServer,
  restartService,
  pingServer,
  runBulkScript
} from '../controllers/server.controller.js';
import {
  getContainers,
  syncContainers,
  startContainer,
  stopContainer,
  restartContainer,
  rebuildContainer,
  removeContainer,
  deployCompose,
  getContainerLogs,
  execContainerCommand
} from '../controllers/docker.controller.js';
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  triggerDeploy,
  saveEnvVariables,
  getDeployments,
  rollbackProject
} from '../controllers/deploy.controller.js';
import { handleGitWebhook } from '../controllers/webhook.controller.js';
import {
  getProxyHosts,
  createProxyHost,
  updateProxyHost,
  deleteProxyHost,
  requestSSL,
  toggleProxyHost
} from '../controllers/proxy.controller.js';
import {
  listDirectory,
  readFile,
  saveFile,
  createFileOrDir,
  deleteFileOrDir
} from '../controllers/files.controller.js';
import {
  runQuery,
  triggerDump,
  getRedisKeys,
  deleteRedisKey,
  flushRedisCache
} from '../controllers/database.controller.js';
import {
  getUptimeProbes,
  createUptimeProbe,
  deleteUptimeProbe,
  pingProbe,
  getAlertChannels,
  createAlertChannel,
  deleteAlertChannel,
  testAlertNotification
} from '../controllers/uptime.controller.js';
import {
  getCronTasks,
  createCronTask,
  updateCronTask,
  deleteCronTask,
  runCronTask,
  toggleCronTask
} from '../controllers/cron.controller.js';
import {
  getFirewallRules,
  createFirewallRule,
  deleteFirewallRule,
  toggleFirewallRule,
  getBannedIps,
  banIp,
  unbanIp,
  getSSHKeys,
  createSSHKey,
  deleteSSHKey,
  getScriptTemplates,
  createScriptTemplate,
  deleteScriptTemplate
} from '../controllers/security.controller.js';
import {
  getBackupJobs,
  createBackupJob,
  deleteBackupJob,
  runBackupNow,
  restoreBackup
} from '../controllers/backup.controller.js';
import {
  getBenchmarks,
  runBenchmark
} from '../controllers/benchmark.controller.js';
import {
  getTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember
} from '../controllers/team.controller.js';
import {
  getApiTokens,
  createApiToken,
  revokeApiToken
} from '../controllers/token.controller.js';
import {
  getDnsRecords,
  createDnsRecord,
  updateDnsRecord,
  deleteDnsRecord,
  toggleDnsProxy
} from '../controllers/dns.controller.js';
import { getAuditLogs } from '../controllers/audit.controller.js';
import { deployAppTemplate } from '../controllers/marketplace.controller.js';
import {
  getSettings,
  updateSettings,
  testSmtpConnection,
  testTelegramNotification,
  testDiscordWebhook,
  testSlackWebhook,
  downloadDatabaseBackup,
  pruneAuditLogs,
  exportFleetConfiguration,
  importFleetConfiguration,
  getNotifications,
  markNotificationRead,
  clearNotifications
} from '../controllers/settings.controller.js';
import {
  getAiConfig,
  updateAiConfig,
  testAiConnection,
  diagnoseLog
} from '../controllers/ai.controller.js';
import {
  getProcesses,
  killProcess
} from '../controllers/process.controller.js';
import {
  requireRole,
  requireSuperAdmin,
  requireDevOps,
  requireDeveloper
} from '../middleware/rbac.middleware.js';

const router = Router();

// Public / Auth routes
router.post('/auth/login', login);
router.get('/auth/me', authenticate, getMe);
router.put('/auth/profile', authenticate, updateProfile);
router.post('/auth/change-password', authenticate, changePassword);

// 2FA TOTP Authenticator
router.post('/auth/2fa/setup', authenticate, setup2FA);
router.post('/auth/2fa/verify', authenticate, verify2FA);
router.post('/auth/2fa/disable', authenticate, disable2FA);

// Public Webhook listener for GitHub/GitLab
router.post('/webhooks/deploy/:token', handleGitWebhook);

// Protected routes (All below require valid JWT Authentication)
router.use(authenticate);

// Servers Fleet
router.get('/servers', getServers);
router.post('/servers', requireDevOps, createServer);
router.put('/servers/:id', requireDevOps, updateServer);
router.delete('/servers/:id', requireDevOps, deleteServer);
router.post('/servers/:id/reboot', requireDevOps, rebootServer);
router.post('/servers/:id/shutdown', requireDevOps, shutdownServer);
router.post('/servers/:id/services/:service/restart', requireDevOps, restartService);
router.post('/servers/:id/ping', pingServer);
router.post('/servers/bulk-script', requireSuperAdmin, runBulkScript);

// Live Process Explorer (Task Manager)
router.get('/processes', getProcesses);
router.post('/processes/kill', requireDevOps, killProcess);
router.get('/servers/:serverId/processes', getProcesses);
router.post('/servers/:serverId/processes/kill', requireDevOps, killProcess);

// Docker & Compose
router.get('/docker/containers', getContainers);
router.post('/docker/sync', requireDevOps, syncContainers);
router.post('/docker/containers/:id/start', requireDevOps, startContainer);
router.post('/docker/containers/:id/stop', requireDevOps, stopContainer);
router.post('/docker/containers/:id/restart', requireDevOps, restartContainer);
router.post('/docker/containers/:id/rebuild', requireDevOps, rebuildContainer);
router.delete('/docker/containers/:id', requireDevOps, removeContainer);
router.post('/docker/deploy-compose', requireDevOps, deployCompose);
router.get('/docker/containers/:id/logs', getContainerLogs);
router.post('/docker/containers/:id/exec', requireDevOps, execContainerCommand);

// Git Projects CI/CD & Deploy
router.get('/deploy/projects', getProjects);
router.post('/deploy/projects', requireDevOps, createProject);
router.put('/deploy/projects/:id', requireDevOps, updateProject);
router.delete('/deploy/projects/:id', requireDevOps, deleteProject);
router.post('/deploy/projects/:id/deploy', requireDeveloper, triggerDeploy);
router.post('/deploy/projects/:id/rollback', requireDevOps, rollbackProject);
router.post('/deploy/projects/:id/env', requireDevOps, saveEnvVariables);
router.get('/deploy/history', getDeployments);

// 🤖 AI DevOps Engine & Diagnostics
router.get('/ai/config', getAiConfig);
router.put('/ai/config', requireSuperAdmin, updateAiConfig);
router.post('/ai/test', testAiConnection);
router.post('/ai/diagnose', diagnoseLog);

// Nginx & Domain Proxy Hosts
router.get('/proxy-hosts', getProxyHosts);
router.post('/proxy-hosts', requireDevOps, createProxyHost);
router.put('/proxy-hosts/:id', requireDevOps, updateProxyHost);
router.delete('/proxy-hosts/:id', requireDevOps, deleteProxyHost);
router.post('/proxy-hosts/:id/ssl', requireDevOps, requestSSL);
router.post('/proxy-hosts/:id/toggle', requireDevOps, toggleProxyHost);

// Remote Files SFTP
router.get('/files/list', listDirectory);
router.get('/files/read', readFile);
router.post('/files/save', requireDevOps, saveFile);
router.post('/files/create', requireDevOps, createFileOrDir);
router.post('/files/delete', requireDevOps, deleteFileOrDir);

// Database & SQL
router.post('/database/query', requireDevOps, runQuery);
router.post('/database/dump', requireDevOps, triggerDump);
router.get('/database/redis-keys', getRedisKeys);
router.post('/database/redis-delete', requireDevOps, deleteRedisKey);
router.post('/database/redis-flush', requireDevOps, flushRedisCache);

// Uptime Probes & Alert Channels
router.get('/uptime-probes', getUptimeProbes);
router.post('/uptime-probes', requireDevOps, createUptimeProbe);
router.delete('/uptime-probes/:id', requireDevOps, deleteUptimeProbe);
router.post('/uptime-probes/:id/ping', pingProbe);
router.get('/alert-channels', getAlertChannels);
router.post('/alert-channels', requireDevOps, createAlertChannel);
router.delete('/alert-channels/:id', requireDevOps, deleteAlertChannel);
router.post('/alert-channels/:id/test', requireDevOps, testAlertNotification);

// Cron Tasks
router.get('/cron-tasks', getCronTasks);
router.post('/cron-tasks', requireDevOps, createCronTask);
router.put('/cron-tasks/:id', requireDevOps, updateCronTask);
router.delete('/cron-tasks/:id', requireDevOps, deleteCronTask);
router.post('/cron-tasks/:id/run', requireDevOps, runCronTask);
router.post('/cron-tasks/:id/toggle', requireDevOps, toggleCronTask);

// Security, Firewall & Keys
router.get('/firewall', getFirewallRules);
router.post('/firewall', requireDevOps, createFirewallRule);
router.delete('/firewall/:id', requireDevOps, deleteFirewallRule);
router.post('/firewall/:id/toggle', requireDevOps, toggleFirewallRule);
router.get('/banned-ips', getBannedIps);
router.post('/banned-ips/ban', requireDevOps, banIp);
router.post('/banned-ips/:id/unban', requireDevOps, unbanIp);
router.get('/ssh-keys', getSSHKeys);
router.post('/ssh-keys', requireDevOps, createSSHKey);
router.delete('/ssh-keys/:id', requireDevOps, deleteSSHKey);
router.get('/scripts', getScriptTemplates);
router.post('/scripts', requireDevOps, createScriptTemplate);
router.delete('/scripts/:id', requireDevOps, deleteScriptTemplate);

// Backups & Vault
router.get('/backups', getBackupJobs);
router.post('/backups', requireDevOps, createBackupJob);
router.delete('/backups/:id', requireDevOps, deleteBackupJob);
router.post('/backups/:id/run', requireDevOps, runBackupNow);
router.post('/backups/:id/restore', requireDevOps, restoreBackup);

// VPS Benchmark Suite
router.get('/benchmarks', getBenchmarks);
router.post('/benchmarks/run', requireDevOps, runBenchmark);

// Team & RBAC (Superadmin Only)
router.get('/team', getTeamMembers);
router.post('/team', requireSuperAdmin, createTeamMember);
router.put('/team/:id', requireSuperAdmin, updateTeamMember);
router.delete('/team/:id', requireSuperAdmin, deleteTeamMember);

// API Tokens (Superadmin Only)
router.get('/tokens', getApiTokens);
router.post('/tokens', requireSuperAdmin, createApiToken);
router.delete('/tokens/:id', requireSuperAdmin, revokeApiToken);

// DNS Records
router.get('/dns', getDnsRecords);
router.post('/dns', requireDevOps, createDnsRecord);
router.put('/dns/:id', requireDevOps, updateDnsRecord);
router.delete('/dns/:id', requireDevOps, deleteDnsRecord);
router.post('/dns/:id/toggle-proxy', requireDevOps, toggleDnsProxy);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

// 1-Click Marketplace
router.post('/marketplace/deploy', requireDevOps, deployAppTemplate);

// Global System Settings & Preferences (Superadmin Only)
router.get('/settings', getSettings);
router.put('/settings', requireSuperAdmin, updateSettings);
router.post('/settings/test-smtp', requireSuperAdmin, testSmtpConnection);
router.post('/settings/test-telegram', requireSuperAdmin, testTelegramNotification);
router.post('/settings/test-discord', requireSuperAdmin, testDiscordWebhook);
router.post('/settings/test-slack', requireSuperAdmin, testSlackWebhook);
router.get('/settings/download-db', requireSuperAdmin, downloadDatabaseBackup);
router.post('/settings/prune-logs', requireSuperAdmin, pruneAuditLogs);
router.get('/settings/export-fleet', requireSuperAdmin, exportFleetConfiguration);
router.post('/settings/import-fleet', requireSuperAdmin, importFleetConfiguration);

// Notifications Center
router.get('/notifications', getNotifications);
router.post('/notifications/:id/read', markNotificationRead);
router.delete('/notifications', clearNotifications);

export default router;
