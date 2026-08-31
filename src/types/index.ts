export type ServerStatus = 'online' | 'warning' | 'offline' | 'maintenance';

export interface ServiceStatus {
  name: 'nginx' | 'apache' | 'docker' | 'mysql' | 'postgres' | 'redis' | 'ssh' | 'ufw' | 'fail2ban';
  displayName: string;
  status: 'active' | 'inactive' | 'failed';
  uptime?: string;
  memoryUsageMb?: number;
}

export interface MetricPoint {
  time: string;
  cpu: number;
  ram: number;
  disk: number;
  networkInMb: number;
  networkOutMb: number;
}

export interface Server {
  id: string;
  name: string;
  ip: string;
  port: number;
  username: string;
  authType: 'key' | 'password';
  status: ServerStatus;
  tags: string[];
  os: string;
  location: string;
  locationFlag: string;
  cpuCores: number;
  totalRamGb: number;
  totalDiskGb: number;
  currentCpu: number;
  currentRam: number;
  currentDisk: number;
  networkTrafficMb: number;
  pingMs: number;
  uptime: string;
  lastChecked: string;
  services: ServiceStatus[];
  metricsHistory: MetricPoint[];
  provider?: 'DigitalOcean' | 'AWS' | 'Hetzner' | 'Linode' | 'Biznet' | 'Niagahoster' | 'Custom';
  clientId?: string;
  clientName?: string;
}

export type ContainerState = 'running' | 'stopped' | 'restarting' | 'error';

export interface DockerContainer {
  id: string;
  serverId: string;
  serverName: string;
  name: string;
  image: string;
  status: ContainerState;
  stateText: string;
  ports: string[];
  cpuPercent: number;
  memoryUsageMb: number;
  memoryLimitMb: number;
  created: string;
  command: string;
}

export type DeployStatus = 'success' | 'failed' | 'building' | 'queued' | 'idle';

export interface AppProject {
  id: string;
  name: string;
  serverId: string;
  serverName: string;
  repoUrl: string;
  branch: string;
  deployPath: string;
  webhookToken: string;
  webhookSecret: string;
  autoDeployEnabled: boolean;
  lastDeployStatus: DeployStatus;
  lastDeployedAt: string;
  preDeployScript: string;
  postDeployScript: string;
  dockerComposeYaml: string;
  envVariables: string;
  clientId?: string;
  appUrl?: string;
}

export interface DeploymentHistory {
  id: string;
  projectId: string;
  projectName: string;
  serverId: string;
  serverName: string;
  commitHash: string;
  commitMessage: string;
  author: string;
  branch: string;
  status: DeployStatus;
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  triggerSource: 'webhook' | 'manual' | 'rollback';
  logs: string[];
}

export interface FirewallRule {
  id: string;
  serverId: string;
  serverName: string;
  port: string;
  protocol: 'tcp' | 'udp' | 'both';
  action: 'ALLOW' | 'DENY';
  fromIp: string;
  comment: string;
  active: boolean;
  createdAt: string;
}

export interface BannedIp {
  id: string;
  serverId: string;
  serverName: string;
  ip: string;
  jail: 'sshd' | 'nginx-http-auth' | 'postfix' | 'custom';
  country: string;
  countryCode: string;
  failures: number;
  bannedAt: string;
  expiresAt: string;
}

export interface SSHKey {
  id: string;
  name: string;
  publicKey: string;
  fingerprint: string;
  createdAt: string;
  associatedServersCount: number;
}

export interface BackupJob {
  id: string;
  serverId: string;
  serverName: string;
  name: string;
  type: 'database' | 'files' | 'full';
  schedule: 'daily' | 'weekly' | 'monthly';
  targetStorage: 's3' | 'r2' | 'minio' | 'local';
  retentionDays: number;
  lastBackupAt?: string;
  lastBackupSize?: string;
  status: 'active' | 'paused' | 'running';
  s3Bucket?: string;
}

export interface ScriptTemplate {
  id: string;
  name: string;
  description: string;
  category: 'maintenance' | 'security' | 'docker' | 'monitoring' | 'custom';
  command: string;
  isDefault: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  userRole: string;
  action: string;
  category: 'deploy' | 'server' | 'docker' | 'security' | 'backup' | 'auth' | 'proxy' | 'database' | 'cron' | 'files' | 'marketplace' | 'dns' | 'benchmark' | 'team' | 'settings';
  target: string;
  status: 'success' | 'warning' | 'danger' | 'info';
  details?: string;
  ipAddress?: string;
}

export type UserRole = 'superadmin' | 'devops' | 'developer' | 'client';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  twoFactorEnabled?: boolean;
  assignedServerIds?: string[];
  assignedProjectIds?: string[];
}

// 🌐 Domain, SSL & Reverse Proxy (Nginx)
export interface ProxyHost {
  id: string;
  serverId: string;
  serverName: string;
  domain: string;
  forwardScheme: 'http' | 'https';
  forwardHost: string;
  forwardPort: number;
  sslEnabled: boolean;
  sslType: 'letsencrypt' | 'custom' | 'none';
  sslExpiresAt?: string;
  autoRenew: boolean;
  websocketSupport: boolean;
  blockExploits: boolean;
  hsts: boolean;
  customNginxConfig?: string;
  active: boolean;
  createdAt: string;
}

// 📁 Remote SFTP File Manager
export interface RemoteFileItem {
  id: string;
  name: string;
  path: string;
  isDir: boolean;
  sizeBytes: number;
  permissions: string;
  owner: string;
  modifiedAt: string;
  content?: string;
}

// 🗄️ Database & Redis
export interface DatabaseTable {
  name: string;
  engine: string;
  rowCount: number;
  dataSizeMb: number;
  indexSizeMb: number;
  collation: string;
}

export interface RedisKeyItem {
  key: string;
  type: 'string' | 'hash' | 'list' | 'set' | 'zset';
  ttlSeconds: number;
  memoryUsageBytes: number;
  valuePreview: string;
}

// 📈 Uptime Probes & Health Monitoring
export interface UptimeProbe {
  id: string;
  serverId?: string;
  name: string;
  targetUrl: string;
  type: 'http' | 'tcp' | 'ping';
  intervalMinutes: number;
  status: 'operational' | 'degraded' | 'down';
  responseTimeMs: number;
  uptime90DaysPercent: number;
  lastChecked: string;
  historyBars: ('operational' | 'degraded' | 'down')[];
}

// ⏱️ Cron Jobs (Scheduled Tasks)
export interface CronTask {
  id: string;
  serverId: string;
  serverName: string;
  name: string;
  schedule: string;
  scheduleHuman: string;
  command: string;
  user: string;
  lastRunAt?: string;
  nextRunAt?: string;
  lastStatus: 'success' | 'failed' | 'running' | 'idle';
  active: boolean;
}

// 🔔 Alert Channels
export interface AlertChannel {
  id: string;
  name: string;
  type: 'telegram' | 'discord' | 'slack' | 'email';
  targetAddress: string;
  events: ('server_down' | 'high_load' | 'deploy_failed' | 'ip_banned' | 'ssl_expiry')[];
  active: boolean;
}

// 🛒 App Store / Marketplace Template
export interface AppTemplate {
  id: string;
  name: string;
  slug: string;
  category: 'cms' | 'fullstack' | 'database' | 'storage' | 'security' | 'analytics' | 'devops';
  description: string;
  icon: string;
  badge?: string;
  defaultPort: number;
  requiresDatabase: boolean;
  databaseType?: 'mysql' | 'postgres' | 'sqlite';
  minRamGb?: number;
  minCpuCores?: number;
  architectureTopology?: string;
  defaultComposeYaml: string;
  defaultEnvVariables: string;
  tags: string[];
}

// 🌐 Cloudflare DNS Records
export interface DnsRecord {
  id: string;
  domain: string;
  type: 'A' | 'CNAME' | 'TXT' | 'MX' | 'AAAA';
  name: string;
  content: string;
  ttl: number; // 1 = Auto
  proxied: boolean;
  createdAt: string;
}

// ⚡ VPS Benchmark Result
export interface BenchmarkResult {
  id: string;
  serverId: string;
  serverName: string;
  provider: string;
  date: string;
  cpuSingleScore: number;
  cpuMultiScore: number;
  diskWriteMb: number;
  diskReadMb: number;
  diskIops: number;
  netDownloadMbps: number;
  netUploadMbps: number;
  netLatencyMs: number;
  overallScore: number; // 0 - 100
  logs: string[];
}

// 👥 Team RBAC Member
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  status: 'active' | 'suspended';
  assignedServerIds?: string[];
  assignedProjectIds?: string[];
  createdAt: string;
  lastActiveAt?: string;
}

// 🔑 API Tokens / Personal Access Keys
export interface ApiToken {
  id: string;
  name: string;
  tokenMasked: string;
  fullToken?: string;
  role: 'admin' | 'deploy-only' | 'read-only';
  expiresAt: string;
  lastUsedAt?: string;
  createdAt: string;
  permissions: string[];
}

// 📖 DevOps In-App Documentation Article
export interface DocArticle {
  id: string;
  category: 'quickstart' | 'webhook' | 'proxy' | 'security' | 'docker' | 'architecture';
  title: string;
  summary: string;
  readingTime: string;
  tags: string[];
  content: string;
}

// ⚙️ Global System Settings
export interface SystemSettings {
  id: string;
  platformName: string;
  panelDomain: string;
  timezone: string;
  
  // 🤖 AI DevOps LLM Gateway
  aiProvider?: string;
  aiApiKey?: string;
  aiModel?: string;
  aiCustomEndpoint?: string;

  cloudflareApiToken?: string;
  cloudflareZoneId?: string;
  cloudflareEmail?: string;
  s3Endpoint?: string;
  s3Region?: string;
  s3Bucket?: string;
  s3AccessKey?: string;
  s3SecretKey?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpSenderEmail?: string;
  smtpTls?: boolean;
  alertCpuPercent: number;
  alertRamPercent: number;
  alertDiskPercent: number;
  telegramBotToken?: string;
  telegramChatId?: string;
  discordWebhookUrl?: string;
  slackWebhookUrl?: string;
  sessionTimeoutMinutes: number;
  ipWhitelist?: string;
  enforce2FA: boolean;
}

// 🤖 AI DevOps Diagnostic Result
export interface AiDiagnosisResult {
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  summary: string;
  rootCause: string;
  stepsToFix: string[];
  autoFixCommand: string;
}

// 📊 Live Server Process Item
export interface ProcessItem {
  pid: number;
  user: string;
  cpuPercent: number;
  memPercent: number;
  vsz: string;
  rss: string;
  tty: string;
  stat: string;
  start: string;
  time: string;
  command: string;
}

// 🔐 2FA Setup Response
export interface TwoFactorSetupResponse {
  success: boolean;
  secret: string;
  otpAuthUrl: string;
  email: string;
  issuer: string;
}

// 🔔 Notification Bell Item
export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  category: 'server' | 'deploy' | 'security' | 'backup' | 'uptime' | 'system';
  read: boolean;
  link?: string;
  createdAt: string;
}
