import React, { useState } from 'react';
import { 
  History, 
  Search, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle, 
  Info,
  Filter,
  UserCheck
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { timeAgo } from '@/lib/utils';
import { ActivityLog } from '@/types';

export const AuditLogViewer: React.FC = () => {
  const { activityLogs, showToast } = useServerContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filteredLogs = activityLogs.filter(log => {
    const matchesSearch = 
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.details && log.details.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = categoryFilter === 'all' || log.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const handleExportCSV = () => {
    const headers = 'ID,Timestamp,User,Role,Action,Category,Target,Status,Details,IPAddress\n';
    const rows = activityLogs.map(l => 
      `"${l.id}","${l.timestamp}","${l.user}","${l.userRole}","${l.action}","${l.category}","${l.target}","${l.status}","${l.details || ''}","${l.ipAddress || ''}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vortexops-audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    showToast('success', 'Audit Logs Berhasil Diexport ke CSV!');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <History className="w-6 h-6 text-cyan-400" />
            <span>Audit Trail & Activity Logs</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pencatatan riwayat setiap aksi pengguna, eksekusi deploy, edit konfigurasi, dan aktivitas keamanan.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCSV}
          leftIcon={<Download className="w-4 h-4" />}
          className="text-xs"
        >
          Export CSV
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari user, action, target, atau IP..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
        >
          <option value="all">Semua Kategori</option>
          <option value="deploy">Deploy & CI/CD</option>
          <option value="server">Server Management</option>
          <option value="docker">Docker Operations</option>
          <option value="security">Security & Firewall</option>
          <option value="backup">Backup & Restore</option>
        </select>
      </div>

      {/* Logs Table */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Status & Waktu</th>
                <th className="p-3.5">Pengguna & Peran</th>
                <th className="p-3.5">Aksi yang Dilakukan</th>
                <th className="p-3.5">Kategori</th>
                <th className="p-3.5">Target Entitas</th>
                <th className="p-3.5">Rincian</th>
                <th className="p-3.5 text-right">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-800/30 transition">
                  <td className="p-3.5">
                    <div className="flex items-center gap-2">
                      {log.status === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : log.status === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : log.status === 'danger' ? (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-200">{timeAgo(log.timestamp)}</p>
                        <p className="text-[10px] font-mono text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <p className="font-bold text-white">{log.user}</p>
                    <p className="text-[10px] font-mono text-cyan-400">{log.userRole}</p>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-200">
                    {log.action}
                  </td>
                  <td className="p-3.5">
                    <Badge variant={log.category === 'deploy' ? 'cyan' : log.category === 'security' ? 'danger' : 'neutral'} size="sm">
                      {log.category}
                    </Badge>
                  </td>
                  <td className="p-3.5 font-mono text-slate-300 font-semibold truncate max-w-[200px]">
                    {log.target}
                  </td>
                  <td className="p-3.5 text-slate-400 text-[11px] max-w-[240px] truncate">
                    {log.details || '-'}
                  </td>
                  <td className="p-3.5 text-right font-mono text-slate-400">
                    {log.ipAddress || '127.0.0.1'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
