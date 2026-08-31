import React, { useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ServerProvider, useServerContext } from '@/context/ServerContext';
import { LoginPage } from '@/components/auth/LoginPage';
import { Navbar } from '@/components/common/Navbar';
import { Sidebar, NavTab } from '@/components/common/Sidebar';
import { ToastContainer } from '@/components/common/Toast';
import { GlobalOverview } from '@/components/dashboard/GlobalOverview';
import { ServerList } from '@/components/servers/ServerList';
import { ServerDetailModal } from '@/components/servers/ServerDetailModal';
import { AddServerModal } from '@/components/servers/AddServerModal';
import { DockerManager } from '@/components/docker/DockerManager';
import { AppDeploymentManager } from '@/components/deploy/AppDeploymentManager';
import { NewProjectModal } from '@/components/deploy/NewProjectModal';
import { WebTerminalModal } from '@/components/terminal/WebTerminalModal';
import { BulkScriptRunner } from '@/components/scripts/BulkScriptRunner';
import { SecurityManager } from '@/components/security/SecurityManager';
import { BackupManager } from '@/components/backups/BackupManager';
import { AuditLogViewer } from '@/components/audit/AuditLogViewer';
import { ClientPortalView } from '@/components/client/ClientPortalView';

// Advanced Views
import { ProxyDomainManager } from '@/components/proxy/ProxyDomainManager';
import { RemoteFileManager } from '@/components/files/RemoteFileManager';
import { DatabaseExplorer } from '@/components/database/DatabaseExplorer';
import { UptimeMonitorView } from '@/components/monitoring/UptimeMonitorView';
import { CronJobManager } from '@/components/cron/CronJobManager';

// 🛒 Marketplace, 🖥️ Cluster Terminal & 🌐 DNS Views
import { AppStoreMarketplace } from '@/components/marketplace/AppStoreMarketplace';
import { ClusterBroadcastTerminal } from '@/components/terminal/ClusterBroadcastTerminal';
import { DnsManager } from '@/components/dns/DnsManager';

// 📖 Docs, ⚡ Benchmark, 👥 Team & ⚙️ Settings Views
import { DevOpsDocsHub } from '@/components/docs/DevOpsDocsHub';
import { VpsBenchmarkRunner } from '@/components/benchmark/VpsBenchmarkRunner';
import { TeamRbacManager } from '@/components/team/TeamRbacManager';
import { SystemSettingsView } from '@/components/settings/SystemSettingsView';
import { UserProfileModal } from '@/components/profile/UserProfileModal';
import { ProcessManagerView } from '@/components/process/ProcessManagerView';
import { TwoFactorSetupModal } from '@/components/auth/TwoFactorSetupModal';

import { Server } from '@/types';

const MainLayout: React.FC = () => {
  const { selectedServer, setSelectedServer, currentUser, refreshAllData } = useServerContext();

  const [currentTab, setCurrentTab] = useState<NavTab>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isAddServerOpen, setIsAddServerOpen] = useState(false);
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [terminalTargetServer, setTerminalTargetServer] = useState<Server | null>(null);

  const handleOpenTerminal = (server?: Server) => {
    setTerminalTargetServer(server || null);
    setIsTerminalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col selection:bg-cyan-500/25 selection:text-cyan-200">
      {/* Background Gradients & Grid Pattern */}
      <div className="fixed inset-0 bg-grid-pattern opacity-40 pointer-events-none z-0" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-radial-gradient pointer-events-none z-0" />

      {/* Top Navbar */}
      <Navbar
        onOpenAddServer={() => setIsAddServerOpen(true)}
        onOpenNewProject={() => setIsNewProjectOpen(true)}
        onOpenTerminal={() => handleOpenTerminal()}
        onOpenBulkRunner={() => setCurrentTab('scripts')}
        onOpenSettings={() => setCurrentTab('settings')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onToggleSidebarMobile={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Main Content Area with Sidebar */}
      <div className="flex-1 flex relative">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 p-3 sm:p-5 lg:p-8 max-w-[1600px] w-full mx-auto overflow-y-auto">
          {/* Tab Views */}
          {currentTab === 'overview' && (
            <GlobalOverview
              onSelectServer={(srv) => setSelectedServer(srv)}
              onOpenAddServer={() => setIsAddServerOpen(true)}
              onOpenNewProject={() => setIsNewProjectOpen(true)}
              onOpenTerminal={handleOpenTerminal}
              onOpenBulkRunner={() => setCurrentTab('scripts')}
              onNavigateTab={setCurrentTab}
            />
          )}

          {currentTab === 'servers' && (
            <ServerList
              onSelectServer={(srv) => setSelectedServer(srv)}
              onOpenAddServer={() => setIsAddServerOpen(true)}
              onOpenTerminal={handleOpenTerminal}
            />
          )}

          {currentTab === 'process' && <ProcessManagerView />}

          {currentTab === 'docker' && <DockerManager />}

          {currentTab === 'deploy' && <AppDeploymentManager />}

          {currentTab === 'marketplace' && <AppStoreMarketplace />}

          {currentTab === 'cluster' && <ClusterBroadcastTerminal />}

          {currentTab === 'benchmark' && <VpsBenchmarkRunner />}

          {currentTab === 'dns' && <DnsManager />}

          {currentTab === 'proxy' && <ProxyDomainManager />}

          {currentTab === 'files' && <RemoteFileManager />}

          {currentTab === 'database' && <DatabaseExplorer />}

          {currentTab === 'monitoring' && <UptimeMonitorView />}

          {currentTab === 'scripts' && <BulkScriptRunner />}

          {currentTab === 'cron' && <CronJobManager />}

          {currentTab === 'security' && <SecurityManager />}

          {currentTab === 'backups' && <BackupManager />}

          {currentTab === 'team' && <TeamRbacManager />}

          {currentTab === 'settings' && <SystemSettingsView />}

          {currentTab === 'docs' && <DevOpsDocsHub />}

          {currentTab === 'logs' && <AuditLogViewer />}

          {currentTab === 'client' && <ClientPortalView />}

          {currentTab === 'terminal' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">Interactive WebSSH Terminal</h1>
                  <p className="text-xs text-slate-400">Terminal shell langsung via browser terhubung ke node VPS.</p>
                </div>
                <button
                  onClick={() => handleOpenTerminal()}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer shadow-lg shadow-cyan-500/20 w-fit"
                >
                  Buka Terminal Floating Window
                </button>
              </div>

              {/* Embedded preview card */}
              <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/80 border border-slate-800 text-center space-y-4">
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Sesi WebSSH interaktif dilengkapi dukungan multi-tab paralel, preset perintah cepat, full ANSI colors, dan resize stream responsif.
                </p>
                <button
                  onClick={() => handleOpenTerminal()}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold transition cursor-pointer"
                >
                  $ ssh root@sg-prod-api-cluster-01 &gt; Open Shell
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Global Modals */}
      <ServerDetailModal
        server={selectedServer}
        isOpen={!!selectedServer}
        onClose={() => setSelectedServer(null)}
        onOpenTerminal={handleOpenTerminal}
      />

      <AddServerModal
        isOpen={isAddServerOpen}
        onClose={() => setIsAddServerOpen(false)}
      />

      <NewProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
      />

      <WebTerminalModal
        initialServer={terminalTargetServer}
        isOpen={isTerminalOpen}
        onClose={() => {
          setIsTerminalOpen(false);
          setTerminalTargetServer(null);
        }}
      />

      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onOpen2FAModal={() => setIs2FAModalOpen(true)}
      />

      <TwoFactorSetupModal
        isOpen={is2FAModalOpen}
        onClose={() => setIs2FAModalOpen(false)}
        is2FAEnabled={!!currentUser?.twoFactorEnabled}
        onSuccess={() => refreshAllData()}
      />

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

const AuthGate: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050811] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
          <p className="text-xs font-mono text-cyan-300">Authenticating VortexOps Control Plane...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <ServerProvider>
      <MainLayout />
    </ServerProvider>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
