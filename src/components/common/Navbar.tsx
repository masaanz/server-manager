import React, { useState } from 'react';
import { 
  Server as ServerIcon, 
  Search, 
  Terminal, 
  Plus, 
  UserCheck, 
  ChevronDown, 
  Radio, 
  LogOut,
  ShieldCheck,
  User,
  Settings,
  Menu
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from './Button';
import { NotificationBellPopover } from '@/components/notifications/NotificationBellPopover';

interface NavbarProps {
  onOpenAddServer: () => void;
  onOpenNewProject: () => void;
  onOpenTerminal: () => void;
  onOpenBulkRunner: () => void;
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleSidebarMobile?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAddServer,
  onOpenNewProject,
  onOpenTerminal,
  onOpenSettings,
  onOpenProfile,
  searchQuery,
  onSearchChange,
  onToggleSidebarMobile
}) => {
  const { servers, currentUser, switchUserRole } = useServerContext();
  const { user: authUser, logout } = useAuth();
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const onlineServers = servers.filter(s => s.status === 'online').length;
  const warningServers = servers.filter(s => s.status === 'warning').length;

  const activeUser = authUser || currentUser;

  return (
    <header className="h-16 border-b border-slate-800/80 bg-[#090e1a]/90 backdrop-blur-xl sticky top-0 z-40 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
      {/* Mobile Hamburger & Brand */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        {onToggleSidebarMobile && (
          <button
            onClick={onToggleSidebarMobile}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 border border-cyan-300/30 shrink-0">
            <ServerIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="truncate">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white font-mono">VORTEX<span className="text-cyan-400">OPS</span></span>
              <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 font-semibold uppercase tracking-wider">v2.4</span>
            </div>
          </div>
        </div>

        {/* Fleet health status pill (Desktop) */}
        <div className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-400 pulse-radar-online" />
            <span>{onlineServers} Online</span>
          </div>
          {warningServers > 0 && (
            <div className="flex items-center gap-1.5 text-amber-400 font-medium border-l border-slate-700 pl-2">
              <span>{warningServers} Warning</span>
            </div>
          )}
          <span className="text-slate-500">•</span>
          <span className="text-slate-400 font-mono text-[11px]">{servers.length} Fleet Nodes</span>
        </div>
      </div>

      {/* Global Search */}
      <div className="flex-1 max-w-xs md:max-w-md hidden md:block">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari server, IP, container, webhook..."
            className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-900/90 border border-slate-800 focus:border-cyan-500/50 focus:bg-slate-900 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Actions & Profile Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* WebSSH Quick Launch */}
        <Button
          variant="glass"
          size="sm"
          onClick={onOpenTerminal}
          leftIcon={<Terminal className="w-3.5 h-3.5 text-cyan-400" />}
          className="hidden sm:inline-flex text-xs"
        >
          WebSSH
        </Button>

        {/* Add Project Deploy */}
        {activeUser.role !== 'client' && (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenNewProject}
            leftIcon={<Radio className="w-3.5 h-3.5 text-indigo-400" />}
            className="hidden xl:inline-flex text-xs"
          >
            New CI/CD
          </Button>
        )}

        {/* Add Server Primary */}
        {activeUser.role !== 'client' && (
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenAddServer}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs shadow-cyan-500/30 px-2.5 sm:px-3 py-1.5"
          >
            <span className="hidden sm:inline">Add Server</span>
            <span className="sm:hidden">Server</span>
          </Button>
        )}

        {/* Notifications Popover */}
        <NotificationBellPopover />

        {/* User Profile & Actions Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="flex items-center gap-2 p-1 sm:p-1.5 sm:pl-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition cursor-pointer text-left"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
              {activeUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-semibold text-slate-200 truncate max-w-[100px]">{activeUser.name.split(' ')[0]}</p>
              <p className="text-[10px] text-cyan-400 uppercase font-mono font-bold tracking-wider">{activeUser.role}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5 hidden sm:block" />
          </button>

          {showRoleDropdown && (
            <div className="absolute right-0 mt-2 w-64 bg-[#0e1626] border border-slate-700/80 rounded-2xl shadow-2xl p-2.5 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-2 border-b border-slate-800 mb-2">
                <p className="text-xs font-bold text-slate-200">{activeUser.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{activeUser.email}</p>
              </div>

              <div className="space-y-1">
                {onOpenProfile && (
                  <button
                    onClick={() => {
                      onOpenProfile();
                      setShowRoleDropdown(false);
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-slate-800/80 text-left text-xs font-medium text-slate-200 transition cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Profil & Kata Sandi</span>
                  </button>
                )}

                {onOpenSettings && (
                  <button
                    onClick={() => {
                      onOpenSettings();
                      setShowRoleDropdown(false);
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-slate-800/80 text-left text-xs font-medium text-slate-200 transition cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Pengaturan Sistem</span>
                  </button>
                )}

                <div className="my-1 border-t border-slate-800" />

                <button
                  onClick={() => {
                    switchUserRole('superadmin');
                    setShowRoleDropdown(false);
                  }}
                  className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-800/80 text-left transition cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> Superadmin Mode
                  </p>
                  {activeUser.role === 'superadmin' && <span className="h-2 w-2 rounded-full bg-cyan-400" />}
                </button>

                <button
                  onClick={() => {
                    switchUserRole('client');
                    setShowRoleDropdown(false);
                  }}
                  className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-800/80 text-left transition cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-purple-400" /> Client Portal Mode
                  </p>
                  {activeUser.role === 'client' && <span className="h-2 w-2 rounded-full bg-purple-400" />}
                </button>
              </div>

              <div className="pt-2 mt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    setShowRoleDropdown(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out / Keluar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
