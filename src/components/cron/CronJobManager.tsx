import React, { useState } from 'react';
import { 
  Clock, 
  Plus, 
  Play, 
  Trash2, 
  RotateCw, 
  CheckCircle2, 
  AlertCircle, 
  Server as ServerIcon,
  Layers,
  Code
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { CronTask } from '@/types';
import { timeAgo } from '@/lib/utils';

export const CronJobManager: React.FC = () => {
  const { 
    servers, 
    cronTasks, 
    addCronTask, 
    deleteCronTask, 
    toggleCronTask, 
    runCronTaskNow, 
    showToast 
  } = useServerContext();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const [schedulePreset, setSchedulePreset] = useState('daily');
  const [customSchedule, setCustomSchedule] = useState('0 0 * * *');
  const [scheduleHuman, setScheduleHuman] = useState('Setiap hari pukul 00:00');
  const [command, setCommand] = useState('');
  const [user, setUser] = useState('root');
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);

  const handlePresetChange = (preset: string) => {
    setSchedulePreset(preset);
    if (preset === 'min') {
      setCustomSchedule('* * * * *');
      setScheduleHuman('Setiap menit (* * * * *)');
    } else if (preset === '15min') {
      setCustomSchedule('*/15 * * * *');
      setScheduleHuman('Setiap 15 menit');
    } else if (preset === 'hourly') {
      setCustomSchedule('0 * * * *');
      setScheduleHuman('Setiap jam pada menit ke-0');
    } else if (preset === 'daily') {
      setCustomSchedule('0 0 * * *');
      setScheduleHuman('Setiap hari pukul 00:00');
    } else if (preset === 'weekly') {
      setCustomSchedule('0 0 * * 0');
      setScheduleHuman('Setiap hari Minggu');
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName || !command) {
      showToast('error', 'Nama task dan Command wajib diisi');
      return;
    }

    addCronTask({
      serverId,
      name: taskName,
      schedule: customSchedule,
      scheduleHuman,
      command,
      user
    });

    setIsAddModalOpen(false);
    setTaskName('');
    setCommand('');
  };

  const handleRunNow = async (id: string) => {
    setRunningTaskId(id);
    await runCronTaskNow(id);
    setRunningTaskId(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Clock className="w-6 h-6 text-amber-400" />
            <span>Manajemen Jadwal Tugas Berkala (Cron Jobs)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Jadwalkan eksekusi otomatis script pembersihan, sinkronisasi data, backup berkala, dan queue workers di server target.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs font-bold"
        >
          Add Cron Job
        </Button>
      </div>

      {/* Cron Tasks List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {cronTasks.map(task => (
          <Card key={task.id} glow="cyan" className="flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{task.name}</h3>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{task.serverName}</p>
                </div>
                <Badge variant={task.active ? 'success' : 'neutral'} size="sm" dot={task.active}>
                  {task.active ? 'Active' : 'Paused'}
                </Badge>
              </div>

              {/* Schedule and command */}
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Jadwal:</span>
                  <span className="font-semibold text-cyan-300 font-mono text-[11px]">{task.scheduleHuman}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Ekspresi:</span>
                  <span className="font-bold text-amber-300 font-mono text-[11px] bg-slate-950 px-1.5 py-0.5 rounded">
                    {task.schedule}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">User:</span>
                  <span className="font-mono text-slate-300">{task.user}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-mono block">Command Payload:</span>
                  <p className="text-[11px] font-mono text-cyan-200 bg-[#060a12] p-2 rounded-lg truncate">
                    {task.command}
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                <span>Terakhir jalan: <strong>{timeAgo(task.lastRunAt || '')}</strong></span>
                <span className="text-emerald-400 font-mono font-semibold">● Status OK</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="glass"
                  size="sm"
                  isLoading={runningTaskId === task.id}
                  onClick={() => handleRunNow(task.id)}
                  leftIcon={<Play className="w-3 h-3 text-cyan-400" />}
                  className="h-7 text-xs px-2.5"
                >
                  Run Now
                </Button>
                <button
                  onClick={() => toggleCronTask(task.id)}
                  className="text-[11px] text-slate-400 hover:text-white px-2 py-1 cursor-pointer"
                >
                  {task.active ? 'Pause' : 'Resume'}
                </button>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteCronTask(task.id)}
                className="h-7 w-7 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add Cron Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        size="md"
        title="Daftarkan Cron Job Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleAddSubmit}>
              Simpan Cron Task
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Task *</label>
            <input
              type="text"
              required
              value={taskName}
              onChange={e => setTaskName(e.target.value)}
              placeholder="e.g. Clean Temporary Log Files"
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

          {/* Schedule Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Preset Frekuensi</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handlePresetChange('min')}
                className={`p-2 text-xs rounded-lg border font-medium cursor-pointer ${
                  schedulePreset === 'min' ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300' : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                Setiap Menit
              </button>
              <button
                type="button"
                onClick={() => handlePresetChange('hourly')}
                className={`p-2 text-xs rounded-lg border font-medium cursor-pointer ${
                  schedulePreset === 'hourly' ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300' : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                Setiap Jam
              </button>
              <button
                type="button"
                onClick={() => handlePresetChange('daily')}
                className={`p-2 text-xs rounded-lg border font-medium cursor-pointer ${
                  schedulePreset === 'daily' ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300' : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                Harian (00:00)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Cron Expression *</label>
              <input
                type="text"
                required
                value={customSchedule}
                onChange={e => {
                  setCustomSchedule(e.target.value);
                  setScheduleHuman('Custom schedule: ' + e.target.value);
                }}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-amber-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Eksekusi Sebagai User</label>
              <input
                type="text"
                value={user}
                onChange={e => setUser(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Command Bash yang Dijalankan *</label>
            <textarea
              rows={3}
              required
              value={command}
              onChange={e => setCommand(e.target.value)}
              placeholder="find /tmp -type f -mtime +7 -delete"
              className="w-full p-2.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 text-cyan-200 focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
