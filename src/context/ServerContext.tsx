import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import confetti from 'canvas-confetti';
import {
  Server,
  DockerContainer,
  AppProject,
  DeploymentHistory,
  FirewallRule,
  BannedIp,
  SSHKey,
  BackupJob,
  ScriptTemplate,
  ActivityLog,
  CurrentUser,
  UserRole,
  ProxyHost,
  RemoteFileItem,
  DatabaseTable,
  RedisKeyItem,
  UptimeProbe,
  CronTask,
  AlertChannel,
  AppTemplate,
  DnsRecord,
  BenchmarkResult,
  TeamMember,
  ApiToken,
  DocArticle,
  SystemSettings,
  NotificationItem
} from '@/types';
import {
  initialUser,
  clientUser,
  defaultScriptTemplates,
  initialAppTemplates,
  initialDocArticles,
  generateToken
} from '@/lib/utils';
import { api } from '@/lib/api';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  duration?: number;
}

export interface ScriptExecutionResult {
  serverId: string;
  serverName: string;
  serverIp: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  output: string[];
  exitCode?: number;
  durationMs?: number;
}

interface ServerContextType {
  // State
  servers: Server[];
  containers: DockerContainer[];
  projects: AppProject[];
  deployments: DeploymentHistory[];
  firewallRules: FirewallRule[];
  bannedIps: BannedIp[];
  sshKeys: SSHKey[];
  backupJobs: BackupJob[];
  scriptTemplates: ScriptTemplate[];
  activityLogs: ActivityLog[];
  currentUser: CurrentUser;
  toasts: ToastMessage[];
  selectedServer: Server | null;
  activeTerminalServer: Server | null;
  activeLiveDeployProject: AppProject | null;
  activeLiveDeployHistory: DeploymentHistory | null;

  // Advanced States
  proxyHosts: ProxyHost[];
  remoteFiles: RemoteFileItem[];
  currentRemotePath: string;
  databaseTables: DatabaseTable[];
  redisKeys: RedisKeyItem[];
  uptimeProbes: UptimeProbe[];
  cronTasks: CronTask[];
  alertChannels: AlertChannel[];
  activeExecContainer: DockerContainer | null;
  appTemplates: AppTemplate[];
  dnsRecords: DnsRecord[];
  benchmarkResults: BenchmarkResult[];
  teamMembers: TeamMember[];
  apiTokens: ApiToken[];
  docArticles: DocArticle[];
  systemSettings: SystemSettings | null;
  notifications: NotificationItem[];
  isLoading: boolean;

  // Actions
  refreshAllData: () => Promise<void>;
  showToast: (type: ToastMessage['type'], title: string, message?: string) => void;
  removeToast: (id: string) => void;
  switchUserRole: (role: UserRole) => void;
  setSelectedServer: (server: Server | null) => void;
  setActiveTerminalServer: (server: Server | null) => void;
  setActiveLiveDeploy: (project: AppProject | null, history: DeploymentHistory | null) => void;
  setActiveExecContainer: (container: DockerContainer | null) => void;

  // Profile Actions
  updateUserProfile: (data: { name?: string; email?: string; avatarUrl?: string }) => Promise<void>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;

  // Server Actions
  addServer: (server: any) => Promise<void>;
  updateServer: (id: string, updates: Partial<Server>) => Promise<void>;
  deleteServer: (id: string) => Promise<void>;
  rebootServer: (id: string) => Promise<void>;
  shutdownServer: (id: string) => Promise<void>;
  restartService: (serverId: string, serviceName: string) => Promise<void>;
  pingServer: (serverId: string) => Promise<void>;

  // Docker Actions
  syncServerContainers: (serverId: string) => Promise<void>;
  startContainer: (id: string) => Promise<void>;
  stopContainer: (id: string) => Promise<void>;
  restartContainer: (id: string) => Promise<void>;
  rebuildContainer: (id: string) => Promise<void>;
  removeContainer: (id: string) => Promise<void>;
  deployCompose: (serverId: string, appName: string, composeYaml: string, envContent?: string) => Promise<void>;

  // App Deployment / CI/CD Actions
  addProject: (project: any) => Promise<void>;
  updateProject: (id: string, updates: Partial<AppProject>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  triggerDeployment: (projectId: string, triggerSource?: 'webhook' | 'manual' | 'rollback', customCommit?: string, commitMsg?: string) => Promise<DeploymentHistory>;
  saveEnvVariables: (projectId: string, envContent: string, restartAfterSave: boolean) => Promise<void>;
  rollbackDeployment: (projectId: string, commitHash: string) => Promise<void>;

  // Script & Bulk Runner
  runScriptOnServers: (
    targetServerIds: string[],
    command: string,
    scriptName: string,
    onProgress?: (results: ScriptExecutionResult[]) => void
  ) => Promise<ScriptExecutionResult[]>;
  runBulkSystemUpdate: (serverIds: string[]) => Promise<ScriptExecutionResult[]>;
  addScriptTemplate: (template: any) => Promise<void>;
  deleteScriptTemplate: (id: string) => Promise<void>;

  // Security
  addFirewallRule: (rule: any) => Promise<void>;
  deleteFirewallRule: (id: string) => Promise<void>;
  toggleFirewallRule: (id: string) => Promise<void>;
  unbanIp: (id: string) => Promise<void>;
  banIp: (serverId: string, ip: string, jail: BannedIp['jail']) => Promise<void>;
  addSSHKey: (key: any) => Promise<void>;
  deleteSSHKey: (id: string) => Promise<void>;

  // Backups
  addBackupJob: (job: any) => Promise<void>;
  triggerBackupNow: (id: string) => Promise<void>;
  restoreBackup: (id: string) => Promise<void>;
  deleteBackupJob: (id: string) => Promise<void>;

  // Proxy Hosts & SSL
  addProxyHost: (host: any) => Promise<void>;
  updateProxyHost: (id: string, updates: Partial<ProxyHost>) => Promise<void>;
  deleteProxyHost: (id: string) => Promise<void>;
  requestSSLCertificate: (id: string) => Promise<void>;
  toggleProxyHost: (id: string) => Promise<void>;

  // Remote SFTP Files
  setCurrentRemotePath: (path: string) => void;
  loadRemoteFiles: (serverId: string, path?: string) => Promise<void>;
  saveRemoteFile: (filePath: string, content: string) => Promise<void>;
  createRemoteFile: (name: string, isDir: boolean, content?: string) => Promise<void>;
  deleteRemoteFile: (id: string) => Promise<void>;

  // Database & Redis
  runSqlQuery: (query: string, dbType?: string, dbName?: string) => Promise<{ columns: string[]; rows: any[][]; durationMs: number }>;
  triggerDatabaseDump: (tableName?: string, dbType?: string) => Promise<void>;
  loadRedisKeys: (serverId?: string) => Promise<void>;
  deleteRedisKey: (key: string) => Promise<void>;
  flushRedisCache: () => Promise<void>;

  // Uptime Probes & Alerts
  addUptimeProbe: (probe: any) => Promise<void>;
  deleteUptimeProbe: (id: string) => Promise<void>;
  checkUptimeProbeNow: (id: string) => Promise<void>;
  addAlertChannel: (channel: any) => Promise<void>;
  deleteAlertChannel: (id: string) => Promise<void>;
  testAlertNotification: (channelId: string) => Promise<void>;

  // Cron Jobs
  addCronTask: (task: any) => Promise<void>;
  updateCronTask: (id: string, updates: any) => Promise<void>;
  deleteCronTask: (id: string) => Promise<void>;
  toggleCronTask: (id: string) => Promise<void>;
  runCronTaskNow: (id: string) => Promise<void>;

  // Marketplace & DNS
  deployAppTemplate: (params: {
    templateId: string;
    serverId: string;
    appName: string;
    domain?: string;
    port: number;
    envContent?: string;
    enableSsl: boolean;
    composeYaml?: string;
  }) => Promise<void>;
  addDnsRecord: (record: any) => Promise<void>;
  deleteDnsRecord: (id: string) => Promise<void>;
  toggleDnsProxy: (id: string) => Promise<void>;
  quickPointDomainToServer: (domain: string, name: string, serverIp: string) => Promise<void>;

  // Benchmark Actions
  runServerBenchmark: (serverId: string, onProgress?: (step: string) => void) => Promise<BenchmarkResult>;

  // Team & API Tokens
  addTeamMember: (member: any) => Promise<void>;
  updateTeamMember: (id: string, updates: Partial<TeamMember>) => Promise<void>;
  deleteTeamMember: (id: string) => Promise<void>;
  generateApiToken: (name: string, role: ApiToken['role'], expiresDays: number, permissions: string[]) => Promise<{ token: ApiToken; secretKey: string }>;
  revokeApiToken: (id: string) => Promise<void>;

  // System Settings & Notifications Actions
  updateSystemSettings: (data: any) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;
}

const ServerContext = createContext<ServerContextType | undefined>(undefined);

export const ServerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [servers, setServers] = useState<Server[]>([]);
  const [containers, setContainers] = useState<DockerContainer[]>([]);
  const [projects, setProjects] = useState<AppProject[]>([]);
  const [deployments, setDeployments] = useState<DeploymentHistory[]>([]);
  const [firewallRules, setFirewallRules] = useState<FirewallRule[]>([]);
  const [bannedIps, setBannedIps] = useState<BannedIp[]>([]);
  const [sshKeys, setSSHKeys] = useState<SSHKey[]>([]);
  const [backupJobs, setBackupJobs] = useState<BackupJob[]>([]);
  const [scriptTemplates, setScriptTemplates] = useState<ScriptTemplate[]>(defaultScriptTemplates);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const [proxyHosts, setProxyHosts] = useState<ProxyHost[]>([]);
  const [remoteFiles, setRemoteFiles] = useState<RemoteFileItem[]>([]);
  const [currentRemotePath, setCurrentRemotePath] = useState<string>('/var/www');
  const [databaseTables] = useState<DatabaseTable[]>([]);
  const [redisKeys, setRedisKeys] = useState<RedisKeyItem[]>([]);
  const [uptimeProbes, setUptimeProbes] = useState<UptimeProbe[]>([]);
  const [cronTasks, setCronTasks] = useState<CronTask[]>([]);
  const [alertChannels, setAlertChannels] = useState<AlertChannel[]>([]);

  const [appTemplates] = useState<AppTemplate[]>(initialAppTemplates);
  const [dnsRecords, setDnsRecords] = useState<DnsRecord[]>([]);
  const [benchmarkResults, setBenchmarkResults] = useState<BenchmarkResult[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [apiTokens, setApiTokens] = useState<ApiToken[]>([]);
  const [docArticles] = useState<DocArticle[]>(initialDocArticles);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif_welcome',
      title: 'VortexOps Control Daemon Siap',
      message: 'Sistem control plane telah aktif dan terhubung ke database produksi SQLite.',
      type: 'success',
      category: 'system',
      read: false,
      createdAt: new Date().toISOString()
    }
  ]);

  const [currentUser, setCurrentUser] = useState<CurrentUser>(initialUser);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const [activeTerminalServer, setActiveTerminalServer] = useState<Server | null>(null);
  const [activeLiveDeployProject, setActiveLiveDeployProject] = useState<AppProject | null>(null);
  const [activeLiveDeployHistory, setActiveLiveDeployHistory] = useState<DeploymentHistory | null>(null);
  const [activeExecContainer, setActiveExecContainer] = useState<DockerContainer | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Toast Helper
  const showToast = useCallback((type: ToastMessage['type'], title: string, message?: string) => {
    const id = generateToken(8);
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Fetch all initial data from Real Backend Daemon
  const refreshAllData = useCallback(async () => {
    try {
      const [
        fetchedServers,
        fetchedContainers,
        fetchedProjects,
        fetchedDeployments,
        fetchedProxyHosts,
        fetchedUptimeProbes,
        fetchedAlertChannels,
        fetchedCronTasks,
        fetchedFirewall,
        fetchedBans,
        fetchedKeys,
        fetchedScripts,
        fetchedBackups,
        fetchedBenchmarks,
        fetchedTeam,
        fetchedTokens,
        fetchedDns,
        fetchedLogs,
        fetchedSettings,
        fetchedNotifications
      ] = await Promise.all([
        api.getServers().catch(() => []),
        api.getContainers().catch(() => []),
        api.getProjects().catch(() => []),
        api.getDeployments().catch(() => []),
        api.getProxyHosts().catch(() => []),
        api.getUptimeProbes().catch(() => []),
        api.getAlertChannels().catch(() => []),
        api.getCronTasks().catch(() => []),
        api.getFirewallRules().catch(() => []),
        api.getBannedIps().catch(() => []),
        api.getSSHKeys().catch(() => []),
        api.getScriptTemplates().catch(() => []),
        api.getBackupJobs().catch(() => []),
        api.getBenchmarks().catch(() => []),
        api.getTeamMembers().catch(() => []),
        api.getApiTokens().catch(() => []),
        api.getDnsRecords().catch(() => []),
        api.getAuditLogs().catch(() => []),
        api.getSettings().catch(() => null),
        api.getNotifications().catch(() => [])
      ]);

      setServers(fetchedServers);
      setContainers(fetchedContainers);
      setProjects(fetchedProjects);
      setDeployments(fetchedDeployments);
      setProxyHosts(fetchedProxyHosts);
      setUptimeProbes(fetchedUptimeProbes);
      setAlertChannels(fetchedAlertChannels);
      setCronTasks(fetchedCronTasks);
      setFirewallRules(fetchedFirewall);
      setBannedIps(fetchedBans);
      setSSHKeys(fetchedKeys);
      if (fetchedScripts.length > 0) setScriptTemplates(fetchedScripts);
      setBackupJobs(fetchedBackups);
      setBenchmarkResults(fetchedBenchmarks);
      setTeamMembers(fetchedTeam);
      setApiTokens(fetchedTokens);
      setDnsRecords(fetchedDns);
      setActivityLogs(fetchedLogs);
      if (fetchedSettings) setSystemSettings(fetchedSettings);
      if (fetchedNotifications && fetchedNotifications.length > 0) setNotifications(fetchedNotifications);
    } catch (err) {
      console.error('Failed to load full platform data from backend:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  // Periodic polling for fleet updates (every 30s)
  useEffect(() => {
    const interval = setInterval(() => {
      api.getServers().then(res => setServers(res)).catch(() => {});
      api.getUptimeProbes().then(res => setUptimeProbes(res)).catch(() => {});
      api.getContainers().then(res => setContainers(res)).catch(() => {});
      api.getNotifications().then(res => res.length > 0 && setNotifications(res)).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Switch role helper
  const switchUserRole = (role: UserRole) => {
    if (role === 'client') {
      setCurrentUser(clientUser);
      showToast('info', 'Switched to Client View', 'Mode dibatasi untuk melihat server dan project milik klien.');
    } else {
      setCurrentUser({ ...initialUser, role });
      showToast('info', `Switched to ${role.toUpperCase()}`, 'Hak akses penuh diberikan.');
    }
  };

  const updateUserProfile = async (data: { name?: string; email?: string; avatarUrl?: string }) => {
    try {
      const updated = await api.updateProfile(data);
      setCurrentUser(prev => ({ ...prev, ...updated }));
      showToast('success', 'Profil Berhasil Diperbarui!');
    } catch (err: any) {
      showToast('error', 'Gagal Memperbarui Profil', err.message);
      throw err;
    }
  };

  const changeUserPassword = async (currentPassword: string, newPassword: string) => {
    try {
      await api.changePassword(currentPassword, newPassword);
      showToast('success', 'Password Master Berhasil Diubah!');
    } catch (err: any) {
      showToast('error', 'Gagal Mengubah Password', err.message);
      throw err;
    }
  };

  const setActiveLiveDeploy = (project: AppProject | null, history: DeploymentHistory | null) => {
    setActiveLiveDeployProject(project);
    setActiveLiveDeployHistory(history);
  };

  // --- SERVER ACTIONS ---
  const addServer = async (serverData: any) => {
    try {
      showToast('info', 'Mendaftarkan Server Node...', 'Menghubungkan SSH dan membaca spesifikasi hardware...');
      const created = await api.createServer(serverData);
      setServers(prev => [created, ...prev]);
      showToast('success', 'Server Berhasil Ditambahkan', `${created.name} (${created.ip}) siap dikelola.`);
      refreshAllData();
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Server', err.message);
      throw err;
    }
  };

  const updateServer = async (id: string, updates: Partial<Server>) => {
    try {
      const updated = await api.updateServer(id, updates);
      setServers(prev => prev.map(s => s.id === id ? { ...s, ...updated } : s));
      showToast('success', 'Server Diperbarui');
    } catch (err: any) {
      showToast('error', 'Gagal Memperbarui Server', err.message);
    }
  };

  const deleteServer = async (id: string) => {
    try {
      await api.deleteServer(id);
      setServers(prev => prev.filter(s => s.id !== id));
      showToast('info', 'Server Dihapus', `Server telah dihapus dari control plane.`);
      refreshAllData();
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Server', err.message);
    }
  };

  const rebootServer = async (id: string) => {
    try {
      const srv = servers.find(s => s.id === id);
      showToast('warning', `Memulai Reboot: ${srv?.name || id}`, 'Mengirim sinyal reboot via SSH...');
      await api.rebootServer(id);
      showToast('success', `Reboot Berhasil`, `Sinyal reboot terkirim ke ${srv?.name}.`);
      refreshAllData();
    } catch (err: any) {
      showToast('error', 'Gagal Reboot Server', err.message);
    }
  };

  const shutdownServer = async (id: string) => {
    try {
      const srv = servers.find(s => s.id === id);
      await api.shutdownServer(id);
      setServers(prev => prev.map(s => s.id === id ? { ...s, status: 'offline' } : s));
      showToast('error', `Server ${srv?.name || id} Dimatikan`);
    } catch (err: any) {
      showToast('error', 'Gagal Mematikan Server', err.message);
    }
  };

  const restartService = async (serverId: string, serviceName: string) => {
    try {
      showToast('info', `Merestart Service ${serviceName}...`);
      await api.restartService(serverId, serviceName);
      showToast('success', `Service ${serviceName} Berhasil Direstart!`);
    } catch (err: any) {
      showToast('error', `Gagal Restart Service ${serviceName}`, err.message);
    }
  };

  const pingServer = async (serverId: string) => {
    try {
      const result = await api.pingServer(serverId);
      if (result.success) {
        showToast('success', 'Ping Succeeded', `Latency: ${result.latencyMs}ms (${result.specs?.os || 'Online'})`);
        setServers(prev => prev.map(s => s.id === serverId ? { ...s, pingMs: result.latencyMs, status: 'online' } : s));
      } else {
        showToast('error', 'Ping Failed', result.message);
      }
    } catch (err: any) {
      showToast('error', 'Ping Error', err.message);
    }
  };

  // --- DOCKER ACTIONS ---
  const syncServerContainers = async (serverId: string) => {
    try {
      showToast('info', 'Mensinkronisasi Container Docker...', 'Menjalankan docker ps di remote VPS...');
      const res = await api.syncContainers(serverId);
      showToast('success', 'Container Sinkron', res.message);
      const allContainers = await api.getContainers();
      setContainers(allContainers);
    } catch (err: any) {
      showToast('error', 'Gagal Sinkron Container', err.message);
    }
  };

  const startContainer = async (id: string) => {
    try {
      const updated = await api.startContainer(id);
      setContainers(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
      showToast('success', `Container ${updated.name} Dijalankan`);
    } catch (err: any) {
      showToast('error', 'Gagal Menjalankan Container', err.message);
    }
  };

  const stopContainer = async (id: string) => {
    try {
      const updated = await api.stopContainer(id);
      setContainers(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
      showToast('info', `Container ${updated.name} Dihentikan`);
    } catch (err: any) {
      showToast('error', 'Gagal Menghentikan Container', err.message);
    }
  };

  const restartContainer = async (id: string) => {
    try {
      showToast('info', 'Merestart Container...');
      const updated = await api.restartContainer(id);
      setContainers(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
      showToast('success', `Container ${updated.name} Berhasil Direstart!`);
    } catch (err: any) {
      showToast('error', 'Gagal Restart Container', err.message);
    }
  };

  const rebuildContainer = async (id: string) => {
    try {
      showToast('warning', 'Rebuilding Container Image & Service...');
      const updated = await api.rebuildContainer(id);
      setContainers(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
      showToast('success', `Container Selesai Direbuild!`);
    } catch (err: any) {
      showToast('error', 'Gagal Rebuild Container', err.message);
    }
  };

  const removeContainer = async (id: string) => {
    try {
      await api.removeContainer(id);
      setContainers(prev => prev.filter(c => c.id !== id));
      showToast('info', 'Container Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Container', err.message);
    }
  };

  const deployCompose = async (serverId: string, appName: string, composeYaml: string, envContent?: string) => {
    try {
      showToast('info', `Mendeploy Compose Stack: ${appName}...`);
      const created = await api.deployCompose(serverId, appName, composeYaml, envContent);
      setContainers(prev => [created, ...prev]);
      showToast('success', `Stack ${appName} Berhasil Dideploy!`);
    } catch (err: any) {
      showToast('error', 'Gagal Deploy Compose', err.message);
    }
  };

  // --- CI/CD & DEPLOY ACTIONS ---
  const addProject = async (projectData: any) => {
    try {
      const created = await api.createProject(projectData);
      setProjects(prev => [created, ...prev]);
      showToast('success', 'Project CI/CD Dibuat!', 'Webhook URL & HMAC Secret siap digunakan.');
      refreshAllData();
    } catch (err: any) {
      showToast('error', 'Gagal Membuat Project', err.message);
      throw err;
    }
  };

  const updateProject = async (id: string, updates: Partial<AppProject>) => {
    try {
      const updated = await api.updateProject(id, updates);
      setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
      showToast('success', 'Project Diperbarui');
    } catch (err: any) {
      showToast('error', 'Gagal Memperbarui Project', err.message);
    }
  };

  const deleteProject = async (id: string) => {
    try {
      await api.deleteProject(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      showToast('info', 'Project Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Project', err.message);
    }
  };

  const triggerDeployment = async (
    projectId: string,
    triggerSource: 'webhook' | 'manual' | 'rollback' = 'manual',
    customCommit?: string,
    commitMsg?: string
  ): Promise<DeploymentHistory> => {
    const prj = projects.find(p => p.id === projectId);
    showToast('info', `Memulai Deployment Pipeline: ${prj?.name || ''}...`);

    try {
      const history = await api.triggerDeploy(projectId, triggerSource, customCommit, commitMsg);
      setDeployments(prev => [history, ...prev]);
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, lastDeployStatus: history.status, lastDeployedAt: new Date().toISOString() } : p));
      setActiveLiveDeploy(prj || null, history);

      if (history.status === 'success') {
        showToast('success', `🚀 ${history.projectName} Berhasil Dideploy!`);
        try { confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } }); } catch {}
      } else {
        showToast('error', `Deployment ${history.projectName} Gagal!`, 'Periksa rincian log terminal.');
      }

      return history;
    } catch (err: any) {
      showToast('error', 'Deployment Error', err.message);
      throw err;
    }
  };

  const rollbackDeployment = async (projectId: string, commitHash: string) => {
    showToast('warning', 'Memulai Rollback...', `Mengembalikan ke commit #${commitHash}`);
    await triggerDeployment(projectId, 'rollback', commitHash, `Rollback to commit #${commitHash}`);
  };

  const saveEnvVariables = async (projectId: string, envContent: string, restartAfterSave: boolean) => {
    try {
      await api.saveEnvVariables(projectId, envContent, restartAfterSave);
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, envVariables: envContent } : p));
      showToast('success', 'File .env Berhasil Disimpan & Sinkron!');
    } catch (err: any) {
      showToast('error', 'Gagal Menyimpan .env', err.message);
    }
  };

  // --- SCRIPT RUNNER ---
  const runScriptOnServers = async (
    targetServerIds: string[],
    command: string,
    scriptName: string,
    onProgress?: (results: ScriptExecutionResult[]) => void
  ): Promise<ScriptExecutionResult[]> => {
    try {
      showToast('info', `Eksekusi Skrip: ${scriptName}`, `Menjalankan pada ${targetServerIds.length} server node...`);
      const res = await api.runBulkScript(targetServerIds, command, scriptName);
      if (onProgress) onProgress(res.results);
      showToast('success', `Skrip Selesai Dieksekusi`);
      refreshAllData();
      return res.results;
    } catch (err: any) {
      showToast('error', 'Eksekusi Skrip Gagal', err.message);
      return [];
    }
  };

  const runBulkSystemUpdate = async (serverIds: string[]) => {
    return runScriptOnServers(serverIds, 'sudo apt-get update && sudo apt-get upgrade -y', 'Bulk System Upgrade');
  };

  const addScriptTemplate = async (templateData: any) => {
    try {
      const created = await api.createScriptTemplate(templateData);
      setScriptTemplates(prev => [created, ...prev]);
      showToast('success', 'Script Template Disimpan!');
    } catch (err: any) {
      showToast('error', 'Gagal Menyimpan Skrip', err.message);
    }
  };

  const deleteScriptTemplate = async (id: string) => {
    try {
      await api.deleteScriptTemplate(id);
      setScriptTemplates(prev => prev.filter(s => s.id !== id));
      showToast('info', 'Script Template Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Skrip', err.message);
    }
  };

  // --- SECURITY & FIREWALL ---
  const addFirewallRule = async (ruleData: any) => {
    try {
      const created = await api.createFirewallRule(ruleData);
      setFirewallRules(prev => [created, ...prev]);
      showToast('success', 'Firewall Rule Ditambahkan', `Port ${ruleData.port} (${ruleData.action}) aktif.`);
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Rule Firewall', err.message);
    }
  };

  const deleteFirewallRule = async (id: string) => {
    try {
      await api.deleteFirewallRule(id);
      setFirewallRules(prev => prev.filter(r => r.id !== id));
      showToast('info', 'Firewall Rule Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Rule', err.message);
    }
  };

  const toggleFirewallRule = async (id: string) => {
    try {
      const updated = await api.toggleFirewallRule(id);
      setFirewallRules(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r));
      showToast('info', 'Status Rule Firewall Diubah');
    } catch (err: any) {
      showToast('error', 'Gagal Mengubah Rule', err.message);
    }
  };

  const banIp = async (serverId: string, ip: string, jail: BannedIp['jail']) => {
    try {
      const created = await api.banIp(serverId, ip, jail);
      setBannedIps(prev => [created, ...prev]);
      showToast('warning', `IP ${ip} Berhasil Diblokir (Banned)!`);
    } catch (err: any) {
      showToast('error', 'Gagal Memblokir IP', err.message);
    }
  };

  const unbanIp = async (id: string) => {
    try {
      await api.unbanIp(id);
      setBannedIps(prev => prev.filter(b => b.id !== id));
      showToast('success', `IP Berhasil di-Unban!`);
    } catch (err: any) {
      showToast('error', 'Gagal Unban IP', err.message);
    }
  };

  const addSSHKey = async (keyData: any) => {
    try {
      const res = await api.createSSHKey(keyData);
      setSSHKeys(prev => [res, ...prev]);
      showToast('success', 'SSH Key Berhasil Ditambahkan ke Vault!');
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan SSH Key', err.message);
    }
  };

  const deleteSSHKey = async (id: string) => {
    try {
      await api.deleteSSHKey(id);
      setSSHKeys(prev => prev.filter(k => k.id !== id));
      showToast('info', 'SSH Key Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Key', err.message);
    }
  };

  // --- BACKUP ACTIONS ---
  const addBackupJob = async (jobData: any) => {
    try {
      const created = await api.createBackupJob(jobData);
      setBackupJobs(prev => [created, ...prev]);
      showToast('success', 'Jadwal Backup Dikonfigurasi!');
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Backup Job', err.message);
    }
  };

  const triggerBackupNow = async (id: string) => {
    try {
      showToast('info', 'Memulai Backup Snapshot...');
      const updated = await api.runBackupNow(id);
      setBackupJobs(prev => prev.map(b => b.id === id ? { ...b, ...updated } : b));
      showToast('success', `Backup Selesai! Ukuran: ${updated.lastBackupSize}`);
    } catch (err: any) {
      showToast('error', 'Backup Gagal', err.message);
    }
  };

  const restoreBackup = async (id: string) => {
    try {
      showToast('warning', 'Memulai Restore Backup...');
      await api.restoreBackup(id);
      showToast('success', 'Snapshot Berhasil Di-restore!');
    } catch (err: any) {
      showToast('error', 'Restore Gagal', err.message);
    }
  };

  const deleteBackupJob = async (id: string) => {
    try {
      await api.deleteBackupJob(id);
      setBackupJobs(prev => prev.filter(b => b.id !== id));
      showToast('info', 'Jadwal Backup Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Job', err.message);
    }
  };

  // --- PROXY & SSL ---
  const addProxyHost = async (hostData: any) => {
    try {
      const created = await api.createProxyHost(hostData);
      setProxyHosts(prev => [created, ...prev]);
      showToast('success', `Proxy Host ${created.domain} Dikonfigurasi!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Proxy Host', err.message);
    }
  };

  const updateProxyHost = async (id: string, updates: Partial<ProxyHost>) => {
    try {
      const updated = await api.updateProxyHost(id, updates);
      setProxyHosts(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
      showToast('success', 'Proxy Host Diperbarui');
    } catch (err: any) {
      showToast('error', 'Gagal Memperbarui Host', err.message);
    }
  };

  const deleteProxyHost = async (id: string) => {
    try {
      await api.deleteProxyHost(id);
      setProxyHosts(prev => prev.filter(p => p.id !== id));
      showToast('info', 'Proxy Host Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Host', err.message);
    }
  };

  const requestSSLCertificate = async (id: string) => {
    try {
      showToast('info', "Meminta Sertifikat Let's Encrypt...", "Menjalankan Certbot challenge...");
      const updated = await api.requestSSL(id);
      setProxyHosts(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
      showToast('success', `Sertifikat SSL untuk ${updated.domain} Aktif!`);
    } catch (err: any) {
      showToast('error', 'Gagal Meminta SSL', err.message);
    }
  };

  const toggleProxyHost = async (id: string) => {
    try {
      const updated = await api.toggleProxyHost(id);
      setProxyHosts(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
      showToast('info', 'Status Proxy Host Diubah');
    } catch (err: any) {
      showToast('error', 'Gagal Mengubah Status', err.message);
    }
  };

  // --- REMOTE FILES (SFTP) ---
  const loadRemoteFiles = async (serverId: string, path = '/var/www') => {
    try {
      const res = await api.listFiles(serverId, path);
      setCurrentRemotePath(res.path);
      setRemoteFiles(res.files);
    } catch (err: any) {
      showToast('error', 'Gagal Memuat Folder Remote', err.message);
    }
  };

  const saveRemoteFile = async (filePath: string, content: string) => {
    try {
      const targetServerId = selectedServer?.id || servers[0]?.id;
      if (!targetServerId) throw new Error('Tidak ada server yang dipilih.');
      await api.saveFile(targetServerId, filePath, content);
      showToast('success', `File ${filePath} Tersimpan via SFTP!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menyimpan File', err.message);
    }
  };

  const createRemoteFile = async (name: string, isDir: boolean, content = '') => {
    try {
      const targetServerId = selectedServer?.id || servers[0]?.id;
      if (!targetServerId) throw new Error('Tidak ada server yang dipilih.');
      const newPath = currentRemotePath === '/' ? `/${name}` : `${currentRemotePath}/${name}`;
      await api.createFileOrDir(targetServerId, newPath, isDir, content);
      showToast('success', `${isDir ? 'Folder' : 'File'} ${name} Berhasil Dibuat!`);
      loadRemoteFiles(targetServerId, currentRemotePath);
    } catch (err: any) {
      showToast('error', 'Gagal Membuat File/Folder', err.message);
    }
  };

  const deleteRemoteFile = async (id: string) => {
    try {
      const file = remoteFiles.find(f => f.id === id);
      const targetServerId = selectedServer?.id || servers[0]?.id;
      if (!file || !targetServerId) return;
      await api.deleteFileOrDir(targetServerId, file.path);
      setRemoteFiles(prev => prev.filter(f => f.id !== id));
      showToast('info', `Item ${file.name} Dihapus`);
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus File', err.message);
    }
  };

  // --- DATABASE & REDIS ---
  const runSqlQuery = async (query: string, dbType = 'mysql', dbName = 'vortex_db') => {
    const targetServerId = selectedServer?.id || servers[0]?.id || '';
    return api.runSqlQuery(targetServerId, query, dbType, dbName);
  };

  const triggerDatabaseDump = async (tableName?: string, dbType = 'mysql') => {
    try {
      showToast('info', 'Mengunduh Dump Database...');
      const targetServerId = selectedServer?.id || servers[0]?.id || '';
      window.open(`/api/database/dump?serverId=${targetServerId}&tableName=${tableName || ''}&dbType=${dbType}`, '_blank');
      showToast('success', 'Database Dump Berhasil Diinisiasi!');
    } catch (err: any) {
      showToast('error', 'Gagal Dump Database', err.message);
    }
  };

  const loadRedisKeys = async (serverId?: string) => {
    try {
      const targetServerId = serverId || selectedServer?.id || servers[0]?.id || '';
      const keys = await api.getRedisKeys(targetServerId);
      setRedisKeys(keys);
    } catch (err: any) {
      console.warn('Could not load Redis keys:', err.message);
    }
  };

  const deleteRedisKey = async (key: string) => {
    try {
      const targetServerId = selectedServer?.id || servers[0]?.id || '';
      await api.deleteRedisKey(targetServerId, key);
      setRedisKeys(prev => prev.filter(k => k.key !== key));
      showToast('info', `Key Redis "${key}" Dihapus`);
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Key Redis', err.message);
    }
  };

  const flushRedisCache = async () => {
    try {
      const targetServerId = selectedServer?.id || servers[0]?.id || '';
      await api.flushRedisCache(targetServerId);
      setRedisKeys([]);
      showToast('success', 'Redis Cache Berhasil Dikosongkan (FLUSHALL)!');
    } catch (err: any) {
      showToast('error', 'Gagal Mengosongkan Redis', err.message);
    }
  };

  // --- UPTIME PROBES & ALERTS ---
  const addUptimeProbe = async (probeData: any) => {
    try {
      const created = await api.createUptimeProbe(probeData);
      setUptimeProbes(prev => [created, ...prev]);
      showToast('success', `Probe Uptime untuk ${created.name} Didaftarkan!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Probe', err.message);
    }
  };

  const deleteUptimeProbe = async (id: string) => {
    try {
      await api.deleteUptimeProbe(id);
      setUptimeProbes(prev => prev.filter(p => p.id !== id));
      showToast('info', 'Uptime Probe Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Probe', err.message);
    }
  };

  const checkUptimeProbeNow = async (id: string) => {
    try {
      const updated = await api.pingProbe(id);
      setUptimeProbes(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
      showToast('success', `Probe ${updated.name}: ${updated.status.toUpperCase()} (${updated.responseTimeMs}ms)`);
    } catch (err: any) {
      showToast('error', 'Ping Probe Gagal', err.message);
    }
  };

  const addAlertChannel = async (channelData: any) => {
    try {
      const created = await api.createAlertChannel(channelData);
      setAlertChannels(prev => [created, ...prev]);
      showToast('success', `Kanal Notifikasi ${created.name} Terhubung!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Kanal Notifikasi', err.message);
    }
  };

  const deleteAlertChannel = async (id: string) => {
    try {
      await api.deleteAlertChannel(id);
      setAlertChannels(prev => prev.filter(c => c.id !== id));
      showToast('info', 'Kanal Notifikasi Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Kanal', err.message);
    }
  };

  const testAlertNotification = async (channelId: string) => {
    try {
      showToast('info', 'Mengirim Notifikasi Uji Coba...');
      await api.testAlertNotification(channelId);
      showToast('success', 'Test Notifikasi Berhasil Terkirim!');
    } catch (err: any) {
      showToast('error', 'Gagal Mengirim Notifikasi', err.message);
    }
  };

  // --- CRON TASKS ---
  const addCronTask = async (taskData: any) => {
    try {
      const created = await api.createCronTask(taskData);
      setCronTasks(prev => [created, ...prev]);
      showToast('success', `Cron Job "${created.name}" Didaftarkan!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Cron Task', err.message);
    }
  };

  const updateCronTask = async (id: string, updates: any) => {
    try {
      const updated = await api.updateCronTask(id, updates);
      setCronTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
      showToast('success', 'Cron Task Diperbarui');
    } catch (err: any) {
      showToast('error', 'Gagal Memperbarui Cron Task', err.message);
    }
  };

  const deleteCronTask = async (id: string) => {
    try {
      await api.deleteCronTask(id);
      setCronTasks(prev => prev.filter(t => t.id !== id));
      showToast('info', 'Cron Job Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Cron Task', err.message);
    }
  };

  const toggleCronTask = async (id: string) => {
    try {
      const updated = await api.toggleCronTask(id);
      setCronTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
      showToast('info', 'Status Cron Job Diubah');
    } catch (err: any) {
      showToast('error', 'Gagal Mengubah Status', err.message);
    }
  };

  const runCronTaskNow = async (id: string) => {
    try {
      showToast('info', 'Menjalankan Cron Job via SSH...');
      const updated = await api.runCronTask(id);
      setCronTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
      showToast('success', `Cron Job Selesai Dieksekusi!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menjalankan Cron Job', err.message);
    }
  };

  // --- 1-CLICK MARKETPLACE & DNS ---
  const deployAppTemplate = async (params: {
    templateId: string;
    serverId: string;
    appName: string;
    domain?: string;
    port: number;
    envContent?: string;
    enableSsl: boolean;
    composeYaml?: string;
  }) => {
    try {
      showToast('info', `Mendeploy Template App: ${params.appName}...`, 'Menjalankan compose di remote host...');
      const res = await api.deployAppTemplate(params);
      if (res.container) {
        setContainers(prev => [res.container, ...prev]);
      }
      if (res.proxyHost) {
        setProxyHosts(prev => [res.proxyHost, ...prev]);
      }
      showToast('success', `🚀 ${params.appName} Berhasil Dideploy!`);
      try { confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } }); } catch {}
      refreshAllData();
    } catch (err: any) {
      showToast('error', 'Deploy Template Gagal', err.message);
    }
  };

  const addDnsRecord = async (recordData: any) => {
    try {
      const created = await api.createDnsRecord(recordData);
      setDnsRecords(prev => [created, ...prev]);
      showToast('success', `DNS Record Dibuat!`);
    } catch (err: any) {
      showToast('error', 'Gagal Membuat DNS Record', err.message);
    }
  };

  const deleteDnsRecord = async (id: string) => {
    try {
      await api.deleteDnsRecord(id);
      setDnsRecords(prev => prev.filter(d => d.id !== id));
      showToast('info', 'DNS Record Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus DNS Record', err.message);
    }
  };

  const toggleDnsProxy = async (id: string) => {
    try {
      const updated = await api.toggleDnsProxy(id);
      setDnsRecords(prev => prev.map(d => d.id === id ? { ...d, ...updated } : d));
      showToast('info', 'Status Proxy Cloudflare Diubah');
    } catch (err: any) {
      showToast('error', 'Gagal Mengubah Status Proxy', err.message);
    }
  };

  const quickPointDomainToServer = async (domain: string, name: string, serverIp: string) => {
    await addDnsRecord({
      domain,
      type: 'A',
      name: name || '@',
      content: serverIp,
      ttl: 1,
      proxied: true
    });
  };

  // --- BENCHMARK ACTIONS ---
  const runServerBenchmark = async (serverId: string, onProgress?: (step: string) => void): Promise<BenchmarkResult> => {
    try {
      const srv = servers.find(s => s.id === serverId);
      showToast('info', `Memulai Benchmark: ${srv?.name || ''}...`);

      if (onProgress) onProgress('1/4: Mengukur performa CPU Single/Multi Core (Sysbench)...');
      await new Promise(r => setTimeout(r, 600));

      if (onProgress) onProgress('2/4: Menguji Kecepatan Disk I/O & IOPS (FIO / DD)...');
      await new Promise(r => setTimeout(r, 600));

      if (onProgress) onProgress('3/4: Mengukur Throughput Jaringan & Latensi...');
      const result = await api.runBenchmark(serverId);

      if (onProgress) onProgress('4/4: Mengalkulasi Skor VortexScore & Menyimpan Laporan...');
      setBenchmarkResults(prev => [result, ...prev]);

      showToast('success', `Benchmark Selesai! Skor: ${result.overallScore}/100`);
      try { confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } }); } catch {}

      return result;
    } catch (err: any) {
      showToast('error', 'Benchmark Gagal', err.message);
      throw err;
    }
  };

  // --- TEAM & API TOKENS ---
  const addTeamMember = async (memberData: any) => {
    try {
      const created = await api.createTeamMember(memberData);
      setTeamMembers(prev => [created, ...prev]);
      showToast('success', `Anggota Tim ${created.name} Ditambahkan!`);
    } catch (err: any) {
      showToast('error', 'Gagal Menambahkan Anggota Tim', err.message);
    }
  };

  const updateTeamMember = async (id: string, updates: Partial<TeamMember>) => {
    try {
      const updated = await api.updateTeamMember(id, updates);
      setTeamMembers(prev => prev.map(m => m.id === id ? { ...m, ...updated } : m));
      showToast('success', 'Data Anggota Tim Diperbarui');
    } catch (err: any) {
      showToast('error', 'Gagal Memperbarui Anggota Tim', err.message);
    }
  };

  const deleteTeamMember = async (id: string) => {
    try {
      await api.deleteTeamMember(id);
      setTeamMembers(prev => prev.filter(m => m.id !== id));
      showToast('info', 'Anggota Tim Dihapus');
    } catch (err: any) {
      showToast('error', 'Gagal Menghapus Anggota Tim', err.message);
    }
  };

  const generateApiToken = async (name: string, role: ApiToken['role'], expiresDays: number, permissions: string[]) => {
    try {
      const res = await api.createApiToken({ name, role, expiresDays, permissions });
      setApiTokens(prev => [res.token, ...prev]);
      showToast('success', `API Token "${name}" Berhasil Dibuat!`);
      return res;
    } catch (err: any) {
      showToast('error', 'Gagal Membuat API Token', err.message);
      throw err;
    }
  };

  const revokeApiToken = async (id: string) => {
    try {
      await api.revokeApiToken(id);
      setApiTokens(prev => prev.filter(t => t.id !== id));
      showToast('info', 'API Token Dicabut');
    } catch (err: any) {
      showToast('error', 'Gagal Mencabut Token', err.message);
    }
  };

  // --- SYSTEM SETTINGS & NOTIFICATIONS ---
  const updateSystemSettings = async (data: any) => {
    try {
      const updated = await api.updateSettings(data);
      setSystemSettings(updated);
      showToast('success', 'Pengaturan Sistem Berhasil Disimpan!');
    } catch (err: any) {
      showToast('error', 'Gagal Menyimpan Pengaturan', err.message);
      throw err;
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => (id === 'all' || n.id === id) ? { ...n, read: true } : n));
    } catch (err: any) {
      console.warn('Failed to mark notification read:', err.message);
    }
  };

  const clearNotifications = async () => {
    try {
      await api.clearNotifications();
      setNotifications([]);
      showToast('info', 'Semua notifikasi dibersihkan');
    } catch (err: any) {
      showToast('error', 'Gagal Membersihkan Notifikasi', err.message);
    }
  };

  return (
    <ServerContext.Provider value={{
      servers,
      containers,
      projects,
      deployments,
      firewallRules,
      bannedIps,
      sshKeys,
      backupJobs,
      scriptTemplates,
      activityLogs,
      currentUser,
      toasts,
      selectedServer,
      activeTerminalServer,
      activeLiveDeployProject,
      activeLiveDeployHistory,
      proxyHosts,
      remoteFiles,
      currentRemotePath,
      databaseTables,
      redisKeys,
      uptimeProbes,
      cronTasks,
      alertChannels,
      activeExecContainer,
      appTemplates,
      dnsRecords,
      benchmarkResults,
      teamMembers,
      apiTokens,
      docArticles,
      systemSettings,
      notifications,
      isLoading,
      refreshAllData,
      showToast,
      removeToast,
      switchUserRole,
      updateUserProfile,
      changeUserPassword,
      setSelectedServer,
      setActiveTerminalServer,
      setActiveLiveDeploy,
      setActiveExecContainer,
      addServer,
      updateServer,
      deleteServer,
      rebootServer,
      shutdownServer,
      restartService,
      pingServer,
      syncServerContainers,
      startContainer,
      stopContainer,
      restartContainer,
      rebuildContainer,
      removeContainer,
      deployCompose,
      addProject,
      updateProject,
      deleteProject,
      triggerDeployment,
      rollbackDeployment,
      saveEnvVariables,
      runScriptOnServers,
      runBulkSystemUpdate,
      addScriptTemplate,
      deleteScriptTemplate,
      addFirewallRule,
      deleteFirewallRule,
      toggleFirewallRule,
      unbanIp,
      banIp,
      addSSHKey,
      deleteSSHKey,
      addBackupJob,
      triggerBackupNow,
      restoreBackup,
      deleteBackupJob,
      addProxyHost,
      updateProxyHost,
      deleteProxyHost,
      requestSSLCertificate,
      toggleProxyHost,
      setCurrentRemotePath,
      loadRemoteFiles,
      saveRemoteFile,
      createRemoteFile,
      deleteRemoteFile,
      runSqlQuery,
      triggerDatabaseDump,
      loadRedisKeys,
      deleteRedisKey,
      flushRedisCache,
      addUptimeProbe,
      deleteUptimeProbe,
      checkUptimeProbeNow,
      addAlertChannel,
      deleteAlertChannel,
      testAlertNotification,
      addCronTask,
      updateCronTask,
      deleteCronTask,
      toggleCronTask,
      runCronTaskNow,
      deployAppTemplate,
      addDnsRecord,
      deleteDnsRecord,
      toggleDnsProxy,
      quickPointDomainToServer,
      runServerBenchmark,
      addTeamMember,
      updateTeamMember,
      deleteTeamMember,
      generateApiToken,
      revokeApiToken,
      updateSystemSettings,
      markNotificationRead,
      clearNotifications
    }}>
      {children}
    </ServerContext.Provider>
  );
};

export const useServerContext = () => {
  const context = useContext(ServerContext);
  if (!context) {
    throw new Error('useServerContext must be used within a ServerProvider');
  }
  return context;
};
