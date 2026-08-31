import React, { useState } from 'react';
import { 
  Zap, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  Terminal, 
  Plus, 
  Trash2, 
  Layers, 
  Clock,
  Sparkles,
  Server as ServerIcon,
  Code
} from 'lucide-react';
import { useServerContext, ScriptExecutionResult } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ScriptTemplate } from '@/types';

export const BulkScriptRunner: React.FC = () => {
  const { servers, scriptTemplates, runScriptOnServers, addScriptTemplate, deleteScriptTemplate, showToast } = useServerContext();

  const [selectedTemplate, setSelectedTemplate] = useState<ScriptTemplate>(scriptTemplates[0]);
  const [customCommand, setCustomCommand] = useState(scriptTemplates[0].command);
  const [selectedServerIds, setSelectedServerIds] = useState<string[]>(servers.map(s => s.id));
  const [filterTag, setFilterTag] = useState<string>('all');
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<ScriptExecutionResult[]>([]);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  const allTags = Array.from(new Set(servers.flatMap(s => s.tags)));

  const handleSelectTemplate = (template: ScriptTemplate) => {
    setSelectedTemplate(template);
    setCustomCommand(template.command);
  };

  const handleFilterByTag = (tag: string) => {
    setFilterTag(tag);
    if (tag === 'all') {
      setSelectedServerIds(servers.map(s => s.id));
    } else {
      setSelectedServerIds(servers.filter(s => s.tags.includes(tag)).map(s => s.id));
    }
  };

  const toggleSelectServer = (id: string) => {
    setSelectedServerIds(prev => 
      prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]
    );
  };

  const handleExecute = async () => {
    if (selectedServerIds.length === 0) {
      showToast('error', 'Pilih minimal 1 server target');
      return;
    }

    setIsRunning(true);
    setResults([]);

    await runScriptOnServers(
      selectedServerIds,
      customCommand,
      selectedTemplate.name,
      (updatedResults) => {
        setResults([...updatedResults]);
      }
    );

    setIsRunning(false);
  };

  const handleSaveAsTemplate = () => {
    if (!newTemplateName) {
      showToast('error', 'Masukkan nama template');
      return;
    }
    addScriptTemplate({
      name: newTemplateName,
      description: 'Custom bash automation script created by user.',
      category: 'custom',
      command: customCommand
    });
    setNewTemplateName('');
    setIsSavingTemplate(false);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-amber-400" />
            <span>Bulk Remote Script Runner & Batch Ops</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Jalankan custom Bash script atau update massal (`apt-get upgrade`) ke puluhan server target secara simultan.
          </p>
        </div>
      </div>

      {/* Main Runner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Script Templates & Editor */}
        <div className="lg:col-span-2 space-y-4">
          {/* Template Selector Pills */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Pilih Template Script</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSavingTemplate(!isSavingTemplate)}
                className="text-xs text-cyan-400 p-0 h-auto"
              >
                + Simpan Script Ini
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {scriptTemplates.map(template => {
                const isSelected = selectedTemplate.id === template.id;
                return (
                  <div
                    key={template.id}
                    onClick={() => handleSelectTemplate(template)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-cyan-500/10 border-cyan-500/50 shadow-md shadow-cyan-950/40'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <h4 className={`text-xs font-bold ${isSelected ? 'text-cyan-300' : 'text-white'}`}>
                          {template.name}
                        </h4>
                        <Badge variant={template.category === 'maintenance' ? 'cyan' : template.category === 'docker' ? 'purple' : 'neutral'} size="sm">
                          {template.category}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{template.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Save Template Inline Form */}
            {isSavingTemplate && (
              <div className="mt-3 p-3 rounded-xl bg-slate-900 border border-slate-700 flex items-center gap-2">
                <input
                  type="text"
                  value={newTemplateName}
                  onChange={e => setNewTemplateName(e.target.value)}
                  placeholder="Nama template baru (e.g. Restart Nginx & PHP-FPM)..."
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none"
                />
                <Button variant="primary" size="sm" onClick={handleSaveAsTemplate} className="text-xs">
                  Simpan
                </Button>
              </div>
            )}
          </Card>

          {/* Bash Code Editor */}
          <Card>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200">Bash Command Payload</span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">Bash Script • Executed via SSH</span>
            </div>

            <textarea
              rows={9}
              value={customCommand}
              onChange={e => setCustomCommand(e.target.value)}
              className="w-full p-3.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 focus:border-cyan-500 text-cyan-200 focus:outline-none leading-relaxed custom-scrollbar"
            />
          </Card>
        </div>

        {/* Right: Target Server Selector & Execute Button */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ServerIcon className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200">Target Server ({selectedServerIds.length}/{servers.length})</span>
              </div>
              <button
                onClick={() => {
                  if (selectedServerIds.length === servers.length) setSelectedServerIds([]);
                  else setSelectedServerIds(servers.map(s => s.id));
                }}
                className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
              >
                {selectedServerIds.length === servers.length ? 'Batal Semua' : 'Pilih Semua'}
              </button>
            </div>

            {/* Tag Quick Filter */}
            <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-2 mb-3 border-b border-slate-800">
              <button
                onClick={() => handleFilterByTag('all')}
                className={`px-2 py-0.5 text-[10px] rounded font-medium cursor-pointer ${
                  filterTag === 'all' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                All
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => handleFilterByTag(tag)}
                  className={`px-2 py-0.5 text-[10px] rounded font-medium cursor-pointer whitespace-nowrap ${
                    filterTag === tag ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>

            {/* Server Checklist */}
            <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
              {servers.map(srv => {
                const isSelected = selectedServerIds.includes(srv.id);
                return (
                  <div
                    key={srv.id}
                    onClick={() => toggleSelectServer(srv.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-cyan-500/40 text-slate-100'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded border-slate-700 bg-slate-900 text-cyan-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{srv.name}</p>
                        <p className="text-[10px] font-mono text-slate-500">{srv.ip}</p>
                      </div>
                    </div>
                    <Badge variant={srv.status === 'online' ? 'success' : 'warning'} size="sm">
                      {srv.status}
                    </Badge>
                  </div>
                );
              })}
            </div>

            {/* Execute Button */}
            <div className="mt-4 pt-3 border-t border-slate-800">
              <Button
                variant="primary"
                size="lg"
                onClick={handleExecute}
                isLoading={isRunning}
                disabled={selectedServerIds.length === 0}
                leftIcon={<Play className="w-4 h-4 text-slate-950" />}
                className="w-full font-bold shadow-cyan-500/30"
              >
                Jalankan Script ({selectedServerIds.length} Server)
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Execution Results Output Console */}
      {results.length > 0 && (
        <Card className="border-cyan-500/30">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Output Eksekusi Batch Parallel</h3>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-emerald-400 font-semibold">
                ✓ {results.filter(r => r.status === 'success').length} Berhasil
              </span>
              {results.filter(r => r.status === 'failed').length > 0 && (
                <span className="text-rose-400 font-semibold">
                  ✗ {results.filter(r => r.status === 'failed').length} Gagal
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map(res => (
              <div key={res.serverId} className="rounded-xl bg-[#060a12] border border-slate-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-white">{res.serverName}</span>
                    <span className="text-[10px] font-mono text-slate-400">({res.serverIp})</span>
                  </div>
                  <Badge variant={res.status === 'success' ? 'success' : res.status === 'running' ? 'warning' : 'danger'} size="sm" dot>
                    {res.status} {res.durationMs ? `(${res.durationMs}ms)` : ''}
                  </Badge>
                </div>

                <div className="h-44 overflow-y-auto font-mono text-[11px] space-y-0.5 custom-scrollbar text-slate-300">
                  {res.output.map((line, idx) => (
                    <div key={idx} className={line.includes('❌') ? 'text-rose-400 font-bold' : line.includes('✅') ? 'text-emerald-300 font-bold' : ''}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
