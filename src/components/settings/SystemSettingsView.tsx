import React, { useState, useEffect } from 'react';
import { useServerContext } from '../../context/ServerContext';
import { api } from '../../lib/api';
import {
  Settings,
  Shield,
  Cloud,
  Mail,
  HardDrive,
  Activity,
  Download,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Send,
  Trash2,
  Lock,
  Globe,
  Sliders,
  Sparkles,
  Zap,
  Key,
  Eye,
  EyeOff,
  Cpu,
  Bot
} from 'lucide-react';

export const SystemSettingsView: React.FC = () => {
  const { systemSettings, updateSystemSettings, showToast, refreshAllData } = useServerContext();

  const [activeTab, setActiveTab] = useState<'general' | 'cloud_storage' | 'smtp_telegram' | 'thresholds' | 'ai_engine' | 'maintenance'>('general');

  // Form State
  const [formData, setFormData] = useState({
    platformName: 'VortexOps Enterprise',
    panelDomain: 'https://panel.vortexops.io',
    timezone: 'Asia/Jakarta (UTC+7)',
    
    // 🤖 AI DevOps Engine & LLM Gateway
    aiProvider: 'gemini',
    aiModel: 'gemini-3.5-flash',
    aiApiKey: '',
    aiCustomEndpoint: '',

    cloudflareApiToken: '',
    cloudflareZoneId: '',
    cloudflareEmail: '',
    s3Endpoint: '',
    s3Region: 'ap-southeast-1',
    s3Bucket: 'vortex-backups',
    s3AccessKey: '',
    s3SecretKey: '',
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPass: '',
    smtpSenderEmail: '',
    smtpTls: true,
    alertCpuPercent: 85,
    alertRamPercent: 90,
    alertDiskPercent: 85,
    telegramBotToken: '',
    telegramChatId: '',
    discordWebhookUrl: '',
    slackWebhookUrl: '',
    sessionTimeoutMinutes: 120,
    ipWhitelist: '',
    enforce2FA: false
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [isTestingDiscord, setIsTestingDiscord] = useState(false);
  const [isTestingSlack, setIsTestingSlack] = useState(false);
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [isPruning, setIsPruning] = useState(false);
  const [pruneDays, setPruneDays] = useState(90);
  const [showApiKey, setShowApiKey] = useState(false);
  const [useCustomModelInput, setUseCustomModelInput] = useState(false);

  useEffect(() => {
    if (systemSettings) {
      setFormData({
        platformName: systemSettings.platformName || 'VortexOps Enterprise',
        panelDomain: systemSettings.panelDomain || 'https://panel.vortexops.io',
        timezone: systemSettings.timezone || 'Asia/Jakarta (UTC+7)',
        aiProvider: systemSettings.aiProvider || 'gemini',
        aiModel: systemSettings.aiModel || 'gemini-3.5-flash',
        aiApiKey: systemSettings.aiApiKey || '',
        aiCustomEndpoint: systemSettings.aiCustomEndpoint || '',
        cloudflareApiToken: systemSettings.cloudflareApiToken || '',
        cloudflareZoneId: systemSettings.cloudflareZoneId || '',
        cloudflareEmail: systemSettings.cloudflareEmail || '',
        s3Endpoint: systemSettings.s3Endpoint || '',
        s3Region: systemSettings.s3Region || 'ap-southeast-1',
        s3Bucket: systemSettings.s3Bucket || 'vortex-backups',
        s3AccessKey: systemSettings.s3AccessKey || '',
        s3SecretKey: systemSettings.s3SecretKey || '',
        smtpHost: systemSettings.smtpHost || '',
        smtpPort: systemSettings.smtpPort || 587,
        smtpUser: systemSettings.smtpUser || '',
        smtpPass: systemSettings.smtpPass || '',
        smtpSenderEmail: systemSettings.smtpSenderEmail || '',
        smtpTls: systemSettings.smtpTls !== undefined ? systemSettings.smtpTls : true,
        alertCpuPercent: systemSettings.alertCpuPercent || 85,
        alertRamPercent: systemSettings.alertRamPercent || 90,
        alertDiskPercent: systemSettings.alertDiskPercent || 85,
        telegramBotToken: systemSettings.telegramBotToken || '',
        telegramChatId: systemSettings.telegramChatId || '',
        discordWebhookUrl: systemSettings.discordWebhookUrl || '',
        slackWebhookUrl: systemSettings.slackWebhookUrl || '',
        sessionTimeoutMinutes: systemSettings.sessionTimeoutMinutes || 120,
        ipWhitelist: systemSettings.ipWhitelist || '',
        enforce2FA: !!systemSettings.enforce2FA
      });
    }
  }, [systemSettings]);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleProviderChange = (provider: string) => {
    let defaultModel = 'gemini-3.5-flash';
    if (provider === 'claude') defaultModel = 'claude-4.6-sonnet';
    if (provider === 'openai') defaultModel = 'o3-mini';
    if (provider === 'deepseek') defaultModel = 'deepseek-reasoner';
    if (provider === 'ollama') defaultModel = 'llama3.3:70b';

    setFormData(prev => ({
      ...prev,
      aiProvider: provider,
      aiModel: defaultModel
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSystemSettings(formData);
      showToast('success', 'Pengaturan sistem berhasil disimpan ke database!');
    } catch (err: any) {
      showToast('error', 'Gagal menyimpan pengaturan', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestAi = async () => {
    setIsTestingAi(true);
    try {
      const res = await api.testAiConnection({
        provider: formData.aiProvider,
        model: formData.aiModel,
        apiKey: formData.aiApiKey,
        customEndpoint: formData.aiCustomEndpoint
      });
      if (res.success) {
        showToast('success', 'Koneksi AI Model Berhasil Terhubung!', res.message);
      } else {
        showToast('error', 'Gagal menghubungkan ke AI Model', res.message);
      }
    } catch (err: any) {
      showToast('error', 'Gagal menghubungkan ke endpoint AI', err.message);
    } finally {
      setIsTestingAi(false);
    }
  };

  const handleTestSmtp = async () => {
    setIsTestingSmtp(true);
    try {
      const res = await api.testSmtp({
        host: formData.smtpHost,
        port: Number(formData.smtpPort),
        user: formData.smtpUser,
        pass: formData.smtpPass,
        senderEmail: formData.smtpSenderEmail,
        tls: formData.smtpTls
      });
      if (res.success) {
        showToast('success', 'Email uji coba berhasil dikirim!', res.message);
      }
    } catch (err: any) {
      showToast('error', 'Koneksi SMTP Gagal', err.message);
    } finally {
      setIsTestingSmtp(false);
    }
  };

  const handleTestTelegram = async () => {
    setIsTestingTelegram(true);
    try {
      const res = await api.testTelegram({
        botToken: formData.telegramBotToken,
        chatId: formData.telegramChatId
      });
      if (res.success) {
        showToast('success', 'Pesan notifikasi berhasil terkirim ke Telegram!');
      }
    } catch (err: any) {
      showToast('error', 'Koneksi Telegram Gagal', err.message);
    } finally {
      setIsTestingTelegram(false);
    }
  };

  const handleTestDiscord = async () => {
    if (!formData.discordWebhookUrl) {
      showToast('error', 'Masukkan URL Webhook Discord terlebih dahulu');
      return;
    }
    setIsTestingDiscord(true);
    try {
      const res = await api.testDiscordWebhook(formData.discordWebhookUrl);
      if (res.success) {
        showToast('success', 'Embed pesan pengujian berhasil dikirim ke Discord!');
      }
    } catch (err: any) {
      showToast('error', 'Koneksi Discord Webhook Gagal', err.message);
    } finally {
      setIsTestingDiscord(false);
    }
  };

  const handleTestSlack = async () => {
    if (!formData.slackWebhookUrl) {
      showToast('error', 'Masukkan URL Webhook Slack terlebih dahulu');
      return;
    }
    setIsTestingSlack(true);
    try {
      const res = await api.testSlackWebhook(formData.slackWebhookUrl);
      if (res.success) {
        showToast('success', 'Pesan notifikasi berhasil dikirim ke Channel Slack!');
      }
    } catch (err: any) {
      showToast('error', 'Koneksi Slack Webhook Gagal', err.message);
    } finally {
      setIsTestingSlack(false);
    }
  };

  const handleDownloadBackup = () => {
    window.open('/api/settings/download-db', '_blank');
    showToast('success', 'Snapshot database vortex.db siap diunduh');
  };

  const handlePruneLogs = async () => {
    if (!window.confirm(`Yakin ingin memangkas log audit trail yang lebih lama dari ${pruneDays} hari?`)) return;
    setIsPruning(true);
    try {
      const res = await api.pruneLogs(pruneDays);
      showToast('success', res.message || 'Log audit berhasil dipangkas');
      refreshAllData();
    } catch (err: any) {
      showToast('error', 'Gagal memangkas log', err.message);
    } finally {
      setIsPruning(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'Umum & Domain', icon: Globe },
    { id: 'ai_engine', label: '🤖 AI DevOps & LLM', icon: Sparkles },
    { id: 'cloud_storage', label: 'Cloudflare & S3', icon: Cloud },
    { id: 'smtp_telegram', label: 'Email, Discord & Telegram', icon: Mail },
    { id: 'thresholds', label: 'Ambang Batas Alert', icon: Sliders },
    { id: 'maintenance', label: 'Database & Maintenance', icon: HardDrive }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Settings className="w-7 h-7 text-cyan-400" />
            Pengaturan Sistem & Integrasi Global
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Konfigurasi gateway LLM multi-provider, integrasi S3/Cloudflare, notifikasi multi-channel, dan kebijakan keamanan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-semibold rounded-xl text-sm transition shadow-lg shadow-cyan-950/50 disabled:opacity-50"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 animate-spin text-black" /> : <CheckCircle className="w-4 h-4 text-black" />}
          <span>Simpan Perubahan</span>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800 custom-scrollbar">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* TAB 1: GENERAL */}
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-cyan-400" />
                Identitas Platform & Zona Waktu
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Nama Platform / Brand
                  </label>
                  <input
                    type="text"
                    value={formData.platformName}
                    onChange={e => handleChange('platformName', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Domain URL Panel Control Plane
                  </label>
                  <input
                    type="url"
                    value={formData.panelDomain}
                    onChange={e => handleChange('panelDomain', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Default Timezone
                  </label>
                  <select
                    value={formData.timezone}
                    onChange={e => handleChange('timezone', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Asia/Jakarta (UTC+7)">Asia/Jakarta (WIB - UTC+7)</option>
                    <option value="Asia/Makassar (UTC+8)">Asia/Makassar (WITA - UTC+8)</option>
                    <option value="Asia/Jayapura (UTC+9)">Asia/Jayapura (WIT - UTC+9)</option>
                    <option value="Asia/Singapore (UTC+8)">Asia/Singapore (SGT - UTC+8)</option>
                    <option value="UTC (UTC+0)">Coordinated Universal Time (UTC)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Security Policies */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                Kebijakan Akses & Autentikasi
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Session Timeout (Menit)
                  </label>
                  <input
                    type="number"
                    value={formData.sessionTimeoutMinutes}
                    onChange={e => handleChange('sessionTimeoutMinutes', Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    IP Whitelist Panel (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.ipWhitelist}
                    onChange={e => handleChange('ipWhitelist', e.target.value)}
                    placeholder="Contoh: 103.12.34.56, 192.168.1.0/24"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 🤖 AI DEVOPS & LLM GATEWAY */}
        {activeTab === 'ai_engine' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 space-y-6 shadow-xl shadow-cyan-950/20">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/40 text-cyan-400">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      AI DevOps Engine & LLM Gateway
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                        Multi-Provider Active
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Dukungan model AI terbaru untuk diagnosis log error build, root-cause analysis, dan 1-Click Auto-Fix.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTestAi}
                  disabled={isTestingAi}
                  className="px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-xl font-semibold text-xs transition flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
                >
                  <Zap className={`w-3.5 h-3.5 ${isTestingAi ? 'animate-spin' : ''}`} />
                  <span>{isTestingAi ? 'Menguji API...' : 'Uji Koneksi AI'}</span>
                </button>
              </div>

              {/* Provider Selector Cards */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                  Pilih AI Provider:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { id: 'gemini', name: 'Google Gemini', desc: 'Gemini 3.5 / 3.1 Pro' },
                    { id: 'claude', name: 'Anthropic Claude', desc: 'Claude 4.6 / 5 Sonnet' },
                    { id: 'openai', name: 'OpenAI', desc: 'o3-mini / GPT-4o' },
                    { id: 'deepseek', name: 'DeepSeek', desc: 'DeepSeek-R1 / V3' },
                    { id: 'ollama', name: 'Local Ollama', desc: '100% Offline / Gratis' }
                  ].map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleProviderChange(p.id)}
                      className={`p-3 rounded-xl border text-left transition ${
                        formData.aiProvider === p.id
                          ? 'bg-gradient-to-b from-cyan-500/20 to-indigo-500/20 border-cyan-500 text-white shadow-md'
                          : 'bg-slate-800/60 border-slate-750 text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <p className="font-bold text-xs text-white">{p.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{p.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Model Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Model Dropdown */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Model LLM:
                    </label>
                    <button
                      type="button"
                      onClick={() => setUseCustomModelInput(!useCustomModelInput)}
                      className="text-[11px] text-cyan-400 hover:underline"
                    >
                      {useCustomModelInput ? 'Gunakan Dropdown' : 'Input Custom Model ID'}
                    </button>
                  </div>

                  {useCustomModelInput ? (
                    <input
                      type="text"
                      value={formData.aiModel}
                      onChange={e => handleChange('aiModel', e.target.value)}
                      placeholder="Contoh: gemini-3.5-flash atau claude-4.6-sonnet"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  ) : (
                    <select
                      value={formData.aiModel}
                      onChange={e => handleChange('aiModel', e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                    >
                      {formData.aiProvider === 'gemini' && (
                        <>
                          <option value="gemini-3.5-flash">⚡ Gemini 3.5 Flash (Rekomendasi Utama - Super Cepat)</option>
                          <option value="gemini-3.1-pro-preview">🧠 Gemini 3.1 Pro (Deep Reasoning & Arsitektur)</option>
                          <option value="gemini-3-flash-preview">⚡ Gemini 3 Flash (Preview)</option>
                          <option value="gemini-3.1-flash-lite">🪶 Gemini 3.1 Flash-Lite (Ultra Hemat)</option>
                          <option value="gemini-2.5-flash">🌟 Gemini 2.5 Flash</option>
                          <option value="gemini-2.5-flash-lite">🌟 Gemini 2.5 Flash-Lite</option>
                        </>
                      )}

                      {formData.aiProvider === 'claude' && (
                        <>
                          <option value="claude-4.6-sonnet">🧠 Claude 4.6 Sonnet (Rekomendasi Coding & DevOps)</option>
                          <option value="claude-4.6-haiku">⚡ Claude 4.6 Haiku (High Speed Log Triage)</option>
                          <option value="claude-4.6-opus">🏢 Claude 4.6 Opus (Large System Architecture)</option>
                          <option value="claude-5-sonnet">🚀 Claude 5 Sonnet (Next-Gen Preview)</option>
                          <option value="claude-5-opus">🚀 Claude 5 Opus (Next-Gen Preview)</option>
                          <option value="claude-3-7-sonnet-20250219">🧠 Claude 3.7 Sonnet (Hybrid Thinking)</option>
                        </>
                      )}

                      {formData.aiProvider === 'openai' && (
                        <>
                          <option value="o3-mini">⚡ OpenAI o3-mini (High-Speed Reasoning)</option>
                          <option value="gpt-4o">🌟 GPT-4o (Flagship Multimodal)</option>
                          <option value="gpt-4o-mini">🪶 GPT-4o-mini (Efisien & Hemat)</option>
                          <option value="o1">🧠 OpenAI o1 (Deep Logic)</option>
                          <option value="gpt-4.5-preview">🚀 GPT-4.5 Preview</option>
                        </>
                      )}

                      {formData.aiProvider === 'deepseek' && (
                        <>
                          <option value="deepseek-reasoner">🧠 DeepSeek-R1 (deepseek-reasoner)</option>
                          <option value="deepseek-chat">⚡ DeepSeek-V3 (deepseek-chat)</option>
                        </>
                      )}

                      {formData.aiProvider === 'ollama' && (
                        <>
                          <option value="llama3.3:70b">🦙 Llama 3.3 (70B)</option>
                          <option value="qwen2.5-coder:32b">💻 Qwen 2.5 Coder (32B)</option>
                          <option value="mistral-large">🌪️ Mistral Large</option>
                          <option value="deepseek-r1:14b">🧠 DeepSeek-R1 (14B Local)</option>
                        </>
                      )}
                    </select>
                  )}
                </div>

                {/* API Key Input */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                    {formData.aiProvider.toUpperCase()} API Key:
                  </label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={formData.aiApiKey}
                      onChange={e => handleChange('aiApiKey', e.target.value)}
                      placeholder={formData.aiProvider === 'ollama' ? 'Opsional untuk Ollama' : 'sk-... atau AIzaSy...'}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-3.5 pr-10 py-2.5 text-white text-sm font-mono focus:border-cyan-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

              </div>

              {/* Custom Endpoint Input (for Ollama / vLLM / OpenRouter) */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                  Custom Base URL / Self-Hosted Endpoint (Opsional):
                </label>
                <input
                  type="text"
                  value={formData.aiCustomEndpoint}
                  onChange={e => handleChange('aiCustomEndpoint', e.target.value)}
                  placeholder="http://localhost:11434/v1 atau https://api.openrouter.ai/v1"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono focus:border-cyan-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400">
                  Gunakan ini jika Anda menjalankan Ollama atau vLLM lokal di server internal Anda tanpa biaya API eksternal.
                </p>
              </div>

              {/* Built-in Offline Fallback Note */}
              <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-750 flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 space-y-1">
                  <p className="font-bold text-white">Built-in Offline DevOps Diagnostic Engine</p>
                  <p className="text-slate-400">
                    Jika API Key belum dimasukkan, VortexOps otomatis menggunakan modul analisis heuristik 50+ error pattern bawaan (EADDRINUSE, OOMKilled 137, ERESOLVE, Nginx Syntax, MySQL timeout, dll.) sehingga sistem selalu siap mendiagnosis kendala produksi.
                  </p>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: CLOUDFLARE & S3 */}
        {activeTab === 'cloud_storage' && (
          <div className="space-y-6">
            {/* Cloudflare Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-amber-400" />
                  Integrasi Cloudflare API DNS
                </h3>
                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Global DNS Sync
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Cloudflare API Token
                  </label>
                  <input
                    type="password"
                    value={formData.cloudflareApiToken}
                    onChange={e => handleChange('cloudflareApiToken', e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVC..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Zone ID (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.cloudflareZoneId}
                    onChange={e => handleChange('cloudflareZoneId', e.target.value)}
                    placeholder="9f8a7b6c5d4e..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            {/* S3 / R2 Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <HardDrive className="w-5 h-5 text-cyan-400" />
                  S3 / R2 / MinIO Object Storage Vault
                </h3>
                <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  Offsite Backup Target
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    S3 Endpoint URL
                  </label>
                  <input
                    type="text"
                    value={formData.s3Endpoint}
                    onChange={e => handleChange('s3Endpoint', e.target.value)}
                    placeholder="https://<account-id>.r2.cloudflarestorage.com atau s3.amazonaws.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    S3 Bucket Name
                  </label>
                  <input
                    type="text"
                    value={formData.s3Bucket}
                    onChange={e => handleChange('s3Bucket', e.target.value)}
                    placeholder="vortex-backups"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Access Key ID
                  </label>
                  <input
                    type="text"
                    value={formData.s3AccessKey}
                    onChange={e => handleChange('s3AccessKey', e.target.value)}
                    placeholder="AKIAIOSFODNN7EXAMPLE"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Secret Access Key
                  </label>
                  <input
                    type="password"
                    value={formData.s3SecretKey}
                    onChange={e => handleChange('s3SecretKey', e.target.value)}
                    placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Region
                  </label>
                  <input
                    type="text"
                    value={formData.s3Region}
                    onChange={e => handleChange('s3Region', e.target.value)}
                    placeholder="ap-southeast-1"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SMTP, DISCORD, SLACK & TELEGRAM */}
        {activeTab === 'smtp_telegram' && (
          <div className="space-y-6">
            
            {/* Discord & Slack Webhooks Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-indigo-400" />
                Webhook Multi-Channel Alert (Discord & Slack)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Discord Webhook */}
                <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-200">Discord Webhook URL</label>
                    <button
                      type="button"
                      onClick={handleTestDiscord}
                      disabled={isTestingDiscord}
                      className="px-2.5 py-1 text-[11px] font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg hover:bg-indigo-500/20 transition flex items-center gap-1"
                    >
                      <Send className={`w-3 h-3 ${isTestingDiscord ? 'animate-spin' : ''}`} />
                      <span>{isTestingDiscord ? 'Mengirim...' : 'Test Discord'}</span>
                    </button>
                  </div>
                  <input
                    type="url"
                    value={formData.discordWebhookUrl}
                    onChange={e => handleChange('discordWebhookUrl', e.target.value)}
                    placeholder="https://discord.com/api/webhooks/..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-xs font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Slack Webhook */}
                <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-200">Slack Webhook URL</label>
                    <button
                      type="button"
                      onClick={handleTestSlack}
                      disabled={isTestingSlack}
                      className="px-2.5 py-1 text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition flex items-center gap-1"
                    >
                      <Send className={`w-3 h-3 ${isTestingSlack ? 'animate-spin' : ''}`} />
                      <span>{isTestingSlack ? 'Mengirim...' : 'Test Slack'}</span>
                    </button>
                  </div>
                  <input
                    type="url"
                    value={formData.slackWebhookUrl}
                    onChange={e => handleChange('slackWebhookUrl', e.target.value)}
                    placeholder="https://hooks.slack.com/services/..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* SMTP Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Mail className="w-5 h-5 text-indigo-400" />
                  SMTP Email Notification Gateway
                </h3>
                <button
                  type="button"
                  onClick={handleTestSmtp}
                  disabled={isTestingSmtp}
                  className="px-3 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 rounded-xl text-xs font-medium transition flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isTestingSmtp ? 'Mengirim...' : 'Test Kirim Email'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    SMTP Host
                  </label>
                  <input
                    type="text"
                    value={formData.smtpHost}
                    onChange={e => handleChange('smtpHost', e.target.value)}
                    placeholder="smtp.mailgun.org atau smtp.gmail.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    SMTP Port
                  </label>
                  <input
                    type="number"
                    value={formData.smtpPort}
                    onChange={e => handleChange('smtpPort', Number(e.target.value))}
                    placeholder="587"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Sender Email
                  </label>
                  <input
                    type="email"
                    value={formData.smtpSenderEmail}
                    onChange={e => handleChange('smtpSenderEmail', e.target.value)}
                    placeholder="alerts@vortexops.io"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    SMTP Username
                  </label>
                  <input
                    type="text"
                    value={formData.smtpUser}
                    onChange={e => handleChange('smtpUser', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    SMTP Password
                  </label>
                  <input
                    type="password"
                    value={formData.smtpPass}
                    onChange={e => handleChange('smtpPass', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center pt-6">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.smtpTls}
                      onChange={e => handleChange('smtpTls', e.target.checked)}
                      className="w-4 h-4 rounded text-cyan-500 focus:ring-0 bg-slate-800 border-slate-700"
                    />
                    <span>Gunakan TLS / STARTTLS Security</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Telegram Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-cyan-400" />
                  Telegram Incident Bot
                </h3>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  disabled={isTestingTelegram}
                  className="px-3 py-1.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/20 rounded-xl text-xs font-medium transition flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isTestingTelegram ? 'Mengirim...' : 'Test Bot Telegram'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Telegram Bot Token
                  </label>
                  <input
                    type="password"
                    value={formData.telegramBotToken}
                    onChange={e => handleChange('telegramBotToken', e.target.value)}
                    placeholder="123456789:ABCdefGhIJKlmNoPQRstuVWXyz"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Chat ID / Channel ID
                  </label>
                  <input
                    type="text"
                    value={formData.telegramChatId}
                    onChange={e => handleChange('telegramChatId', e.target.value)}
                    placeholder="-1001234567890 atau @my_channel"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 5: THRESHOLDS */}
        {activeTab === 'thresholds' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                Ambang Batas Peringatan Resource Server (Alert Thresholds)
              </h3>
              <p className="text-xs text-slate-400">
                Sistem akan otomatis mengirimkan notifikasi insiden via Telegram/Discord/Slack/Email jika metrik melebihi persentase ini.
              </p>

              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-semibold mb-2">
                    <span>CPU Warning Threshold</span>
                    <span className="text-cyan-400 font-bold">{formData.alertCpuPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={99}
                    value={formData.alertCpuPercent}
                    onChange={e => handleChange('alertCpuPercent', Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-semibold mb-2">
                    <span>RAM / Memory Warning Threshold</span>
                    <span className="text-indigo-400 font-bold">{formData.alertRamPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={99}
                    value={formData.alertRamPercent}
                    onChange={e => handleChange('alertRamPercent', Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-semibold mb-2">
                    <span>Disk Storage Warning Threshold</span>
                    <span className="text-rose-400 font-bold">{formData.alertDiskPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={99}
                    value={formData.alertDiskPercent}
                    onChange={e => handleChange('alertDiskPercent', Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-400"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: MAINTENANCE & DATABASE */}
        {activeTab === 'maintenance' && (
          <div className="space-y-6">
            
            {/* Database Download */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Download className="w-5 h-5 text-cyan-400" />
                Snapshot Internal Database (vortex.db)
              </h3>
              <p className="text-xs text-slate-400">
                Unduh snapshot lengkap database SQLite internal yang memuat konfigurasi fleet, SSH keys, history deployment, dan token API.
              </p>

              <button
                type="button"
                onClick={handleDownloadBackup}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-semibold rounded-xl text-xs transition shadow-lg shadow-cyan-950/50"
              >
                <Download className="w-4 h-4" />
                <span>1-Click Unduh File Database (vortex.db)</span>
              </button>
            </div>

            {/* Prune Logs */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-400" />
                Pembersihan Log Riwayat (Audit Trail Pruning)
              </h3>
              <p className="text-xs text-slate-400">
                Pangkas log aktivitas yang sudah usang untuk menjaga performa query database tetap instan.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">Hapus log lebih lama dari:</span>
                  <select
                    value={pruneDays}
                    onChange={e => setPruneDays(Number(e.target.value))}
                    className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-white text-xs"
                  >
                    <option value={30}>30 Hari</option>
                    <option value={60}>60 Hari</option>
                    <option value={90}>90 Hari</option>
                    <option value={180}>180 Hari</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handlePruneLogs}
                  disabled={isPruning}
                  className="flex items-center gap-2 px-4 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30 text-xs font-semibold transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isPruning ? 'Memangkas...' : 'Pangkas Log Sekarang'}</span>
                </button>
              </div>
            </div>

            {/* Version Diagnostic */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-white">Informasi Build & Status Kernel</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div className="p-3.5 bg-slate-800/60 rounded-xl border border-slate-750">
                  <div className="text-slate-400">Software Version</div>
                  <div className="text-cyan-400 font-bold mt-0.5">v2.4.0 Production</div>
                </div>
                <div className="p-3.5 bg-slate-800/60 rounded-xl border border-slate-750">
                  <div className="text-slate-400">Database Engine</div>
                  <div className="text-white font-bold mt-0.5">SQLite via Prisma 5.22</div>
                </div>
                <div className="p-3.5 bg-slate-800/60 rounded-xl border border-slate-750">
                  <div className="text-slate-400">SSH Driver</div>
                  <div className="text-emerald-400 font-bold mt-0.5">ssh2 Agentless Native</div>
                </div>
                <div className="p-3.5 bg-slate-800/60 rounded-xl border border-slate-750">
                  <div className="text-slate-400">AI Engine Gateway</div>
                  <div className="text-cyan-300 font-bold mt-0.5">● Ready & Multi-Model</div>
                </div>
              </div>
            </div>

          </div>
        )}

      </form>
    </div>
  );
};
