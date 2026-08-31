import React, { useState } from 'react';
import { 
  Globe, 
  Plus, 
  ShieldCheck, 
  Trash2, 
  Search, 
  Zap, 
  ExternalLink, 
  CheckCircle2, 
  Server as ServerIcon,
  Layers,
  ArrowRight
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { DnsRecord } from '@/types';

export const DnsManager: React.FC = () => {
  const { 
    dnsRecords, 
    servers, 
    addDnsRecord, 
    deleteDnsRecord, 
    toggleDnsProxy, 
    quickPointDomainToServer, 
    showToast 
  } = useServerContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('vortexops.io');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isQuickPointOpen, setIsQuickPointOpen] = useState(false);

  // New record form
  const [recordType, setRecordType] = useState<DnsRecord['type']>('A');
  const [recordName, setRecordName] = useState('');
  const [recordContent, setRecordContent] = useState('');
  const [recordTtl, setRecordTtl] = useState(1);
  const [recordProxied, setRecordProxied] = useState(true);

  // Quick Point form
  const [pointSubdomain, setPointSubdomain] = useState('');
  const [pointServerId, setPointServerId] = useState(servers[0]?.id || '');

  const domains = Array.from(new Set(dnsRecords.map(r => r.domain)));

  const filteredRecords = dnsRecords.filter(r => {
    const matchesDomain = r.domain === selectedDomain;
    const matchesSearch = 
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.type.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesDomain && matchesSearch;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordName || !recordContent) {
      showToast('error', 'Nama record dan Target konten wajib diisi');
      return;
    }

    addDnsRecord({
      domain: selectedDomain,
      type: recordType,
      name: recordName,
      content: recordContent,
      ttl: Number(recordTtl),
      proxied: recordProxied
    });

    setIsAddModalOpen(false);
    setRecordName('');
    setRecordContent('');
  };

  const handleQuickPointSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetServer = servers.find(s => s.id === pointServerId) || servers[0];
    if (!targetServer) return;

    quickPointDomainToServer(selectedDomain, pointSubdomain, targetServer.ip);
    setIsQuickPointOpen(false);
    setPointSubdomain('');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-amber-400" />
            <span>Cloudflare DNS & Point-to-Server Manager</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kelola DNS Record (A, CNAME, TXT, MX) dan 1-klik pointing domain ke IP server VPS dengan proteksi Cloudflare Proxy.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="glass"
            size="sm"
            onClick={() => setIsQuickPointOpen(true)}
            leftIcon={<Zap className="w-3.5 h-3.5 text-amber-400" />}
            className="text-xs font-semibold"
          >
            1-Click Point to VPS
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs font-bold"
          >
            Add DNS Record
          </Button>
        </div>
      </div>

      {/* Domain Selector & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 font-mono">Zone Domain:</span>
          <select
            value={selectedDomain}
            onChange={e => setSelectedDomain(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono font-bold focus:outline-none"
          >
            {domains.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari DNS Record (e.g. api, @, IP)..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-amber-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* DNS Records Table */}
      <Card className="p-0 overflow-hidden" glow="indigo">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Content / Value</th>
                <th className="p-3.5">TTL</th>
                <th className="p-3.5">Proxy Status</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRecords.map(record => (
                <tr key={record.id} className="hover:bg-slate-800/30 transition">
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold border border-slate-700">
                      {record.type}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-white">
                    {record.name}.{record.domain}
                  </td>
                  <td className="p-3.5 text-slate-300 truncate max-w-xs">
                    {record.content}
                  </td>
                  <td className="p-3.5 text-slate-400">
                    {record.ttl === 1 ? 'Auto' : `${record.ttl}s`}
                  </td>
                  <td className="p-3.5">
                    <button
                      onClick={() => toggleDnsProxy(record.id)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-sans font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                        record.proxied
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${record.proxied ? 'bg-amber-400' : 'bg-slate-500'}`} />
                      <span>{record.proxied ? 'Proxied (Orange Cloud)' : 'DNS Only'}</span>
                    </button>
                  </td>
                  <td className="p-3.5 text-right font-sans">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteDnsRecord(record.id)}
                      className="h-7 w-7 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add DNS Record Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        size="md"
        title={`Tambah DNS Record untuk ${selectedDomain}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={handleAddSubmit}>
              Simpan Record
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tipe Record</label>
              <select
                value={recordType}
                onChange={e => setRecordType(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              >
                <option value="A">A (IPv4 Address)</option>
                <option value="CNAME">CNAME (Alias)</option>
                <option value="TXT">TXT (Verification / SPF)</option>
                <option value="MX">MX (Mail Server)</option>
                <option value="AAAA">AAAA (IPv6 Address)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Name / Subdomain *</label>
              <input
                type="text"
                required
                value={recordName}
                onChange={e => setRecordName(e.target.value)}
                placeholder="api atau @ (root)"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Content (IP / Value) *</label>
            <input
              type="text"
              required
              value={recordContent}
              onChange={e => setRecordContent(e.target.value)}
              placeholder="139.59.214.88"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-white">Proxy Status (Cloudflare CDN & DDoS Protection)</p>
              <p className="text-[11px] text-slate-400">Sembunyikan IP origin VPS Anda di balik reverse proxy Cloudflare.</p>
            </div>
            <input
              type="checkbox"
              checked={recordProxied}
              onChange={e => setRecordProxied(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-amber-500 cursor-pointer"
            />
          </div>
        </form>
      </Modal>

      {/* Quick Point to VPS Modal */}
      <Modal
        isOpen={isQuickPointOpen}
        onClose={() => setIsQuickPointOpen(false)}
        size="md"
        title="1-Click Point Domain ke Server VPS"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsQuickPointOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="accent" size="sm" onClick={handleQuickPointSubmit}>
              Point Domain Sekarang
            </Button>
          </div>
        }
      >
        <form onSubmit={handleQuickPointSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target VPS Server Node</label>
            <select
              value={pointServerId}
              onChange={e => setPointServerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>{s.locationFlag} {s.name} ({s.ip})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Subdomain (Kosongkan untuk root domain)</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={pointSubdomain}
                onChange={e => setPointSubdomain(e.target.value)}
                placeholder="e.g. app atau leave empty for @"
                className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
              />
              <span className="text-xs font-mono text-slate-400">.{selectedDomain}</span>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
