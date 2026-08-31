import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FileCode, 
  FileText, 
  Plus, 
  Upload, 
  Download, 
  Trash2, 
  Save, 
  ChevronRight, 
  ArrowLeft,
  RefreshCw
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { RemoteFileItem } from '@/types';
import { formatBytes } from '@/lib/utils';
import { api } from '@/lib/api';

export const RemoteFileManager: React.FC = () => {
  const { 
    servers, 
    remoteFiles, 
    loadRemoteFiles,
    saveRemoteFile, 
    createRemoteFile, 
    deleteRemoteFile, 
    showToast 
  } = useServerContext();

  const [selectedServerId, setSelectedServerId] = useState(servers[0]?.id || '');
  const [currentPath, setCurrentPath] = useState('/var/www');
  const [selectedFile, setSelectedFile] = useState<RemoteFileItem | null>(null);
  const [fileContent, setFileContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // New File/Folder modal
  const [isNewItemModalOpen, setIsNewItemModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [isDir, setIsDir] = useState(false);

  // Update selected server when servers load
  useEffect(() => {
    if (!selectedServerId && servers.length > 0) {
      setSelectedServerId(servers[0].id);
    }
  }, [servers, selectedServerId]);

  // Load files whenever selected server or path changes
  useEffect(() => {
    if (selectedServerId) {
      setIsLoading(true);
      loadRemoteFiles(selectedServerId, currentPath).finally(() => setIsLoading(false));
    }
  }, [selectedServerId, currentPath]);

  const handleOpenFile = async (file: RemoteFileItem) => {
    if (file.isDir) {
      setCurrentPath(file.path);
      setSelectedFile(null);
    } else {
      setSelectedFile(file);
      try {
        const res = await api.readFile(selectedServerId, file.path);
        setFileContent(res.content);
      } catch {
        setFileContent(file.content || `# Content of ${file.name}\n\n# Loaded via SFTP bridge.`);
      }
    }
  };

  const handleSaveContent = async () => {
    if (!selectedFile) return;
    setIsSaving(true);
    await saveRemoteFile(selectedFile.path, fileContent);
    setIsSaving(false);
  };

  const handleCreateNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName) return;

    await createRemoteFile(newItemName, isDir);
    setIsNewItemModalOpen(false);
    setNewItemName('');
  };

  const handleDownload = (file: RemoteFileItem) => {
    const blob = new Blob([fileContent || file.content || ''], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    showToast('success', `Mengunduh ${file.name}`);
  };

  const handleGoUp = () => {
    if (currentPath === '/' || currentPath === '') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const parentPath = '/' + parts.join('/');
    setCurrentPath(parentPath || '/');
    setSelectedFile(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Folder className="w-6 h-6 text-amber-400" />
            <span>Remote SFTP File Manager & Config Editor</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Jelajahi berkas server, edit file konfigurasi (`.env`, `nginx.conf`, `docker-compose.yml`), dan buat file langsung.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Server selector */}
          <select
            value={selectedServerId}
            onChange={e => {
              setSelectedServerId(e.target.value);
              setSelectedFile(null);
            }}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none"
          >
            {servers.map(s => (
              <option key={s.id} value={s.id}>{s.locationFlag} {s.name}</option>
            ))}
            {servers.length === 0 && <option value="">Belum ada server terdaftar</option>}
          </select>

          <Button
            variant="glass"
            size="sm"
            onClick={() => {
              setIsLoading(true);
              loadRemoteFiles(selectedServerId, currentPath).finally(() => setIsLoading(false));
            }}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-xs"
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsNewItemModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs font-bold"
          >
            New File/Folder
          </Button>
        </div>
      </div>

      {/* Main File Manager Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: File Explorer Tree & List */}
        <Card className="lg:col-span-1 p-0 overflow-hidden flex flex-col h-[560px]">
          {/* Breadcrumb Path Bar */}
          <div className="p-3 bg-slate-950/90 border-b border-slate-800 flex items-center gap-1.5 text-xs font-mono text-slate-300 overflow-x-auto custom-scrollbar">
            <button
              onClick={() => setCurrentPath('/var/www')}
              className="text-slate-500 hover:text-cyan-300 cursor-pointer"
            >
              /var/www
            </button>
            <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
            <span className="text-cyan-300 font-bold truncate">{currentPath}</span>
          </div>

          {/* File list */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50 p-1.5 custom-scrollbar">
            {currentPath !== '/' && (
              <div
                onClick={handleGoUp}
                className="p-2 rounded-lg hover:bg-slate-800/60 flex items-center gap-2 text-xs text-slate-400 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>.. (Ke direktori atas)</span>
              </div>
            )}

            {remoteFiles.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500 font-mono">
                {isLoading ? 'Membaca direktori via SSH...' : 'Direktori kosong atau belum ada server dipilih.'}
              </div>
            )}

            {remoteFiles.map(file => {
              const isSelected = selectedFile?.path === file.path;
              return (
                <div
                  key={file.id || file.path}
                  onClick={() => handleOpenFile(file)}
                  className={`p-2.5 rounded-xl flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30'
                      : 'hover:bg-slate-800/50 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {file.isDir ? (
                      <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : file.name.endsWith('.yml') || file.name.endsWith('.json') || file.name.startsWith('.') ? (
                      <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate font-mono font-medium">{file.name}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-500 font-mono">
                      {file.isDir ? 'DIR' : formatBytes(file.sizeBytes)}
                    </span>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        deleteRemoteFile(file.id || file.path);
                      }}
                      className="text-slate-600 hover:text-rose-400 p-0.5 rounded cursor-pointer"
                      title="Hapus item"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Info */}
          <div className="p-2.5 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-500 font-mono flex items-center justify-between">
            <span>{remoteFiles.length} item</span>
            <span>SSH SFTP</span>
          </div>
        </Card>

        {/* Right: In-Browser Editor */}
        <Card className="lg:col-span-2 p-0 overflow-hidden flex flex-col h-[560px]" glow="cyan">
          {selectedFile ? (
            <>
              {/* Editor Header */}
              <div className="p-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-xs font-mono font-bold text-white truncate">{selectedFile.path}</span>
                  <span className="text-[10px] font-mono text-slate-500">({selectedFile.permissions || '644'})</span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => handleDownload(selectedFile)}
                    leftIcon={<Download className="w-3 h-3" />}
                    className="h-7 text-xs px-2"
                  >
                    Download
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={isSaving}
                    onClick={handleSaveContent}
                    leftIcon={<Save className="w-3 h-3" />}
                    className="h-7 text-xs px-3 font-bold"
                  >
                    Simpan Perubahan
                  </Button>
                </div>
              </div>

              {/* Code Textarea */}
              <div className="flex-1 bg-[#060a12] p-4 font-mono text-xs text-cyan-200 overflow-hidden flex flex-col">
                <textarea
                  value={fileContent}
                  onChange={e => setFileContent(e.target.value)}
                  className="w-full flex-1 bg-transparent resize-none border-none outline-none custom-scrollbar leading-relaxed font-mono select-text"
                  spellCheck={false}
                />
              </div>

              {/* Editor Status Bar */}
              <div className="p-2 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-400 font-mono flex items-center justify-between">
                <span>UTF-8 • {fileContent.split('\n').length} lines</span>
                <span>Diperbarui: {selectedFile.modifiedAt || 'Sekarang'}</span>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-2 p-6 text-center">
              <FileCode className="w-10 h-10 text-slate-700 mb-2" />
              <h4 className="text-sm font-bold text-slate-400">Pilih berkas dari panel sebelah kiri</h4>
              <p className="text-xs text-slate-500 max-w-sm">
                Klik file `.env`, `docker-compose.yml`, atau file konfigurasi lainnya untuk membuka editor langsung.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* New Item Modal */}
      <Modal
        isOpen={isNewItemModalOpen}
        onClose={() => setIsNewItemModalOpen(false)}
        size="sm"
        title="Buat Berkas / Direktori Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsNewItemModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleCreateNewItem}>
              Buat Item
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateNewItem} className="space-y-3">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900 border border-slate-800 rounded-xl mb-3">
            <button
              type="button"
              onClick={() => setIsDir(false)}
              className={`py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                !isDir ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
              }`}
            >
              File Baru
            </button>
            <button
              type="button"
              onClick={() => setIsDir(true)}
              className={`py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                isDir ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
              }`}
            >
              Folder / Direktori
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Nama {isDir ? 'Folder' : 'File'} *
            </label>
            <input
              type="text"
              required
              value={newItemName}
              onChange={e => setNewItemName(e.target.value)}
              placeholder={isDir ? 'uploads' : 'config.json'}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
