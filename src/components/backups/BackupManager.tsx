import React, { useState } from 'react';
import { 
  Database, 
  Plus, 
  Play, 
  RotateCw, 
  Trash2, 
  Cloud, 
  CheckCircle2, 
  HardDrive, 
  Calendar,
  Layers,
  ArrowDownToLine
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { BackupJob } from '@/types';
import { timeAgo } from '@/lib/utils';

export const BackupManager: React.FC = () => {
  const { servers, backupJobs, addBackupJob, triggerBackupNow, restoreBackup, deleteBackupJob, showToast } = useServerContext();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [backupName, setBackupName] = useState('');
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const [backupType, setBackupType] = useState<BackupJob['type']>('database');
  const [schedule, setSchedule] = useState<BackupJob['schedule']>('daily');
  const [targetStorage, setTargetStorage] = useState<BackupJob['targetStorage']>('s3');
  const [retentionDays, setRetentionDays] = useState(30);
  const [s3Bucket, setS3Bucket] = useState('vortex-prod-backups');
  const [runningJobId, setRunningJobId] = useState<string | null>(null);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupName) {
      showToast('error', 'Nama backup wajib diisi');
      return;
    }

    addBackupJob({
      name: backupName,
      serverId,
      type: backupType,
      schedule,
      targetStorage,
      retentionDays: Number(retentionDays),
      s3Bucket
    });

    setIsAddModalOpen(false);
    setBackupName('');
  };

  const handleRunNow = async (job: BackupJob) => {
    setRunningJobId(job.id);
    await triggerBackupNow(job.id);
    setRunningJobId(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Database className="w-6 h-6 text-purple-400" />
            <span>Otomasi Backup & Pemulihan (S3 & R2 Vault)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Penjadwalan backup database & file web secara berkala langsung ke storage offsite (AWS S3, Cloudflare R2, MinIO).
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs font-bold"
        >
          Buat Jadwal Backup
        </Button>
      </div>

      {/* Backup Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {backupJobs.map(job => (
          <Card key={job.id} glow="indigo" className="flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{job.name}</h3>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{job.serverName}</p>
                </div>
                <Badge variant={job.status === 'running' ? 'warning' : 'purple'} size="sm" dot={job.status === 'running'}>
                  {job.status === 'running' ? 'Uploading...' : job.schedule}
                </Badge>
              </div>

              {/* Specs */}
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Tipe Data:</span>
                  <span className="font-semibold text-slate-200 uppercase font-mono">{job.type}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Target Storage:</span>
                  <span className="font-semibold text-cyan-300 font-mono flex items-center gap-1">
                    <Cloud className="w-3.5 h-3.5" /> {job.targetStorage.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Retensi:</span>
                  <span className="font-mono text-slate-200">{job.retentionDays} hari</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                  <span className="text-slate-500">Ukuran Terakhir:</span>
                  <span className="font-bold text-emerald-400 font-mono">{job.lastBackupSize}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mt-2">
                Backup terakhir: <strong className="text-slate-200">{timeAgo(job.lastBackupAt || '')}</strong>
              </p>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="glass"
                  size="sm"
                  isLoading={runningJobId === job.id}
                  onClick={() => handleRunNow(job)}
                  leftIcon={<Play className="w-3 h-3 text-cyan-400" />}
                  className="h-7 text-xs px-2.5"
                >
                  Backup Now
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => restoreBackup(job.id)}
                  leftIcon={<RotateCw className="w-3 h-3 text-amber-400" />}
                  className="h-7 text-xs px-2.5"
                >
                  Restore
                </Button>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteBackupJob(job.id)}
                className="h-7 w-7 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add Backup Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        size="md"
        title="Jadwalkan Backup Otomatis Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleAddSubmit}>
              Simpan Jadwal
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Jadwal Backup *</label>
            <input
              type="text"
              required
              value={backupName}
              onChange={e => setBackupName(e.target.value)}
              placeholder="e.g. Nightly Database Dump to AWS S3"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Server</label>
            <select
              value={serverId}
              onChange={e => setServerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.ip})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tipe Backup</label>
              <select
                value={backupType}
                onChange={e => setBackupType(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="database">Database (MySQL / Postgres)</option>
                <option value="files">Files & Uploads</option>
                <option value="full">Full Snapshot (DB + Files)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Frekuensi Jadwal</label>
              <select
                value={schedule}
                onChange={e => setSchedule(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="daily">Harian (Daily 02:00 AM)</option>
                <option value="weekly">Mingguan (Weekly Sunday)</option>
                <option value="monthly">Bulanan (Monthly 1st)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Penyimpanan Tujuan</label>
              <select
                value={targetStorage}
                onChange={e => setTargetStorage(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="s3">Amazon S3 Bucket</option>
                <option value="r2">Cloudflare R2</option>
                <option value="minio">MinIO Self-Hosted</option>
                <option value="local">Local Disk Backup</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Retensi (Hari)</label>
              <input
                type="number"
                value={retentionDays}
                onChange={e => setRetentionDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Bucket Name / Path</label>
            <input
              type="text"
              value={s3Bucket}
              onChange={e => setS3Bucket(e.target.value)}
              placeholder="vortex-backups-bucket"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
