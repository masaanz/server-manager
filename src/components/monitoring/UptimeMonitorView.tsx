import React, { useState } from 'react';
import { 
  Activity, 
  Plus, 
  Trash2, 
  Play, 
  RotateCw, 
  CheckCircle2, 
  AlertTriangle, 
  Bell, 
  Send, 
  Globe, 
  ShieldCheck,
  Zap,
  Clock
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Tabs } from '@/components/common/Tabs';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { UptimeProbe, AlertChannel } from '@/types';
import { timeAgo } from '@/lib/utils';

export const UptimeMonitorView: React.FC = () => {
  const { 
    uptimeProbes, 
    alertChannels, 
    addUptimeProbe, 
    deleteUptimeProbe, 
    checkUptimeProbeNow, 
    addAlertChannel, 
    testAlertNotification, 
    showToast 
  } = useServerContext();

  const [activeTab, setActiveTab] = useState<string>('probes');
  const [isAddProbeModalOpen, setIsAddProbeModalOpen] = useState(false);
  const [probeName, setProbeName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [probeType, setProbeType] = useState<UptimeProbe['type']>('http');
  const [intervalMinutes, setIntervalMinutes] = useState(1);

  // Alert channel state
  const [isAddChannelModalOpen, setIsAddChannelModalOpen] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelType, setChannelType] = useState<AlertChannel['type']>('telegram');
  const [targetAddress, setTargetAddress] = useState('');

  const [testingProbeId, setTestingProbeId] = useState<string | null>(null);
  const [testingChannelId, setTestingChannelId] = useState<string | null>(null);

  const tabs = [
    { id: 'probes', label: 'Uptime Probes & SLA', icon: <Activity className="w-3.5 h-3.5" />, badge: uptimeProbes.length },
    { id: 'channels', label: 'Kanal Notifikasi (Telegram / Discord / Slack)', icon: <Bell className="w-3.5 h-3.5" />, badge: alertChannels.length }
  ];

  const handleAddProbe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!probeName || !targetUrl) {
      showToast('error', 'Nama dan Target URL wajib diisi');
      return;
    }

    addUptimeProbe({
      name: probeName,
      targetUrl,
      type: probeType,
      intervalMinutes: Number(intervalMinutes)
    });

    setIsAddProbeModalOpen(false);
    setProbeName('');
    setTargetUrl('');
  };

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelName || !targetAddress) {
      showToast('error', 'Semua field wajib diisi');
      return;
    }

    addAlertChannel({
      name: channelName,
      type: channelType,
      targetAddress,
      events: ['server_down', 'deploy_failed', 'high_load']
    });

    setIsAddChannelModalOpen(false);
    setChannelName('');
    setTargetAddress('');
  };

  const handleCheckProbe = async (id: string) => {
    setTestingProbeId(id);
    await checkUptimeProbeNow(id);
    setTestingProbeId(null);
  };

  const handleTestChannel = async (id: string) => {
    setTestingChannelId(id);
    await testAlertNotification(id);
    setTestingChannelId(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-emerald-400" />
            <span>Uptime Monitoring, SLA & Incident Alerts</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pantau ketersediaan aplikasi secara live setiap 1-5 menit dengan SLA 90 hari dan pengiriman notifikasi otomatis ke Telegram / Discord.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'probes' ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddProbeModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Add Uptime Probe
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddChannelModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              Connect Alert Channel
            </Button>
          )}
        </div>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: Uptime Probes */}
      {activeTab === 'probes' && (
        <div className="space-y-4">
          {uptimeProbes.map(probe => (
            <Card key={probe.id} glow="emerald" className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{probe.name}</h3>
                    <Badge variant={probe.status === 'operational' ? 'success' : 'danger'} size="sm" dot pulse={probe.status === 'operational'}>
                      {probe.status}
                    </Badge>
                  </div>
                  <p className="text-xs font-mono text-cyan-300 mt-0.5">{probe.targetUrl}</p>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono">
                  <div className="text-right">
                    <span className="text-slate-500 block text-[10px]">Response Time</span>
                    <span className="font-bold text-emerald-400">{probe.responseTimeMs}ms</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[10px]">SLA 90-Hari</span>
                    <span className="font-bold text-white">{probe.uptime90DaysPercent}%</span>
                  </div>
                  <Button
                    variant="glass"
                    size="sm"
                    isLoading={testingProbeId === probe.id}
                    onClick={() => handleCheckProbe(probe.id)}
                    className="h-7 text-xs px-2.5"
                  >
                    Check Now
                  </Button>
                </div>
              </div>

              {/* Uptime History Bars (like BetterUptime / StatusPage) */}
              <div className="space-y-1 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>90 hari lalu</span>
                  <span className="text-emerald-400 font-semibold">100% Operational Today</span>
                  <span>Hari ini</span>
                </div>
                <div className="flex items-center gap-1">
                  {probe.historyBars.map((bar, idx) => (
                    <div
                      key={idx}
                      className={`h-6 flex-1 rounded-sm transition-all hover:scale-110 ${
                        bar === 'operational'
                          ? 'bg-emerald-500/80 hover:bg-emerald-400'
                          : bar === 'degraded'
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      title={`Hari ke-${idx + 1}: ${bar.toUpperCase()}`}
                    />
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 2: Alert Channels */}
      {activeTab === 'channels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alertChannels.map(channel => (
            <Card key={channel.id} glow="indigo" className="space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{channel.name}</h4>
                      <Badge variant="purple" size="sm">{channel.type.toUpperCase()}</Badge>
                    </div>
                  </div>
                  <Badge variant="success" size="sm" dot>Active</Badge>
                </div>

                <div className="p-2.5 rounded-xl bg-[#060a12] border border-slate-800 text-xs font-mono text-cyan-300 mt-3 truncate">
                  {channel.targetAddress}
                </div>

                <div className="mt-3">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Trigger Events:</span>
                  <div className="flex flex-wrap gap-1">
                    {channel.events.map(ev => (
                      <span key={ev} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                        #{ev}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <Button
                  variant="glass"
                  size="sm"
                  isLoading={testingChannelId === channel.id}
                  onClick={() => handleTestChannel(channel.id)}
                  leftIcon={<Send className="w-3 h-3 text-cyan-400" />}
                  className="text-xs h-7 px-3"
                >
                  Test Notification
                </Button>
                <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Ready
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Probe Modal */}
      <Modal
        isOpen={isAddProbeModalOpen}
        onClose={() => setIsAddProbeModalOpen(false)}
        size="md"
        title="Daftarkan Uptime Health Probe Baru"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddProbeModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleAddProbe}>
              Aktifkan Monitoring
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddProbe} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Layanan / Monitor *</label>
            <input
              type="text"
              required
              value={probeName}
              onChange={e => setProbeName(e.target.value)}
              placeholder="e.g. Production API Gateway Healthcheck"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target URL / Host Endpoint *</label>
            <input
              type="text"
              required
              value={targetUrl}
              onChange={e => setTargetUrl(e.target.value)}
              placeholder="https://api.vortexops.io/health"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tipe Probe</label>
              <select
                value={probeType}
                onChange={e => setProbeType(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="http">HTTP(s) Status Check</option>
                <option value="tcp">TCP Port Connect</option>
                <option value="ping">ICMP Ping</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Interval Ping</label>
              <select
                value={intervalMinutes}
                onChange={e => setIntervalMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value={1}>Setiap 1 menit</option>
                <option value={5}>Setiap 5 menit</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Add Alert Channel Modal */}
      <Modal
        isOpen={isAddChannelModalOpen}
        onClose={() => setIsAddChannelModalOpen(false)}
        size="md"
        title="Hubungkan Kanal Notifikasi Alert"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddChannelModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleAddChannel}>
              Hubungkan Kanal
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddChannel} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Kanal *</label>
            <input
              type="text"
              required
              value={channelName}
              onChange={e => setChannelName(e.target.value)}
              placeholder="e.g. #devops-alert Discord"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Platform Notifikasi</label>
            <select
              value={channelType}
              onChange={e => setChannelType(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              <option value="telegram">Telegram Bot</option>
              <option value="discord">Discord Webhook</option>
              <option value="slack">Slack Incoming Webhook</option>
              <option value="email">Email SMTP</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Webhook URL / Chat ID *</label>
            <input
              type="text"
              required
              value={targetAddress}
              onChange={e => setTargetAddress(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
