import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Copy, 
  Check, 
  Terminal, 
  GitBranch, 
  Globe, 
  ShieldCheck, 
  Boxes, 
  Layers, 
  Clock, 
  ArrowRight,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { DocArticle } from '@/types';

export const DevOpsDocsHub: React.FC = () => {
  const { docArticles, showToast } = useServerContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeArticle, setActiveArticle] = useState<DocArticle>(docArticles[0]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const categories = [
    { id: 'all', label: 'Semua Panduan', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'quickstart', label: 'Quickstart & Onboarding', icon: <Terminal className="w-3.5 h-3.5" /> },
    { id: 'webhook', label: 'Git CI/CD & Webhook', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'proxy', label: 'Nginx & SSL Automation', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'security', label: 'Security & Hardening', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'architecture', label: 'Arsitektur Sistem', icon: <Layers className="w-3.5 h-3.5" /> }
  ];

  const filteredArticles = docArticles.filter(art => {
    const matchesCategory = selectedCategory === 'all' || art.category === selectedCategory;
    const matchesSearch = 
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const handleCopyCode = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    showToast('success', 'Kode berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-cyan-400" />
            <span>In-App DevOps Documentation & Quickstart Hub</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Panduan teknis resmi, diagram arsitektur Master-SSH, resep Nginx SSL, dan tutorial setup webhook GitHub/GitLab.
          </p>
        </div>

        <Badge variant="cyan" size="md" pulse>
          v2.4 LTS Enterprise Docs
        </Badge>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Article List & Search */}
        <div className="lg:col-span-4 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cari dokumentasi atau panduan..."
              className="w-full pl-9 pr-4 py-2.5 text-xs bg-slate-900/90 border border-slate-800 focus:border-cyan-500 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 text-[11px] rounded-lg font-medium transition cursor-pointer flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Article Nav Cards */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar pr-1">
            {filteredArticles.map(art => {
              const isSelected = activeArticle.id === art.id;
              return (
                <div
                  key={art.id}
                  onClick={() => setActiveArticle(art)}
                  className={`p-3.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-850 border-cyan-500/50 shadow-lg shadow-cyan-950/30'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-850/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                      {art.category}
                    </span>
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {art.readingTime}
                    </span>
                  </div>

                  <h3 className={`text-xs font-bold mb-1 line-clamp-1 ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                    {art.title}
                  </h3>

                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {art.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Area: Article Reader */}
        <div className="lg:col-span-8">
          <Card glow="cyan" className="p-6 md:p-8 space-y-6">
            {/* Reader Header */}
            <div className="border-b border-slate-800 pb-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="cyan" size="sm">
                  {activeArticle.category.toUpperCase()}
                </Badge>
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" /> Waktu baca: {activeArticle.readingTime}
                </span>
              </div>

              <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight leading-snug">
                {activeArticle.title}
              </h2>

              <p className="text-xs text-slate-300 leading-relaxed">
                {activeArticle.summary}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeArticle.tags.map(t => (
                  <span key={t} className="px-2 py-0.5 text-[10px] rounded bg-slate-950 border border-slate-800 text-slate-400 font-mono">
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            {/* Reader Content Body */}
            <div className="prose prose-invert max-w-none text-xs text-slate-300 space-y-4 leading-relaxed font-sans">
              <div className="whitespace-pre-wrap font-sans text-xs text-slate-300 space-y-4">
                {activeArticle.content}
              </div>
            </div>

            {/* Quick Action Footer */}
            <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-slate-400">
                Punya pertanyaan konfigurasi lebih lanjut?
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyCode(activeArticle.content, 99)}
                  leftIcon={copiedIndex === 99 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                >
                  {copiedIndex === 99 ? 'Tersalin!' : 'Salin Seluruh Artikel'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
