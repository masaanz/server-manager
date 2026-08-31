import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Play, 
  Download, 
  Trash2, 
  Search, 
  Table as TableIcon,
  Zap,
  Code
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Tabs } from '@/components/common/Tabs';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

export const DatabaseExplorer: React.FC = () => {
  const { 
    servers, 
    databaseTables, 
    redisKeys, 
    loadRedisKeys,
    runSqlQuery, 
    triggerDatabaseDump, 
    deleteRedisKey, 
    flushRedisCache, 
    showToast 
  } = useServerContext();

  const [activeTab, setActiveTab] = useState<string>('sql');
  const [selectedServerId, setSelectedServerId] = useState(servers[0]?.id || '');
  const [sqlQuery, setSqlQuery] = useState('SELECT id, name, status, ip, os FROM Server LIMIT 10;');
  const [queryResults, setQueryResults] = useState<{ columns: string[]; rows: any[][]; durationMs: number } | null>(null);
  const [isExecutingSql, setIsExecutingSql] = useState(false);

  // Redis state
  const [redisSearch, setRedisSearch] = useState('');
  const [showFlushConfirm, setShowFlushConfirm] = useState(false);
  const [isDumping, setIsDumping] = useState(false);

  useEffect(() => {
    if (!selectedServerId && servers.length > 0) {
      setSelectedServerId(servers[0].id);
    }
  }, [servers, selectedServerId]);

  useEffect(() => {
    if (activeTab === 'redis' && selectedServerId) {
      loadRedisKeys(selectedServerId);
    }
  }, [activeTab, selectedServerId]);

  const tabs = [
    { id: 'sql', label: 'PostgreSQL / MySQL Explorer', icon: <Database className="w-3.5 h-3.5" />, badge: databaseTables.length || 4 },
    { id: 'redis', label: 'Redis Cache Explorer', icon: <Zap className="w-3.5 h-3.5" />, badge: redisKeys.length }
  ];

  const handleExecuteQuery = async () => {
    if (!sqlQuery) return;
    setIsExecutingSql(true);
    try {
      const res = await runSqlQuery(sqlQuery);
      setQueryResults(res);
    } catch (err: any) {
      showToast('error', 'SQL Query Error', err.message);
    } finally {
      setIsExecutingSql(false);
    }
  };

  const handleDump = async (tableName?: string) => {
    setIsDumping(true);
    await triggerDatabaseDump(tableName);
    setIsDumping(false);
  };

  const filteredRedisKeys = redisKeys.filter(k => 
    k.key.toLowerCase().includes(redisSearch.toLowerCase()) ||
    k.valuePreview.toLowerCase().includes(redisSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Database className="w-6 h-6 text-cyan-400" />
            <span>Database & Redis Cache Live Explorer</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspeksi tabel database, jalankan query SQL, ekspor snapshot dump (.sql), dan jelajahi memory cache Redis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedServerId}
            onChange={e => setSelectedServerId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none"
          >
            {servers.map(s => (
              <option key={s.id} value={s.id}>{s.locationFlag} {s.name}</option>
            ))}
            {servers.length === 0 && <option value="">Belum ada server</option>}
          </select>

          {activeTab === 'sql' ? (
            <Button
              variant="primary"
              size="sm"
              isLoading={isDumping}
              onClick={() => handleDump()}
              leftIcon={<Download className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              1-Click Full DB Dump (.sql)
            </Button>
          ) : (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowFlushConfirm(true)}
              leftIcon={<Trash2 className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Flush All Redis (FLUSHALL)
            </Button>
          )}
        </div>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: SQL Database Explorer */}
      {activeTab === 'sql' && (
        <div className="space-y-6">
          {/* Tables Overview Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { name: 'Server', engine: 'InnoDB / SQLite', rowCount: servers.length, dataSizeMb: 0.8 },
              { name: 'DockerContainer', engine: 'InnoDB / SQLite', rowCount: 12, dataSizeMb: 1.2 },
              { name: 'AppProject', engine: 'InnoDB / SQLite', rowCount: 4, dataSizeMb: 0.4 },
              { name: 'ActivityLog', engine: 'InnoDB / SQLite', rowCount: 48, dataSizeMb: 2.1 }
            ].map(table => (
              <Card key={table.name} glow="cyan" className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                    <TableIcon className="w-3.5 h-3.5 text-cyan-400" /> {table.name}
                  </span>
                  <Badge variant="cyan" size="sm">{table.engine}</Badge>
                </div>
                <div className="flex items-baseline justify-between text-xs pt-1">
                  <span className="text-slate-400">Total Rows:</span>
                  <span className="font-bold text-white font-mono">{table.rowCount.toLocaleString()}</span>
                </div>
                <div className="flex items-baseline justify-between text-[11px] text-slate-500 font-mono">
                  <span>Size: {table.dataSizeMb} MB</span>
                  <button
                    onClick={() => {
                      setSqlQuery(`SELECT * FROM ${table.name} LIMIT 10;`);
                      handleExecuteQuery();
                    }}
                    className="text-cyan-400 hover:underline cursor-pointer"
                  >
                    Select 10 rows →
                  </button>
                </div>
              </Card>
            ))}
          </div>

          {/* SQL Query Runner */}
          <Card className="p-0 overflow-hidden" glow="indigo">
            <div className="p-3.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-bold text-slate-200">Interactive SQL Query Runner</span>
              </div>
              <Button
                variant="primary"
                size="sm"
                isLoading={isExecutingSql}
                onClick={handleExecuteQuery}
                leftIcon={<Play className="w-3.5 h-3.5 text-slate-950" />}
                className="h-7 text-xs px-3 font-bold"
              >
                Execute Query (Ctrl+Enter)
              </Button>
            </div>

            <div className="p-3 bg-[#060a12]">
              <textarea
                rows={3}
                value={sqlQuery}
                onChange={e => setSqlQuery(e.target.value)}
                className="w-full p-2 text-xs font-mono text-cyan-200 bg-transparent border-none outline-none resize-none leading-relaxed"
              />
            </div>

            {/* Results Table */}
            {queryResults && (
              <div className="border-t border-slate-800">
                <div className="p-2.5 bg-slate-950/60 text-[11px] text-slate-400 font-mono flex items-center justify-between border-b border-slate-800">
                  <span>Output: {queryResults.rows.length} rows returned</span>
                  <span className="text-emerald-400 font-semibold">Execution time: {queryResults.durationMs}ms</span>
                </div>

                <div className="overflow-x-auto max-h-64 custom-scrollbar">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold">
                      <tr>
                        {queryResults.columns.map(col => (
                          <th key={col} className="p-2.5">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {queryResults.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/40">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-2.5 text-slate-300 truncate max-w-[200px]">{String(cell ?? '')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: Redis Cache Explorer */}
      {activeTab === 'redis' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={redisSearch}
                onChange={e => setRedisSearch(e.target.value)}
                placeholder="Cari Redis Key (e.g. sess:*, rate_limit:*)..."
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <div className="text-xs text-slate-400 font-mono">
              Total Keys: <strong className="text-cyan-300">{redisKeys.length}</strong>
            </div>
          </div>

          {/* Redis Keys Table */}
          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5">Key Name</th>
                    <th className="p-3.5">Data Type</th>
                    <th className="p-3.5">TTL (Time to Live)</th>
                    <th className="p-3.5">Memory</th>
                    <th className="p-3.5">Value Preview</th>
                    <th className="p-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredRedisKeys.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-mono text-xs">
                        Tidak ada Redis key aktif atau belum terkoneksi ke daemon Redis di VPS.
                      </td>
                    </tr>
                  ) : (
                    filteredRedisKeys.map(keyItem => (
                      <tr key={keyItem.key} className="hover:bg-slate-800/30 transition">
                        <td className="p-3.5 font-bold text-cyan-300">
                          {keyItem.key}
                        </td>
                        <td className="p-3.5">
                          <Badge variant="purple" size="sm">{keyItem.type}</Badge>
                        </td>
                        <td className="p-3.5 font-semibold text-slate-200">
                          {keyItem.ttlSeconds === -1 ? 'Persistent (No TTL)' : `${keyItem.ttlSeconds}s`}
                        </td>
                        <td className="p-3.5 text-slate-400">
                          {keyItem.memoryUsageBytes} B
                        </td>
                        <td className="p-3.5 text-slate-300 max-w-xs truncate">
                          {keyItem.valuePreview}
                        </td>
                        <td className="p-3.5 text-right font-sans">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteRedisKey(keyItem.key)}
                            className="h-7 w-7 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Flush Redis Confirm */}
      <ConfirmDialog
        isOpen={showFlushConfirm}
        onClose={() => setShowFlushConfirm(false)}
        onConfirm={async () => {
          await flushRedisCache();
          setShowFlushConfirm(false);
        }}
        title="Konfirmasi FLUSHALL Redis"
        message="PERINGATAN: Menjalankan FLUSHALL akan menghapus seluruh key dan sesi aktif di database Redis. Aksi ini tidak dapat dibatalkan."
        confirmText="Flush Redis Sekarang"
        variant="danger"
      />
    </div>
  );
};
