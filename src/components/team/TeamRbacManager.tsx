import React, { useState } from 'react';
import { 
  Users, 
  Key, 
  UserPlus, 
  Plus, 
  ShieldCheck, 
  Lock, 
  Trash2, 
  Search, 
  CheckCircle2, 
  Clock, 
  Server as ServerIcon,
  Layers,
  Terminal
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { NewMemberModal } from './NewMemberModal';
import { NewApiTokenModal } from './NewApiTokenModal';
import { TeamMember, ApiToken } from '@/types';

export const TeamRbacManager: React.FC = () => {
  const { teamMembers, apiTokens, deleteTeamMember, revokeApiToken, showToast } = useServerContext();

  const [activeTab, setActiveTab] = useState<'members' | 'tokens'>('members');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);

  const filteredMembers = teamMembers.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTokens = apiTokens.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-indigo-400" />
            <span>Team RBAC & API Tokens Vault</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kelola hak akses tim DevOps, pembatasan scope server per anggota, dan personal access tokens untuk integrasi CLI/CI/CD.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'members' ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsMemberModalOpen(true)}
              leftIcon={<UserPlus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Undang Anggota Tim
            </Button>
          ) : (
            <Button
              variant="accent"
              size="sm"
              onClick={() => setIsTokenModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Generate New API Token
            </Button>
          )}
        </div>
      </div>

      {/* Tab Switcher & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            onClick={() => setActiveTab('members')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'members'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Anggota Tim ({teamMembers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('tokens')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'tokens'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>API Access Tokens ({apiTokens.length})</span>
          </button>
        </div>

        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={activeTab === 'members' ? "Cari anggota tim (nama, email, role)..." : "Cari token API..."}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* View: Team Members Table */}
      {activeTab === 'members' && (
        <Card className="p-0 overflow-hidden" glow="indigo">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">User</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">2FA Auth</th>
                  <th className="p-3.5">Server Scope</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filteredMembers.map(member => (
                  <tr key={member.id} className="hover:bg-slate-800/30 transition">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={member.avatarUrl}
                          alt={member.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-white text-xs">{member.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <Badge
                        variant={
                          member.role === 'superadmin' ? 'purple' :
                          member.role === 'devops' ? 'cyan' :
                          member.role === 'developer' ? 'info' : 'outline'
                        }
                        size="sm"
                      >
                        {member.role.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-3.5">
                      <span className={`text-[11px] flex items-center gap-1 font-semibold ${
                        member.twoFactorEnabled ? 'text-emerald-400' : 'text-slate-500'
                      }`}>
                        <ShieldCheck className="w-3.5 h-3.5" /> {member.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-300 font-mono text-[11px]">
                      {member.role === 'superadmin' ? (
                        <span className="text-cyan-400 font-bold">All Servers (Global)</span>
                      ) : (
                        <span>{member.assignedServerIds?.length || 0} Dedicated Nodes</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <Badge variant="success" size="sm" dot>
                        Active
                      </Badge>
                    </td>
                    <td className="p-3.5 text-right">
                      {member.role !== 'superadmin' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteTeamMember(member.id)}
                          className="h-7 w-7 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* View: API Tokens Vault */}
      {activeTab === 'tokens' && (
        <Card className="p-0 overflow-hidden" glow="indigo">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Token Name</th>
                  <th className="p-3.5">Key Secret</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Permissions</th>
                  <th className="p-3.5">Expires</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filteredTokens.map(tok => (
                  <tr key={tok.id} className="hover:bg-slate-800/30 transition">
                    <td className="p-3.5 font-bold text-white">
                      {tok.name}
                      <div className="text-[10px] text-slate-500 font-mono font-normal">Created: {tok.createdAt}</div>
                    </td>
                    <td className="p-3.5 font-mono text-cyan-300">
                      {tok.tokenMasked}
                    </td>
                    <td className="p-3.5">
                      <Badge variant="purple" size="sm">
                        {tok.role}
                      </Badge>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1">
                        {tok.permissions.map(p => (
                          <span key={p} className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[10px]">
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-300 font-mono text-[11px]">
                      {tok.expiresAt}
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => revokeApiToken(tok.id)}
                        className="text-xs text-rose-400 hover:bg-rose-500/10 font-mono"
                      >
                        Revoke
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modals */}
      <NewMemberModal
        isOpen={isMemberModalOpen}
        onClose={() => setIsMemberModalOpen(false)}
      />

      <NewApiTokenModal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
      />
    </div>
  );
};
