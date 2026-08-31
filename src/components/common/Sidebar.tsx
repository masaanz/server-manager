import React from 'react';
import { 
  LayoutDashboard, 
  Server, 
  Boxes, 
  GitBranch, 
  Terminal, 
  Zap, 
  ShieldCheck, 
  Database, 
  History,
  HardDrive,
  Users,
  Globe,
  Folder,
  Activity,
  Clock,
  ShoppingBag,
  Radio,
  BookOpen,
  Settings,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { cn } from '@/lib/utils';

export type NavTab = 
  | 'overview'
  | 'servers'
  | 'process'
  | 'docker'
  | 'deploy'
  | 'marketplace'
  | 'cluster'
  | 'benchmark'
  | 'dns'
  | 'proxy'
  | 'files'
  | 'database'
  | 'monitoring'
  | 'terminal'
  | 'scripts'
  | 'cron'
  | 'security'
  | 'backups'
  | 'team'
  | 'docs'
  | 'logs'
  | 'client'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile
}) => {
  const { 
    servers = [], 
    containers = [], 
    projects = [], 
    firewallRules = [], 
    bannedIps = [], 
    proxyHosts = [], 
    uptimeProbes = [],
    cronTasks = [],
    appTemplates = [],
    dnsRecords = [],
    teamMembers = [],
    currentUser 
  } = useServerContext();

  const isClient = currentUser?.role === 'client';

  const menuItems = [
    {
      id: 'overview' as NavTab,
      label: 'Overview & Matrix',
      icon: <LayoutDashboard className="w-4 h-4" />,
      badge: undefined,
      superadminOnly: false
    },
    {
      id: 'servers' as NavTab,
      label: 'Server Fleet',
      icon: <Server className="w-4 h-4" />,
      badge: isClient ? 2 : (servers?.length || 0),
      superadminOnly: false
    },
    {
      id: 'process' as NavTab,
      label: 'Process Explorer',
      icon: <Activity className="w-4 h-4 text-cyan-400" />,
      badge: 'htop',
      superadminOnly: false
    },
    {
      id: 'marketplace' as NavTab,
      label: '1-Click App Store',
      icon: <ShoppingBag className="w-4 h-4 text-purple-400" />,
      badge: `${appTemplates?.length || 0} apps`,
      superadminOnly: false
    },
    {
      id: 'cluster' as NavTab,
      label: 'Cluster Shell Broadcast',
      icon: <Radio className="w-4 h-4 text-cyan-400" />,
      badge: 'Grid',
      superadminOnly: true
    },
    {
      id: 'benchmark' as NavTab,
      label: 'VPS Benchmark Suite',
      icon: <Zap className="w-4 h-4 text-amber-400" />,
      badge: 'Stress',
      superadminOnly: true
    },
    {
      id: 'docker' as NavTab,
      label: 'Docker & Compose',
      icon: <Boxes className="w-4 h-4" />,
      badge: isClient ? 2 : (containers?.length || 0),
      superadminOnly: false
    },
    {
      id: 'deploy' as NavTab,
      label: 'Git CI/CD & Deploy',
      icon: <GitBranch className="w-4 h-4" />,
      badge: isClient ? 1 : (projects?.length || 0),
      superadminOnly: false
    },
    {
      id: 'dns' as NavTab,
      label: 'Cloudflare DNS',
      icon: <Globe className="w-4 h-4 text-amber-400" />,
      badge: dnsRecords?.length || 0,
      superadminOnly: true
    },
    {
      id: 'proxy' as NavTab,
      label: 'Domain & SSL (Nginx)',
      icon: <Globe className="w-4 h-4" />,
      badge: proxyHosts?.length || 0,
      superadminOnly: true
    },
    {
      id: 'files' as NavTab,
      label: 'SFTP File Manager',
      icon: <Folder className="w-4 h-4" />,
      badge: 'SFTP',
      superadminOnly: true
    },
    {
      id: 'database' as NavTab,
      label: 'Database & Redis',
      icon: <Database className="w-4 h-4" />,
      badge: 'SQL',
      superadminOnly: true
    },
    {
      id: 'monitoring' as NavTab,
      label: 'Uptime & Alerts (SLA)',
      icon: <Activity className="w-4 h-4" />,
      badge: `${uptimeProbes?.length || 0} live`,
      superadminOnly: false
    },
    {
      id: 'terminal' as NavTab,
      label: 'WebSSH Terminal',
      icon: <Terminal className="w-4 h-4" />,
      badge: 'SSH',
      superadminOnly: true
    },
    {
      id: 'scripts' as NavTab,
      label: 'Bulk Script Runner',
      icon: <Zap className="w-4 h-4" />,
      badge: 'Batch',
      superadminOnly: true
    },
    {
      id: 'cron' as NavTab,
      label: 'Cron Tasks Scheduler',
      icon: <Clock className="w-4 h-4" />,
      badge: cronTasks?.length || 0,
      superadminOnly: true
    },
    {
      id: 'security' as NavTab,
      label: 'Security & Firewall',
      icon: <ShieldCheck className="w-4 h-4" />,
      badge: isClient ? undefined : (bannedIps?.length || 0) + (firewallRules?.length || 0),
      superadminOnly: true
    },
    {
      id: 'backups' as NavTab,
      label: 'Backup & S3 Vault',
      icon: <HardDrive className="w-4 h-4" />,
      badge: undefined,
      superadminOnly: false
    },
    {
      id: 'team' as NavTab,
      label: 'Team & API Tokens',
      icon: <Users className="w-4 h-4 text-indigo-400" />,
      badge: `${teamMembers.length} users`,
      superadminOnly: true
    },
    {
      id: 'settings' as NavTab,
      label: 'System Settings',
      icon: <Settings className="w-4 h-4 text-cyan-400" />,
      badge: 'Config',
      superadminOnly: true
    },
    {
      id: 'docs' as NavTab,
      label: 'DevOps Docs Hub',
      icon: <BookOpen className="w-4 h-4 text-cyan-400" />,
      badge: 'Docs',
      superadminOnly: false
    },
    {
      id: 'logs' as NavTab,
      label: 'Audit Activity Trail',
      icon: <History className="w-4 h-4" />,
      badge: undefined,
      superadminOnly: false
    },
    {
      id: 'client' as NavTab,
      label: 'Client Portal View',
      icon: <Users className="w-4 h-4" />,
      badge: 'RBAC',
      superadminOnly: false
    }
  ];

  const filteredMenuItems = menuItems.filter(item => {
    if (isClient && item.superadminOnly) return false;
    return true;
  });

  const renderNavItems = (isMobile = false) => (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between px-3 mb-2">
          <p className={cn('text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono', !isMobile && isCollapsed && 'sr-only')}>
            {isClient ? 'Client Space' : 'Core Infrastructure'}
          </p>
          {!isMobile && onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="p-1 rounded text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        <nav className="space-y-0.5">
          {filteredMenuItems.map(item => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  if (isMobile && onCloseMobile) onCloseMobile();
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group relative cursor-pointer',
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/10 text-cyan-300 border border-cyan-500/30 shadow-lg shadow-cyan-950/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 hover:border-slate-700/50 border border-transparent'
                )}
              >
                <span className={cn(
                  'transition-colors shrink-0',
                  isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                )}>
                  {item.icon}
                </span>

                {(isMobile || !isCollapsed) && (
                  <span className="flex-1 text-left truncate">{item.label}</span>
                )}

                {(isMobile || !isCollapsed) && item.badge !== undefined && (
                  <span className={cn(
                    'px-1.5 py-0.5 text-[10px] rounded-md font-mono font-bold shrink-0',
                    isActive
                      ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/30'
                      : 'bg-slate-800 text-slate-400'
                  )}>
                    {item.badge}
                  </span>
                )}

                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 bg-cyan-400 rounded-r-full shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* 📱 Mobile Slide-Over Drawer with Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 lg:hidden animate-fadeIn"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#070b14] border-r border-slate-800 flex flex-col justify-between p-4 transition-transform duration-300 ease-in-out lg:hidden overflow-y-auto custom-scrollbar',
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        {/* Mobile Header with Close */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-md">
              <Server className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-sm font-mono text-white">VORTEX<span className="text-cyan-400">OPS</span></span>
          </div>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Nav Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {renderNavItems(true)}
        </div>

        {/* Mobile Footer Storage */}
        <div className="mt-4 p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs shrink-0">
          <div className="flex items-center justify-between text-slate-300 font-semibold mb-1.5">
            <span className="flex items-center gap-1.5 text-xs"><HardDrive className="w-3.5 h-3.5 text-cyan-400" /> Storage</span>
            <span className="text-[10px] font-mono text-cyan-300">1.8 / 2.8 TB</span>
          </div>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="w-[64%] h-full bg-cyan-500 rounded-full" />
          </div>
        </div>
      </aside>

      {/* 🖥️ Desktop Sticky Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex h-[calc(100vh-4rem)] sticky top-16 bg-[#070b14]/95 border-r border-slate-800/80 flex-col justify-between py-4 px-3 select-none transition-all duration-200 shrink-0 z-30 overflow-y-auto custom-scrollbar',
          isCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {renderNavItems(false)}

        {/* Desktop Footer system stats card */}
        {!isCollapsed && (
          <div className="mt-4 p-3 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 text-xs shrink-0">
            <div className="flex items-center justify-between text-slate-300 font-semibold mb-2">
              <div className="flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
                <span>Fleet Storage</span>
              </div>
              <span className="text-[11px] font-mono text-cyan-300">1.8 / 2.8 TB</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mb-2">
              <div className="w-[64%] h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Agentless SSH Engine</span>
              <span className="text-emerald-400 font-semibold">● Ready</span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
