import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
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
  DocArticle
} from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const remSecs = seconds % 60;
  return `${mins}m ${remSecs}s`;
}

export function timeAgo(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    const now = new Date();
    const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffSecs < 10) return 'baru saja';
    if (diffSecs < 60) return `${diffSecs} detik lalu`;
    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins} menit lalu`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `${diffDays} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '-';
  }
}

export function generateToken(length = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateSecret(prefix = 'whsec_'): string {
  return prefix + generateToken(36);
}

// Clean Initial Datasets (Ready for Real Fleet Onboarding)
export const initialUser: CurrentUser = {
  id: 'usr_superadmin',
  name: 'Super Admin',
  email: 'admin@vortexops.io',
  role: 'superadmin',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
};

export const clientUser: CurrentUser = {
  id: 'usr_client',
  name: 'Client User',
  email: 'client@company.com',
  role: 'client',
  avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
};

export const initialServers: Server[] = [];
export const initialContainers: DockerContainer[] = [];
export const initialProjects: AppProject[] = [];
export const initialDeployments: DeploymentHistory[] = [];
export const initialFirewallRules: FirewallRule[] = [];
export const initialBannedIps: BannedIp[] = [];
export const initialSSHKeys: SSHKey[] = [];
export const initialBackupJobs: BackupJob[] = [];
export const initialProxyHosts: ProxyHost[] = [];
export const initialMockFiles: RemoteFileItem[] = [];
export const initialDatabaseTables: DatabaseTable[] = [];
export const initialRedisKeys: RedisKeyItem[] = [];
export const initialUptimeProbes: UptimeProbe[] = [];
export const initialCronTasks: CronTask[] = [];
export const initialAlertChannels: AlertChannel[] = [];
export const initialDnsRecords: DnsRecord[] = [];
export const initialBenchmarkResults: BenchmarkResult[] = [];
export const initialTeamMembers: TeamMember[] = [];
export const initialApiTokens: ApiToken[] = [];
export const initialActivityLogs: ActivityLog[] = [];

// Script Templates Catalog
export const defaultScriptTemplates: ScriptTemplate[] = [
  {
    id: 'scr_01',
    name: 'System Bulk Update & Cleanup',
    description: 'Menjalankan apt-get update && apt-get upgrade -y serta pembersihan cache lama.',
    category: 'maintenance',
    command: `#!/bin/bash\nset -e\necho "==> [$(hostname)] Starting system update..."\nsudo apt-get update -y\nsudo DEBIAN_FRONTEND=noninteractive apt-get upgrade -y\nsudo apt-get autoremove -y\necho "==> [$(hostname)] Updated successfully!"`,
    isDefault: true
  },
  {
    id: 'scr_02',
    name: 'Docker Prune Unused Images & Volumes',
    description: 'Membersihkan container dan image yang tidak digunakan untuk menghemat ruang disk.',
    category: 'docker',
    command: `docker system prune -af --volumes`,
    isDefault: true
  }
];

// App Store Marketplace Catalog
export const initialAppTemplates: AppTemplate[] = [
  {
    id: 'tpl_wordpress',
    name: 'WordPress Enterprise Stack',
    slug: 'wordpress-stack',
    category: 'cms',
    description: 'WordPress 6.7 terbaru dengan web server Nginx teroptimasi, PHP 8.3 FPM, MySQL 8.0, dan Redis Object Cache.',
    icon: '🌐',
    badge: 'Popular',
    defaultPort: 8080,
    requiresDatabase: true,
    databaseType: 'mysql',
    minRamGb: 2,
    minCpuCores: 1,
    architectureTopology: 'WordPress 6.7 -> Nginx -> PHP 8.3 FPM -> MySQL 8.0 -> Redis Cache',
    tags: ['PHP 8.3', 'MySQL 8', 'Redis', 'Nginx'],
    defaultComposeYaml: `services:
  wordpress:
    image: wordpress:6.7-php8.3-fpm-alpine
    restart: always
    environment:
      WORDPRESS_DB_HOST: mysql:3306
      WORDPRESS_DB_NAME: \${DB_NAME}
      WORDPRESS_DB_USER: \${DB_USER}
      WORDPRESS_DB_PASSWORD: \${DB_PASSWORD}
    volumes:
      - wp_data:/var/www/html
  mysql:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_DATABASE: \${DB_NAME}
      MYSQL_USER: \${DB_USER}
      MYSQL_PASSWORD: \${DB_PASSWORD}
      MYSQL_ROOT_PASSWORD: \${DB_ROOT_PASSWORD}
    volumes:
      - db_data:/var/lib/mysql
  redis:
    image: redis:7.4-alpine
    restart: always
volumes:
  wp_data:
  db_data:`,
    defaultEnvVariables: `DB_NAME=wordpress_prod\nDB_USER=wp_user\nDB_PASSWORD=SecureWpPass_2026!\nDB_ROOT_PASSWORD=RootSecret_2026!`
  },
  {
    id: 'tpl_laravel',
    name: 'Laravel 12 Enterprise Stack',
    slug: 'laravel-12-octane',
    category: 'fullstack',
    description: 'Framework PHP modern Laravel 12 dengan runtime FrankenPHP / Octane ultra-cepat, Redis Cache, dan MySQL 8.0.',
    icon: '🔴',
    badge: 'Laravel 12',
    defaultPort: 8000,
    requiresDatabase: true,
    databaseType: 'mysql',
    minRamGb: 2,
    minCpuCores: 2,
    architectureTopology: 'Laravel 12 App -> FrankenPHP (Octane) -> Redis Queue/Cache -> MySQL 8.0',
    tags: ['Laravel 12', 'PHP 8.3', 'FrankenPHP', 'Redis', 'MySQL 8'],
    defaultComposeYaml: `services:
  laravel:
    image: dunglas/frankenphp:latest-php8.3
    restart: always
    ports:
      - "\${PORT:-8000}:80"
    environment:
      APP_ENV: production
      APP_DEBUG: "false"
      APP_KEY: \${APP_KEY}
      DB_CONNECTION: mysql
      DB_HOST: mysql
      DB_PORT: 3306
      DB_DATABASE: \${DB_DATABASE}
      DB_USERNAME: \${DB_USERNAME}
      DB_PASSWORD: \${DB_PASSWORD}
      REDIS_HOST: redis
    volumes:
      - laravel_storage:/app/storage
  mysql:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_DATABASE: \${DB_DATABASE}
      MYSQL_USER: \${DB_USERNAME}
      MYSQL_PASSWORD: \${DB_PASSWORD}
      MYSQL_ROOT_PASSWORD: \${DB_ROOT_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
  redis:
    image: redis:7.4-alpine
    restart: always
volumes:
  laravel_storage:
  mysql_data:`,
    defaultEnvVariables: `APP_KEY=base64:7VqL0m0nR9tXbV6sA8c1eDOpsVortex2026=\nDB_DATABASE=laravel_prod\nDB_USERNAME=laravel_user\nDB_PASSWORD=SecureLaravelPass_2026!\nDB_ROOT_PASSWORD=RootSecret_2026!\nPORT=8000`
  },
  {
    id: 'tpl_nextjs',
    name: 'Next.js 15 SSR + PostgreSQL 16',
    slug: 'nextjs-postgres',
    category: 'fullstack',
    description: 'Framework React Next.js 15 (App Router / Turbopack) dengan PostgreSQL 16 Cluster dan PM2 Process Manager.',
    icon: '⚛️',
    badge: 'Trending',
    defaultPort: 3000,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 2,
    architectureTopology: 'Next.js 15 Server (Node 22) -> PM2 Runtime -> PostgreSQL 16 Cluster',
    tags: ['React 19', 'Next.js 15', 'PostgreSQL 16', 'Node 22'],
    defaultComposeYaml: `services:
  app:
    image: node:22-alpine
    restart: always
    working_dir: /app
    ports:
      - "\${PORT:-3000}:3000"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgres://\${DB_USER}:\${DB_PASSWORD}@postgres:5432/\${DB_NAME}
    command: npm start
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - pg_data:/var/lib/postgresql/data
volumes:
  pg_data:`,
    defaultEnvVariables: `PORT=3000\nDB_NAME=next_prod_db\nDB_USER=next_user\nDB_PASSWORD=Sup3rNextSecret_2026!`
  },
  {
    id: 'tpl_strapi',
    name: 'Strapi Headless CMS v5',
    slug: 'strapi-cms',
    category: 'cms',
    description: 'Headless CMS Node.js terkemuka dengan REST & GraphQL API otomatis, Role-Based Access, dan PostgreSQL 16.',
    icon: '🚀',
    badge: 'v5 Stable',
    defaultPort: 1337,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 2,
    architectureTopology: 'Strapi v5 Engine -> GraphQL/REST Gateway -> PostgreSQL 16 Database',
    tags: ['Strapi 5', 'GraphQL', 'REST API', 'PostgreSQL 16'],
    defaultComposeYaml: `services:
  strapi:
    image: strapi/strapi:latest
    restart: always
    ports:
      - "\${PORT:-1337}:1337"
    environment:
      DATABASE_CLIENT: postgres
      DATABASE_HOST: postgres
      DATABASE_PORT: 5432
      DATABASE_NAME: \${DB_NAME}
      DATABASE_USERNAME: \${DB_USER}
      DATABASE_PASSWORD: \${DB_PASSWORD}
      JWT_SECRET: \${JWT_SECRET}
      ADMIN_JWT_SECRET: \${ADMIN_JWT_SECRET}
      APP_KEYS: \${APP_KEYS}
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - strapi_pg_data:/var/lib/postgresql/data
volumes:
  strapi_pg_data:`,
    defaultEnvVariables: `PORT=1337\nDB_NAME=strapi_db\nDB_USER=strapi_user\nDB_PASSWORD=StrapiSecurePass_2026!\nJWT_SECRET=vortex_jwt_secret_strapi_2026\nADMIN_JWT_SECRET=vortex_admin_jwt_secret_2026\nAPP_KEYS=keyA123,keyB456`
  },
  {
    id: 'tpl_ghost',
    name: 'Ghost 5.89 Publishing Stack',
    slug: 'ghost-blog',
    category: 'cms',
    description: 'Platform publikasi konten dan newsletter modern bertenaga Node.js dengan database MySQL 8.0.',
    icon: '👻',
    badge: 'Publishing',
    defaultPort: 2368,
    requiresDatabase: true,
    databaseType: 'mysql',
    minRamGb: 1,
    minCpuCores: 1,
    architectureTopology: 'Ghost Engine -> Node.js 20 -> MySQL 8.0 Database Storage',
    tags: ['Ghost 5', 'Node.js', 'MySQL 8', 'Newsletter'],
    defaultComposeYaml: `services:
  ghost:
    image: ghost:5-alpine
    restart: always
    ports:
      - "\${PORT:-2368}:2368"
    environment:
      url: \${GHOST_URL:-http://localhost:2368}
      database__client: mysql
      database__connection__host: mysql
      database__connection__user: \${DB_USER}
      database__connection__password: \${DB_PASSWORD}
      database__connection__database: \${DB_NAME}
    volumes:
      - ghost_content:/var/lib/ghost/content
  mysql:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_DATABASE: \${DB_NAME}
      MYSQL_USER: \${DB_USER}
      MYSQL_PASSWORD: \${DB_PASSWORD}
      MYSQL_ROOT_PASSWORD: \${DB_ROOT_PASSWORD}
    volumes:
      - ghost_mysql:/var/lib/mysql
volumes:
  ghost_content:
  ghost_mysql:`,
    defaultEnvVariables: `GHOST_URL=https://blog.example.com\nDB_NAME=ghost_prod\nDB_USER=ghost_user\nDB_PASSWORD=GhostSecPass2026!\nDB_ROOT_PASSWORD=GhostRootSecret2026!\nPORT=2368`
  },
  {
    id: 'tpl_directus',
    name: 'Directus 11 Instant API Platform',
    slug: 'directus-baas',
    category: 'cms',
    description: 'Backend-as-a-Service & CMS realtime yang langsung menghubungkan PostgreSQL menjadi GraphQL & REST API.',
    icon: '🦊',
    badge: 'BaaS',
    defaultPort: 8055,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 1,
    architectureTopology: 'Directus 11 Core -> GraphQL Engine -> PostgreSQL 16 -> Redis Cache',
    tags: ['Directus 11', 'Realtime', 'GraphQL', 'PostgreSQL'],
    defaultComposeYaml: `services:
  directus:
    image: directus/directus:11-latest
    restart: always
    ports:
      - "\${PORT:-8055}:8055"
    environment:
      KEY: \${SECRET_KEY}
      SECRET: \${SECRET_HASH}
      ADMIN_EMAIL: \${ADMIN_EMAIL}
      ADMIN_PASSWORD: \${ADMIN_PASSWORD}
      DB_CLIENT: pg
      DB_HOST: postgres
      DB_PORT: 5432
      DB_DATABASE: \${DB_NAME}
      DB_USER: \${DB_USER}
      DB_PASSWORD: \${DB_PASSWORD}
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - directus_pg:/var/lib/postgresql/data
volumes:
  directus_pg:`,
    defaultEnvVariables: `PORT=8055\nADMIN_EMAIL=admin@vortexops.io\nADMIN_PASSWORD=DirectusSuperAdmin2026!\nDB_NAME=directus_db\nDB_USER=directus_user\nDB_PASSWORD=DirectusPass_2026!\nSECRET_KEY=vortex-directus-key-2026\nSECRET_HASH=vortex-secret-hash-2026`
  },
  {
    id: 'tpl_fastapi',
    name: 'FastAPI & Python AI Server',
    slug: 'fastapi-ai',
    category: 'fullstack',
    description: 'Framework Python async ultra-cepat (Python 3.12, Uvicorn, Pydantic v2) siap integrasi LLM & PyTorch.',
    icon: '🐍',
    badge: 'AI Ready',
    defaultPort: 8000,
    requiresDatabase: false,
    minRamGb: 1,
    minCpuCores: 1,
    architectureTopology: 'FastAPI (Python 3.12) -> Uvicorn ASGI Server -> Async Event Loop',
    tags: ['FastAPI', 'Python 3.12', 'Uvicorn', 'AI/LLM Ready'],
    defaultComposeYaml: `services:
  fastapi:
    image: tiangolo/uvicorn-gunicorn-fastapi:python3.11
    restart: always
    ports:
      - "\${PORT:-8000}:80"
    environment:
      PORT: "80"
      WORKERS_PER_CORE: "2"
      APP_MODULE: "main:app"`,
    defaultEnvVariables: `PORT=8000\nOPENAI_API_KEY=\nGEMINI_API_KEY=\nENVIRONMENT=production`
  },
  {
    id: 'tpl_nestjs',
    name: 'NestJS 11 Enterprise Microservices',
    slug: 'nestjs-microservice',
    category: 'fullstack',
    description: 'Enterprise TypeScript backend framework dengan PostgreSQL 16 cluster dan Redis message broker.',
    icon: '🦁',
    badge: 'Enterprise',
    defaultPort: 3333,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 2,
    architectureTopology: 'NestJS App -> TypeScript Runtime -> PostgreSQL 16 -> Redis Pub/Sub',
    tags: ['NestJS 11', 'TypeScript', 'PostgreSQL', 'Redis'],
    defaultComposeYaml: `services:
  nest:
    image: node:22-alpine
    restart: always
    working_dir: /app
    ports:
      - "\${PORT:-3333}:3333"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgres://\${DB_USER}:\${DB_PASSWORD}@postgres:5432/\${DB_NAME}
      REDIS_HOST: redis
    command: npm run start:prod
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - nest_pg_data:/var/lib/postgresql/data
  redis:
    image: redis:7.4-alpine
    restart: always
volumes:
  nest_pg_data:`,
    defaultEnvVariables: `PORT=3333\nDB_NAME=nest_db\nDB_USER=nest_user\nDB_PASSWORD=NestJSSecurePass_2026!`
  },
  {
    id: 'tpl_umami',
    name: 'Umami Privacy Analytics',
    slug: 'umami-analytics',
    category: 'analytics',
    description: 'Alternatif Google Analytics modern, cepat, dan ringan yang 100% mematuhi GDPR dengan PostgreSQL 16.',
    icon: '📊',
    badge: 'Privacy-First',
    defaultPort: 3000,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 1,
    minCpuCores: 1,
    architectureTopology: 'Umami Analytics UI -> Next.js Engine -> PostgreSQL 16 Event Store',
    tags: ['Umami', 'Privacy', 'GDPR', 'PostgreSQL 16'],
    defaultComposeYaml: `services:
  umami:
    image: ghcr.io/umami-software/umami:postgresql-latest
    restart: always
    ports:
      - "\${PORT:-3000}:3000"
    environment:
      DATABASE_URL: postgresql://\${DB_USER}:\${DB_PASSWORD}@postgres:5432/\${DB_NAME}
      DATABASE_TYPE: postgresql
      APP_SECRET: \${APP_SECRET}
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - umami_pg_data:/var/lib/postgresql/data
volumes:
  umami_pg_data:`,
    defaultEnvVariables: `PORT=3000\nDB_NAME=umami_db\nDB_USER=umami_user\nDB_PASSWORD=UmamiSecurePass_2026!\nAPP_SECRET=vortex_umami_secret_seed_2026!`
  },
  {
    id: 'tpl_metabase',
    name: 'Metabase Open-Source BI & SQL',
    slug: 'metabase-bi',
    category: 'analytics',
    description: 'Platform Business Intelligence dan visualisasi grafik SQL interaktif dengan live dashboard sharing.',
    icon: '📈',
    badge: 'Analytics & BI',
    defaultPort: 3000,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 2,
    architectureTopology: 'Metabase Web App (Java 21) -> SQL Query Engine -> PostgreSQL App DB',
    tags: ['Metabase', 'BI Dashboard', 'SQL Charts', 'Java 21'],
    defaultComposeYaml: `services:
  metabase:
    image: metabase/metabase:latest
    restart: always
    ports:
      - "\${PORT:-3000}:3000"
    environment:
      MB_DB_TYPE: postgres
      MB_DB_DBNAME: \${DB_NAME}
      MB_DB_PORT: 5432
      MB_DB_USER: \${DB_USER}
      MB_DB_PASS: \${DB_PASSWORD}
      MB_DB_HOST: postgres
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - metabase_pg_data:/var/lib/postgresql/data
volumes:
  metabase_pg_data:`,
    defaultEnvVariables: `PORT=3000\nDB_NAME=metabase_app_db\nDB_USER=metabase_user\nDB_PASSWORD=MetabaseSecurePass_2026!`
  },
  {
    id: 'tpl_plausible',
    name: 'Plausible Web Analytics',
    slug: 'plausible-analytics',
    category: 'analytics',
    description: 'Web analytics ultra-ringan tanpa cookie (<1KB script) dengan arsitektur ClickHouse event stream.',
    icon: '📉',
    badge: 'Lightweight',
    defaultPort: 8000,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 2,
    architectureTopology: 'Plausible Frontend (Elixir) -> ClickHouse OLAP -> PostgreSQL App DB',
    tags: ['Plausible', 'No-Cookie', 'Fast', 'Analytics'],
    defaultComposeYaml: `services:
  plausible:
    image: ghcr.io/plausible/community-edition:latest
    restart: always
    ports:
      - "\${PORT:-8000}:8000"
    environment:
      BASE_URL: \${BASE_URL}
      SECRET_KEY_BASE: \${SECRET_KEY_BASE}
      DATABASE_URL: postgres://\${DB_USER}:\${DB_PASSWORD}@postgres:5432/\${DB_NAME}
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - plausible_pg:/var/lib/postgresql/data
volumes:
  plausible_pg:`,
    defaultEnvVariables: `BASE_URL=https://analytics.example.com\nSECRET_KEY_BASE=vortex_plausible_key_base_64_bytes_seed_2026!\nDB_NAME=plausible_db\nDB_USER=plausible_user\nDB_PASSWORD=PlausibleSecPass_2026!\nPORT=8000`
  },
  {
    id: 'tpl_postgres_gui',
    name: 'PostgreSQL 16 Cluster + pgAdmin 4',
    slug: 'postgres-pgadmin',
    category: 'database',
    description: 'Database relasional enterprise PostgreSQL 16 lengkap dengan web GUI administrasi pgAdmin 4.',
    icon: '🐘',
    badge: 'Database GUI',
    defaultPort: 5432,
    requiresDatabase: true,
    databaseType: 'postgres',
    minRamGb: 2,
    minCpuCores: 1,
    architectureTopology: 'PostgreSQL 16 Engine (Port 5432) <-> pgAdmin 4 Web GUI (Port 5050)',
    tags: ['PostgreSQL 16', 'pgAdmin 4', 'SQL', 'Web GUI'],
    defaultComposeYaml: `services:
  postgres:
    image: postgres:16-alpine
    restart: always
    ports:
      - "\${POSTGRES_PORT:-5432}:5432"
    environment:
      POSTGRES_DB: \${DB_NAME}
      POSTGRES_USER: \${DB_USER}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - pg_cluster_data:/var/lib/postgresql/data
  pgadmin:
    image: dpage/pgadmin4:latest
    restart: always
    ports:
      - "\${PGADMIN_PORT:-5050}:80"
    environment:
      PGADMIN_DEFAULT_EMAIL: \${PGADMIN_EMAIL}
      PGADMIN_DEFAULT_PASSWORD: \${PGADMIN_PASSWORD}
volumes:
  pg_cluster_data:`,
    defaultEnvVariables: `DB_NAME=production_db\nDB_USER=postgres_admin\nDB_PASSWORD=PostgresSecurePass_2026!\nPGADMIN_EMAIL=admin@vortexops.io\nPGADMIN_PASSWORD=PgAdminMasterPass_2026!\nPOSTGRES_PORT=5432\nPGADMIN_PORT=5050`
  },
  {
    id: 'tpl_mongo_gui',
    name: 'MongoDB 7.0 + Mongo Express',
    slug: 'mongodb-express',
    category: 'database',
    description: 'NoSQL document database MongoDB 7.0 dengan interactive web management dashboard Mongo Express.',
    icon: '🍃',
    badge: 'NoSQL GUI',
    defaultPort: 27017,
    requiresDatabase: false,
    minRamGb: 2,
    minCpuCores: 1,
    architectureTopology: 'MongoDB 7.0 Database (Port 27017) <-> Mongo Express Web GUI (Port 8081)',
    tags: ['MongoDB 7', 'Mongo Express', 'NoSQL', 'Web GUI'],
    defaultComposeYaml: `services:
  mongo:
    image: mongo:7.0
    restart: always
    ports:
      - "\${MONGO_PORT:-27017}:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: \${MONGO_ROOT_USER}
      MONGO_INITDB_ROOT_PASSWORD: \${MONGO_ROOT_PASSWORD}
    volumes:
      - mongo_data:/data/db
  mongo-express:
    image: mongo-express:latest
    restart: always
    ports:
      - "\${EXPRESS_PORT:-8081}:8081"
    environment:
      ME_CONFIG_MONGODB_ADMINUSERNAME: \${MONGO_ROOT_USER}
      ME_CONFIG_MONGODB_ADMINPASSWORD: \${MONGO_ROOT_PASSWORD}
      ME_CONFIG_MONGODB_URL: mongodb://\${MONGO_ROOT_USER}:\${MONGO_ROOT_PASSWORD}@mongo:27017/
volumes:
  mongo_data:`,
    defaultEnvVariables: `MONGO_ROOT_USER=mongo_admin\nMONGO_ROOT_PASSWORD=MongoSuperSecurePass_2026!\nMONGO_PORT=27017\nEXPRESS_PORT=8081`
  },
  {
    id: 'tpl_redis_gui',
    name: 'Redis 7.4 + RedisInsight Visualizer',
    slug: 'redis-redisinsight',
    category: 'database',
    description: 'In-memory cache and key-value store Redis 7.4 dengan interactive browser inspection RedisInsight.',
    icon: '⚡',
    badge: 'In-Memory',
    defaultPort: 6379,
    requiresDatabase: false,
    minRamGb: 1,
    minCpuCores: 1,
    architectureTopology: 'Redis 7.4 In-Memory Cache (Port 6379) <-> RedisInsight Visualizer (Port 5540)',
    tags: ['Redis 7.4', 'RedisInsight', 'In-Memory', 'Cache'],
    defaultComposeYaml: `services:
  redis:
    image: redis:7.4-alpine
    restart: always
    command: redis-server --requirepass \${REDIS_PASSWORD}
    ports:
      - "\${REDIS_PORT:-6379}:6379"
    volumes:
      - redis_data:/data
  redisinsight:
    image: redis/redisinsight:latest
    restart: always
    ports:
      - "\${INSIGHT_PORT:-5540}:5540"
    volumes:
      - redisinsight_data:/data
volumes:
  redis_data:
  redisinsight_data:`,
    defaultEnvVariables: `REDIS_PASSWORD=RedisSuperSecretPass_2026!\nREDIS_PORT=6379\nINSIGHT_PORT=5540`
  },
  {
    id: 'tpl_pocketbase',
    name: 'PocketBase Realtime Backend',
    slug: 'pocketbase',
    category: 'database',
    description: 'Single-binary Go backend super cepat dengan SQLite realtime, Authentication, File Storage, dan Admin UI.',
    icon: '⚡',
    badge: 'Lightweight',
    defaultPort: 8090,
    requiresDatabase: false,
    minRamGb: 0.5,
    minCpuCores: 1,
    architectureTopology: 'PocketBase Single Binary (Go + Embedded SQLite + Realtime WebSockets)',
    tags: ['Go', 'SQLite', 'Auth', 'Realtime'],
    defaultComposeYaml: `services:
  pocketbase:
    image: ghcr.io/muchobien/pocketbase:latest
    restart: always
    ports:
      - "\${PORT:-8090}:8090"
    volumes:
      - pb_data:/pb_data
volumes:
  pb_data:`,
    defaultEnvVariables: `PORT=8090\nPB_ENCRYPTION_KEY=vortexops_pb_secret_32_bytes!`
  },
  {
    id: 'tpl_minio',
    name: 'MinIO S3 Object Storage',
    slug: 'minio-s3',
    category: 'storage',
    description: 'Server penyimpanan objek kompatibel AWS S3 berperforma tinggi dengan web console administrasi lengkap.',
    icon: '🪣',
    badge: 'Storage',
    defaultPort: 9000,
    requiresDatabase: false,
    minRamGb: 1,
    minCpuCores: 1,
    architectureTopology: 'MinIO S3 API (Port 9000) <-> MinIO Web Console (Port 9001) -> NVMe Storage',
    tags: ['S3 Compatible', 'Web Console', 'High-Speed', 'Object Storage'],
    defaultComposeYaml: `services:
  minio:
    image: minio/minio:latest
    restart: always
    command: server /data --console-address ":9001"
    ports:
      - "\${API_PORT:-9000}:9000"
      - "\${CONSOLE_PORT:-9001}:9001"
    environment:
      MINIO_ROOT_USER: \${ROOT_USER}
      MINIO_ROOT_PASSWORD: \${ROOT_PASSWORD}
    volumes:
      - minio_data:/data
volumes:
  minio_data:`,
    defaultEnvVariables: `ROOT_USER=minio_admin\nROOT_PASSWORD=MinioSuperSecretPass2026!\nAPI_PORT=9000\nCONSOLE_PORT=9001`
  },
  {
    id: 'tpl_vaultwarden',
    name: 'Vaultwarden Password Vault',
    slug: 'vaultwarden',
    category: 'security',
    description: 'Self-hosted password manager ringan berbasis Rust (kompatibel penuh dengan Bitwarden desktop & mobile).',
    icon: '🔒',
    badge: 'Security',
    defaultPort: 8080,
    requiresDatabase: false,
    minRamGb: 0.5,
    minCpuCores: 1,
    architectureTopology: 'Vaultwarden (Rust Server + SQLite / MySQL / PostgreSQL Zero-Knowledge Vault)',
    tags: ['Rust', 'Bitwarden', 'AES-256', 'Zero-Knowledge'],
    defaultComposeYaml: `services:
  vaultwarden:
    image: vaultwarden/server:latest
    restart: always
    ports:
      - "\${PORT:-8080}:80"
    environment:
      ADMIN_TOKEN: \${ADMIN_TOKEN}
      WEBSOCKET_ENABLED: "true"
    volumes:
      - vw_data:/data
volumes:
  vw_data:`,
    defaultEnvVariables: `PORT=8080\nADMIN_TOKEN=vortex_vault_admin_token_2026!`
  },
  {
    id: 'tpl_uptime_kuma',
    name: 'Uptime Kuma Status Monitor',
    slug: 'uptime-kuma',
    category: 'devops',
    description: 'Self-hosted monitoring tool dengan public status pages, SSL expiry tracker, dan notifikasi webhook real-time.',
    icon: '📡',
    badge: 'DevOps',
    defaultPort: 3001,
    requiresDatabase: false,
    minRamGb: 0.5,
    minCpuCores: 1,
    architectureTopology: 'Uptime Kuma Web App (Node.js + Embedded SQLite + Multi-Protocol Prober)',
    tags: ['Uptime Kuma', 'Status Page', 'Ping', 'Incident Alert'],
    defaultComposeYaml: `services:
  uptime-kuma:
    image: louislam/uptime-kuma:1
    restart: always
    ports:
      - "\${PORT:-3001}:3001"
    volumes:
      - kuma_data:/app/data
volumes:
  kuma_data:`,
    defaultEnvVariables: `PORT=3001`
  },
  {
    id: 'tpl_portainer',
    name: 'Portainer Community Edition',
    slug: 'portainer-ce',
    category: 'devops',
    description: 'Web UI manajemen Docker container, stacks, volume, image, dan cluster monitoring armada VPS.',
    icon: '🐳',
    badge: 'Docker GUI',
    defaultPort: 9000,
    requiresDatabase: false,
    minRamGb: 0.5,
    minCpuCores: 1,
    architectureTopology: 'Portainer CE Web Dashboard <-> Local / Remote Docker Engine Socket',
    tags: ['Portainer', 'Docker GUI', 'Stacks', 'DevOps'],
    defaultComposeYaml: `services:
  portainer:
    image: portainer/portainer-ce:latest
    restart: always
    ports:
      - "\${PORT:-9000}:9000"
      - "8000:8000"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - portainer_data:/data
volumes:
  portainer_data:`,
    defaultEnvVariables: `PORT=9000`
  },
  {
    id: 'tpl_nginx_pm',
    name: 'Nginx Proxy Manager GUI',
    slug: 'nginx-proxy-manager',
    category: 'devops',
    description: 'Sistem manajemen reverse proxy dan otomatisasi SSL Let\'s Encrypt berbasis Web UI yang mudah digunakan.',
    icon: '🛡️',
    badge: 'Reverse Proxy',
    defaultPort: 81,
    requiresDatabase: true,
    databaseType: 'mysql',
    minRamGb: 1,
    minCpuCores: 1,
    architectureTopology: 'Nginx Proxy Manager Web (Port 81) -> Nginx Engine (Port 80/443) -> MySQL DB',
    tags: ['Nginx', 'SSL Let\'s Encrypt', 'Reverse Proxy', 'Web UI'],
    defaultComposeYaml: `services:
  npm:
    image: jc21/nginx-proxy-manager:latest
    restart: always
    ports:
      - "80:80"
      - "443:443"
      - "\${ADMIN_PORT:-81}:81"
    environment:
      DB_MYSQL_HOST: mysql
      DB_MYSQL_PORT: 3306
      DB_MYSQL_USER: \${DB_USER}
      DB_MYSQL_PASSWORD: \${DB_PASSWORD}
      DB_MYSQL_NAME: \${DB_NAME}
    volumes:
      - npm_data:/data
      - npm_letsencrypt:/etc/letsencrypt
  mysql:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_DATABASE: \${DB_NAME}
      MYSQL_USER: \${DB_USER}
      MYSQL_PASSWORD: \${DB_PASSWORD}
      MYSQL_ROOT_PASSWORD: \${DB_ROOT_PASSWORD}
    volumes:
      - npm_mysql:/var/lib/mysql
volumes:
  npm_data:
  npm_letsencrypt:
  npm_mysql:`,
    defaultEnvVariables: `ADMIN_PORT=81\nDB_NAME=npm_db\nDB_USER=npm_user\nDB_PASSWORD=NpmSecurePass_2026!\nDB_ROOT_PASSWORD=NpmRootSecret_2026!`
  }
];

// In-App Documentation Articles
export const initialDocArticles: DocArticle[] = [
  {
    id: 'doc_01',
    category: 'quickstart',
    title: 'Panduan Awal: Menghubungkan Server VPS Baru (Agentless SSH)',
    summary: 'Cara mendaftarkan VPS baru ke VortexOps tanpa perlu menginstal agent tambahan di VPS target.',
    readingTime: '3 menit',
    tags: ['Quickstart', 'SSH Key', 'Fleet Onboarding'],
    content: `## 🚀 Cara Menghubungkan VPS ke VortexOps\n\nVortexOps menggunakan arsitektur **Master-SSH (Agentless)**. Anda tidak perlu menginstal software daemon berat di server klien. Cukup daftarkan public key SSH VortexOps ke server Anda.\n\n### 1. Salin Public Key VortexOps\nMasuk ke menu **Security & Firewall > SSH Key Vault** dan salin kunci publik ED25519 Anda:\n\`\`\`bash\nssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOmcK2x1h9YfU3aPv8k7zG4jWqLm0nR9tXbV6sA8c1eD ops@vortexops.io\n\`\`\`\n\n### 2. Tempelkan ke VPS Target\nBuka terminal VPS Anda dan jalankan perintah satu baris berikut:\n\`\`\`bash\nmkdir -p ~/.ssh && chmod 700 ~/.ssh\necho "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOmcK2x1h9YfU3aPv8k7zG4jWqLm0nR9tXbV6sA8c1eD ops@vortexops.io" >> ~/.ssh/authorized_keys\nchmod 600 ~/.ssh/authorized_keys\n\`\`\`\n\n### 3. Tambahkan Node di Dashboard\nKlik tombol **+ Add New Server** di dashboard, masukkan IP server dan port SSH (default 22). VortexOps akan otomatis menguji latensi dan membaca resource CPU, RAM, dan status Docker.`
  },
  {
    id: 'doc_02',
    category: 'webhook',
    title: 'Konfigurasi Webhook Auto-Deployment di GitHub & GitLab',
    summary: 'Langkah integrasi webhook push event dengan verifikasi keamanan HMAC SHA256 signature.',
    readingTime: '4 menit',
    tags: ['Git CI/CD', 'GitHub Webhook', 'HMAC SHA256'],
    content: `## ⚡ Integrasi Webhook GitHub & GitLab\n\nSetiap project di VortexOps dilengkapi dengan **Unique Webhook URL** dan **HMAC Secret** otomatis untuk mencegah request palsu (*anti-spoofing*).\n\n### 1. Dapatkan Kredensial Webhook di VortexOps\nBuka menu **Git CI/CD & Deploy**, pilih project Anda, dan klik tombol **Webhook Settings**:\n- **Payload URL:** \`http://your-vortex-ip:3001/api/webhooks/deploy/whk_tok_xxx\`\n- **Content Type:** \`application/json\`\n- **Secret:** \`whsec_xxx\`\n\n### 2. Pengaturan di GitHub Repository\n1. Buka repo GitHub Anda -> Masuk ke **Settings > Webhooks > Add webhook**.\n2. Masukkan **Payload URL** dan **Secret** dari VortexOps.\n3. Pada pilihan *Which events would you like to trigger this webhook?*, pilih **Just the push event**.\n4. Klik **Add webhook**.\n\n### 3. Alur Eksekusi Otomatis\nKetika Anda melakukan \`git push origin main\`:\n1. GitHub mengirim HTTP POST dengan signature header \`X-Hub-Signature-256\`.\n2. VortexOps memverifikasi HMAC secret.\n3. VortexOps login ke VPS target via SSH -> \`git pull\` -> \`docker compose build\` -> \`pm2 reload\` secara zero-downtime.`
  }
];
