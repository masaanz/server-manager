import React, { useState } from 'react';
import { 
  ShoppingBag, 
  Search, 
  Sparkles, 
  Rocket, 
  Layers, 
  Database, 
  ShieldCheck, 
  HardDrive, 
  BarChart3,
  CheckCircle2,
  Cpu,
  Server,
  FileCode2
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { AppDeployWizardModal } from './AppDeployWizardModal';
import { AppTemplate } from '@/types';

export const AppStoreMarketplace: React.FC = () => {
  const { appTemplates } = useServerContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<AppTemplate | null>(null);

  const categories = [
    { id: 'all', label: 'Semua Template', count: appTemplates.length },
    { id: 'cms', label: 'CMS & Blogs', count: appTemplates.filter(t => t.category === 'cms').length },
    { id: 'fullstack', label: 'Fullstack Apps', count: appTemplates.filter(t => t.category === 'fullstack').length },
    { id: 'database', label: 'Database & Realtime', count: appTemplates.filter(t => t.category === 'database').length },
    { id: 'storage', label: 'Object Storage', count: appTemplates.filter(t => t.category === 'storage').length },
    { id: 'security', label: 'Security & Vaults', count: appTemplates.filter(t => t.category === 'security').length },
    { id: 'analytics', label: 'Analytics & BI', count: appTemplates.filter(t => t.category === 'analytics').length },
    { id: 'devops', label: 'DevOps & Monitoring', count: appTemplates.filter(t => t.category === 'devops').length }
  ];

  const filteredTemplates = appTemplates.filter(template => {
    const matchesSearch = 
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="w-6 h-6 text-purple-400" />
            <span>1-Click App Store & Marketplace Deployer</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Katalog instalasi otomatis aplikasi produksi (Laravel 12, Next.js 15, WordPress 6.7, Strapi 5, Umami, Metabase, MinIO, Vaultwarden, Postgres) langsung ke armada VPS Anda.
          </p>
        </div>

        <Badge variant="purple" size="md" pulse>
          {appTemplates.length} Template Siap Deploy
        </Badge>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari template aplikasi (e.g. Laravel 12, Next.js, Umami, Postgres)..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950/80 border border-slate-800 focus:border-purple-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto custom-scrollbar">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                  : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredTemplates.map(template => (
          <Card
            key={template.id}
            glow="indigo"
            hoverEffect
            className="flex flex-col justify-between space-y-4 group bg-slate-900/60 border-slate-800/80 hover:border-purple-500/40 transition-all duration-200"
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-3">
                  <span className="text-3xl p-2.5 rounded-2xl bg-slate-950 border border-slate-800 shrink-0 group-hover:scale-110 transition-transform shadow-inner">
                    {template.icon}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                      {template.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] font-mono text-cyan-400">Port {template.defaultPort}</span>
                      {template.minRamGb && (
                        <span className="text-[10px] text-slate-500 font-mono flex items-center gap-0.5">
                          <Cpu className="w-2.5 h-2.5" /> Min {template.minRamGb} GB RAM
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {template.badge && (
                  <Badge variant={template.badge.includes('Laravel') ? 'danger' : 'purple'} size="sm">
                    {template.badge}
                  </Badge>
                )}
              </div>

              {/* Description */}
              <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 mb-3">
                {template.description}
              </p>

              {/* Topology / Architecture Snippet */}
              {template.architectureTopology && (
                <div className="p-2 mb-3 rounded-lg bg-slate-950/70 border border-slate-800/60 text-[10px] font-mono text-slate-400 flex items-center gap-1.5 truncate">
                  <Layers className="w-3 h-3 text-purple-400 shrink-0" />
                  <span className="truncate">{template.architectureTopology}</span>
                </div>
              )}

              {/* Tags */}
              <div className="flex flex-wrap gap-1 mb-2">
                {template.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 text-[10px] rounded-md bg-slate-950 border border-slate-800/80 text-slate-300 font-mono"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Docker Ready
              </span>

              <Button
                variant="accent"
                size="sm"
                onClick={() => setSelectedTemplate(template)}
                leftIcon={<Rocket className="w-3.5 h-3.5" />}
                className="text-xs font-bold px-3.5 shadow-lg shadow-purple-500/20"
              >
                1-Click Deploy
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Deploy Wizard Modal */}
      <AppDeployWizardModal
        template={selectedTemplate}
        isOpen={!!selectedTemplate}
        onClose={() => setSelectedTemplate(null)}
      />
    </div>
  );
};
