/**
 * VortexOps Full-Stack API Client
 */

const API_BASE = '/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('vortex_jwt_token');
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem('vortex_jwt_token', token);
  } else {
    localStorage.removeItem('vortex_jwt_token');
  }
}

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {})
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (res.status === 401 && !endpoint.startsWith('/auth/login')) {
    setStoredToken(null);
    window.dispatchEvent(new CustomEvent('vortex_auth_unauthorized'));
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || `HTTP ${res.status} Error`);
  }

  return res.json();
}

export const api = {
  // Auth & Profile
  login: (email: string, password: string, twoFactorCode?: string) => fetchApi<{ token?: string; user?: any; require2FA?: boolean; message?: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, twoFactorCode }) }),
  getMe: () => fetchApi<any>('/auth/me'),
  updateProfile: (data: any) => fetchApi<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (currentPassword: string, newPassword: string) => fetchApi<any>('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),

  // Health
  checkHealth: () => fetchApi<{ status: string; service: string }>('/health'),

  // Servers
  getServers: () => fetchApi<any[]>('/servers'),
  createServer: (data: any) => fetchApi<any>('/servers', { method: 'POST', body: JSON.stringify(data) }),
  updateServer: (id: string, data: any) => fetchApi<any>(`/servers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteServer: (id: string) => fetchApi<any>(`/servers/${id}`, { method: 'DELETE' }),
  rebootServer: (id: string) => fetchApi<any>(`/servers/${id}/reboot`, { method: 'POST' }),
  shutdownServer: (id: string) => fetchApi<any>(`/servers/${id}/shutdown`, { method: 'POST' }),
  restartService: (serverId: string, serviceName: string) => fetchApi<any>(`/servers/${serverId}/restart-service`, { method: 'POST', body: JSON.stringify({ serviceName }) }),
  pingServer: (serverId: string) => fetchApi<any>(`/servers/${serverId}/ping`, { method: 'POST' }),
  runBulkScript: (serverIds: string[], command: string, scriptName: string) => fetchApi<any>('/servers/bulk-script', { method: 'POST', body: JSON.stringify({ serverIds, command, scriptName }) }),

  // Docker
  getContainers: (serverId?: string) => fetchApi<any[]>(`/containers${serverId ? `?serverId=${serverId}` : ''}`),
  syncContainers: (serverId: string) => fetchApi<any>(`/containers/sync/${serverId}`, { method: 'POST' }),
  startContainer: (id: string) => fetchApi<any>(`/containers/${id}/start`, { method: 'POST' }),
  stopContainer: (id: string) => fetchApi<any>(`/containers/${id}/stop`, { method: 'POST' }),
  restartContainer: (id: string) => fetchApi<any>(`/containers/${id}/restart`, { method: 'POST' }),
  rebuildContainer: (id: string) => fetchApi<any>(`/containers/${id}/rebuild`, { method: 'POST' }),
  removeContainer: (id: string) => fetchApi<any>(`/containers/${id}`, { method: 'DELETE' }),
  deployCompose: (serverId: string, appName: string, composeYaml: string, envContent?: string) => fetchApi<any>('/containers/deploy-compose', { method: 'POST', body: JSON.stringify({ serverId, appName, composeYaml, envContent }) }),
  getContainerLogs: (id: string, tail = 150) => fetchApi<{ logs: string[] }>(`/containers/${id}/logs?tail=${tail}`),
  execContainerCommand: (id: string, command: string) => fetchApi<any>(`/containers/${id}/exec`, { method: 'POST', body: JSON.stringify({ command }) }),

  // Deployments & CI/CD
  getProjects: () => fetchApi<any[]>('/projects'),
  createProject: (data: any) => fetchApi<any>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id: string, data: any) => fetchApi<any>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id: string) => fetchApi<any>(`/projects/${id}`, { method: 'DELETE' }),
  triggerDeploy: (id: string, triggerSource = 'manual', commitHash?: string, commitMessage?: string) =>
    fetchApi<any>(`/projects/${id}/deploy`, { method: 'POST', body: JSON.stringify({ triggerSource, commitHash, commitMessage }) }),
  saveEnvVariables: (id: string, envContent: string, restartAfterSave = true) => fetchApi<any>(`/projects/${id}/env`, { method: 'POST', body: JSON.stringify({ envContent, restartAfterSave }) }),
  getDeployments: (projectId?: string) => fetchApi<any[]>(`/deployments${projectId ? `?projectId=${projectId}` : ''}`),

  // Proxy & SSL
  getProxyHosts: () => fetchApi<any[]>('/proxy-hosts'),
  createProxyHost: (data: any) => fetchApi<any>('/proxy-hosts', { method: 'POST', body: JSON.stringify(data) }),
  updateProxyHost: (id: string, data: any) => fetchApi<any>(`/proxy-hosts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProxyHost: (id: string) => fetchApi<any>(`/proxy-hosts/${id}`, { method: 'DELETE' }),
  requestSSL: (id: string) => fetchApi<any>(`/proxy-hosts/${id}/request-ssl`, { method: 'POST' }),
  toggleProxyHost: (id: string) => fetchApi<any>(`/proxy-hosts/${id}/toggle`, { method: 'POST' }),

  // Files SFTP
  listFiles: (serverId: string, path = '/var/www') => fetchApi<{ path: string; serverName: string; files: any[] }>(`/files/list?serverId=${serverId}&path=${encodeURIComponent(path)}`),
  readFile: (serverId: string, filePath: string) => fetchApi<{ filePath: string; content: string }>(`/files/read?serverId=${serverId}&filePath=${encodeURIComponent(filePath)}`),
  saveFile: (serverId: string, filePath: string, content: string) => fetchApi<any>('/files/save', { method: 'POST', body: JSON.stringify({ serverId, filePath, content }) }),
  createFileOrDir: (serverId: string, path: string, isDir: boolean, content = '') => fetchApi<any>('/files/create', { method: 'POST', body: JSON.stringify({ serverId, path, isDir, content }) }),
  deleteFileOrDir: (serverId: string, path: string) => fetchApi<any>('/files/delete', { method: 'POST', body: JSON.stringify({ serverId, path }) }),

  // Database & Redis
  runSqlQuery: (serverId: string, query: string, dbType = 'mysql', dbName = 'vortex_db') => fetchApi<{ columns: string[]; rows: any[][]; durationMs: number }>('/database/query', { method: 'POST', body: JSON.stringify({ serverId, query, dbType, dbName }) }),
  getRedisKeys: (serverId: string) => fetchApi<any[]>(`/database/redis-keys?serverId=${serverId}`),
  deleteRedisKey: (serverId: string, key: string) => fetchApi<any>('/database/redis-delete', { method: 'POST', body: JSON.stringify({ serverId, key }) }),
  flushRedisCache: (serverId: string) => fetchApi<any>('/database/redis-flush', { method: 'POST', body: JSON.stringify({ serverId }) }),

  // Uptime & Alert Channels
  getUptimeProbes: () => fetchApi<any[]>('/uptime-probes'),
  createUptimeProbe: (data: any) => fetchApi<any>('/uptime-probes', { method: 'POST', body: JSON.stringify(data) }),
  deleteUptimeProbe: (id: string) => fetchApi<any>(`/uptime-probes/${id}`, { method: 'DELETE' }),
  pingProbe: (id: string) => fetchApi<any>(`/uptime-probes/${id}/ping`, { method: 'POST' }),
  getAlertChannels: () => fetchApi<any[]>('/alert-channels'),
  createAlertChannel: (data: any) => fetchApi<any>('/alert-channels', { method: 'POST', body: JSON.stringify(data) }),
  deleteAlertChannel: (id: string) => fetchApi<any>(`/alert-channels/${id}`, { method: 'DELETE' }),
  testAlertNotification: (id: string) => fetchApi<any>(`/alert-channels/${id}/test`, { method: 'POST' }),

  // Cron Tasks
  getCronTasks: () => fetchApi<any[]>('/cron-tasks'),
  createCronTask: (data: any) => fetchApi<any>('/cron-tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateCronTask: (id: string, data: any) => fetchApi<any>(`/cron-tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCronTask: (id: string) => fetchApi<any>(`/cron-tasks/${id}`, { method: 'DELETE' }),
  runCronTask: (id: string) => fetchApi<any>(`/cron-tasks/${id}/run`, { method: 'POST' }),
  toggleCronTask: (id: string) => fetchApi<any>(`/cron-tasks/${id}/toggle`, { method: 'POST' }),

  // Security, Firewall & SSH Keys
  getFirewallRules: () => fetchApi<any[]>('/firewall'),
  createFirewallRule: (data: any) => fetchApi<any>('/firewall', { method: 'POST', body: JSON.stringify(data) }),
  deleteFirewallRule: (id: string) => fetchApi<any>(`/firewall/${id}`, { method: 'DELETE' }),
  toggleFirewallRule: (id: string) => fetchApi<any>(`/firewall/${id}/toggle`, { method: 'POST' }),
  getBannedIps: () => fetchApi<any[]>('/banned-ips'),
  banIp: (serverId: string, ip: string, jail = 'sshd') => fetchApi<any>('/banned-ips/ban', { method: 'POST', body: JSON.stringify({ serverId, ip, jail }) }),
  unbanIp: (id: string) => fetchApi<any>(`/banned-ips/${id}/unban`, { method: 'POST' }),
  getSSHKeys: () => fetchApi<any[]>('/ssh-keys'),
  createSSHKey: (data: any) => fetchApi<any>('/ssh-keys', { method: 'POST', body: JSON.stringify(data) }),
  deleteSSHKey: (id: string) => fetchApi<any>(`/ssh-keys/${id}`, { method: 'DELETE' }),
  getScriptTemplates: () => fetchApi<any[]>('/scripts'),
  createScriptTemplate: (data: any) => fetchApi<any>('/scripts', { method: 'POST', body: JSON.stringify(data) }),
  deleteScriptTemplate: (id: string) => fetchApi<any>(`/scripts/${id}`, { method: 'DELETE' }),

  // Backups
  getBackupJobs: () => fetchApi<any[]>('/backups'),
  createBackupJob: (data: any) => fetchApi<any>('/backups', { method: 'POST', body: JSON.stringify(data) }),
  deleteBackupJob: (id: string) => fetchApi<any>(`/backups/${id}`, { method: 'DELETE' }),
  runBackupNow: (id: string) => fetchApi<any>(`/backups/${id}/run`, { method: 'POST' }),
  restoreBackup: (id: string) => fetchApi<any>(`/backups/${id}/restore`, { method: 'POST' }),

  // Benchmarks
  getBenchmarks: (serverId?: string) => fetchApi<any[]>(`/benchmarks${serverId ? `?serverId=${serverId}` : ''}`),
  runBenchmark: (serverId: string) => fetchApi<any>('/benchmarks/run', { method: 'POST', body: JSON.stringify({ serverId }) }),

  // Team & RBAC
  getTeamMembers: () => fetchApi<any[]>('/team'),
  createTeamMember: (data: any) => fetchApi<any>('/team', { method: 'POST', body: JSON.stringify(data) }),
  updateTeamMember: (id: string, data: any) => fetchApi<any>(`/team/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTeamMember: (id: string) => fetchApi<any>(`/team/${id}`, { method: 'DELETE' }),

  // API Tokens
  getApiTokens: () => fetchApi<any[]>('/tokens'),
  createApiToken: (data: any) => fetchApi<{ token: any; secretKey: string }>('/tokens', { method: 'POST', body: JSON.stringify(data) }),
  revokeApiToken: (id: string) => fetchApi<any>(`/tokens/${id}`, { method: 'DELETE' }),

  // DNS
  getDnsRecords: (domain?: string) => fetchApi<any[]>(`/dns${domain ? `?domain=${domain}` : ''}`),
  createDnsRecord: (data: any) => fetchApi<any>('/dns', { method: 'POST', body: JSON.stringify(data) }),
  updateDnsRecord: (id: string, data: any) => fetchApi<any>(`/dns/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDnsRecord: (id: string) => fetchApi<any>(`/dns/${id}`, { method: 'DELETE' }),
  toggleDnsProxy: (id: string) => fetchApi<any>(`/dns/${id}/toggle-proxy`, { method: 'POST' }),

  // Audit Logs
  getAuditLogs: (category?: string, user?: string, limit = 100) => fetchApi<any[]>(`/audit-logs?limit=${limit}${category ? `&category=${category}` : ''}${user ? `&user=${user}` : ''}`),

  // Marketplace
  deployAppTemplate: (data: any) => fetchApi<any>('/marketplace/deploy', { method: 'POST', body: JSON.stringify(data) }),

  // Global System Settings & Preferences
  getSettings: () => fetchApi<any>('/settings'),
  updateSettings: (data: any) => fetchApi<any>('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  testSmtp: (data: any) => fetchApi<any>('/settings/test-smtp', { method: 'POST', body: JSON.stringify(data) }),
  testTelegram: (data: any) => fetchApi<any>('/settings/test-telegram', { method: 'POST', body: JSON.stringify(data) }),
  pruneLogs: (days = 90) => fetchApi<any>('/settings/prune-logs', { method: 'POST', body: JSON.stringify({ days }) }),
  exportFleet: () => fetchApi<any>('/settings/export-fleet'),
  importFleet: (fleet: any) => fetchApi<any>('/settings/import-fleet', { method: 'POST', body: JSON.stringify({ fleet }) }),

  // 2FA Two-Factor Authentication
  setup2FA: () => fetchApi<any>('/auth/2fa/setup', { method: 'POST' }),
  verify2FA: (token: string) => fetchApi<{ success: boolean; message: string }>('/auth/2fa/verify', { method: 'POST', body: JSON.stringify({ token }) }),
  disable2FA: (password?: string) => fetchApi<{ success: boolean; message: string }>('/auth/2fa/disable', { method: 'POST', body: JSON.stringify({ password }) }),

  // 🤖 AI DevOps Engine
  getAiConfig: () => fetchApi<{ success: boolean; data: any }>('/ai/config'),
  updateAiConfig: (data: any) => fetchApi<{ success: boolean; message: string }>('/ai/config', { method: 'PUT', body: JSON.stringify(data) }),
  testAiConnection: (data: any) => fetchApi<{ success: boolean; message: string }>('/ai/test-connection', { method: 'POST', body: JSON.stringify(data) }),
  diagnoseLog: (log: string, context = 'deploy') => fetchApi<{ success: boolean; source?: string; data: any }>('/ai/diagnose', { method: 'POST', body: JSON.stringify({ log, context }) }),

  // 📊 Live Process Explorer
  getProcesses: (serverId: string) => fetchApi<{ success: boolean; serverName: string; totalProcesses: number; data: any[] }>(`/servers/${serverId}/processes`),
  killProcess: (serverId: string, pid: number, signal = '15') => fetchApi<{ success: boolean; message: string }>(`/servers/${serverId}/processes/kill`, { method: 'POST', body: JSON.stringify({ pid, signal }) }),

  // 1-Click Rollback
  rollbackProject: (projectId: string, targetCommit?: string, deploymentId?: string) => fetchApi<any>(`/deploy/projects/${projectId}/rollback`, { method: 'POST', body: JSON.stringify({ targetCommit, deploymentId }) }),

  // Webhooks Test
  testDiscordWebhook: (webhookUrl: string) => fetchApi<any>('/settings/test-discord', { method: 'POST', body: JSON.stringify({ webhookUrl }) }),
  testSlackWebhook: (webhookUrl: string) => fetchApi<any>('/settings/test-slack', { method: 'POST', body: JSON.stringify({ webhookUrl }) }),

  // Notifications Center
  getNotifications: () => fetchApi<any[]>('/notifications'),
  markNotificationRead: (id: string) => fetchApi<any>(`/notifications/${id}/read`, { method: 'POST' }),
  clearNotifications: () => fetchApi<any>('/notifications', { method: 'DELETE' })
};
