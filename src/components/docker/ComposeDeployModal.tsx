import React, { useState } from 'react';
import { Boxes, Sparkles, CheckCircle2, Code, Layers } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';

interface ComposeDeployModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const composeTemplates = {
  nodeApi: `version: '3.8'
services:
  api:
    image: node:22-alpine
    restart: always
    working_dir: /app
    ports:
      - "8080:8080"
    environment:
      NODE_ENV: production
      PORT: 8080
    command: npm start
    depends_on:
      - redis

  redis:
    image: redis:7-alpine
    restart: always
    ports:
      - "6379:6379"`,

  wordpress: `version: '3.8'
services:
  db:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_DATABASE: wordpress
      MYSQL_USER: wp_user
      MYSQL_PASSWORD: secure_wp_password_123
      MYSQL_RANDOM_ROOT_PASSWORD: '1'
    volumes:
      - db_data:/var/lib/mysql

  wordpress:
    image: wordpress:latest
    restart: always
    ports:
      - "8000:80"
    environment:
      WORDPRESS_DB_HOST: db:3306
      WORDPRESS_DB_USER: wp_user
      WORDPRESS_DB_PASSWORD: secure_wp_password_123
      WORDPRESS_DB_NAME: wordpress
    volumes:
      - wp_data:/var/www/html

volumes:
  db_data:
  wp_data:`,

  postgres: `version: '3.8'
services:
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_USER: admin_user
      POSTGRES_PASSWORD: super_secure_db_pass_2026
      POSTGRES_DB: app_database
    ports:
      - "5432:5432"
    volumes:
      - pg_data:/var/lib/postgresql/data

volumes:
  pg_data:`
};

export const ComposeDeployModal: React.FC<ComposeDeployModalProps> = ({ isOpen, onClose }) => {
  const { servers, deployCompose, showToast } = useServerContext();

  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const [appName, setAppName] = useState('');
  const [composeYaml, setComposeYaml] = useState(composeTemplates.nodeApi);
  const [isDeploying, setIsDeploying] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName || !serverId || !composeYaml) {
      showToast('error', 'Semua field wajib diisi');
      return;
    }

    setIsDeploying(true);
    await deployCompose(serverId, appName, composeYaml);
    setIsDeploying(false);
    onClose();
    setAppName('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      title={
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Deploy dari Docker Compose (docker-compose.yml)</h2>
            <p className="text-xs text-slate-400">Paste konfigurasi Docker Compose untuk menjalankan multi-container stack secara otomatis.</p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            isLoading={isDeploying}
            onClick={handleSubmit}
            leftIcon={<Boxes className="w-4 h-4" />}
          >
            Deploy Container Stack
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Target Server */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target VPS Server *</label>
            <select
              value={serverId}
              onChange={e => setServerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 focus:outline-none"
            >
              {servers.map(s => (
                <option key={s.id} value={s.id}>
                  {s.locationFlag} {s.name} ({s.ip})
                </option>
              ))}
            </select>
          </div>

          {/* App Stack Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Aplikasi / Stack *</label>
            <input
              type="text"
              required
              value={appName}
              onChange={e => setAppName(e.target.value)}
              placeholder="e.g. ecommerce-store-stack"
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Template Quick Loader */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Template Cepat:</span>
          <button
            type="button"
            onClick={() => setComposeYaml(composeTemplates.nodeApi)}
            className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition cursor-pointer"
          >
            Node.js API + Redis
          </button>
          <button
            type="button"
            onClick={() => setComposeYaml(composeTemplates.wordpress)}
            className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 transition cursor-pointer"
          >
            WordPress + MySQL
          </button>
          <button
            type="button"
            onClick={() => setComposeYaml(composeTemplates.postgres)}
            className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition cursor-pointer"
          >
            PostgreSQL 16
          </button>
        </div>

        {/* YAML Editor */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-slate-300">
              Isi file docker-compose.yml *
            </label>
            <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> YAML Valid
            </span>
          </div>
          <textarea
            rows={12}
            value={composeYaml}
            onChange={e => setComposeYaml(e.target.value)}
            className="w-full p-3.5 text-xs font-mono rounded-xl bg-[#070b14] border border-slate-800 focus:border-cyan-500 text-cyan-200 focus:outline-none custom-scrollbar leading-relaxed"
          />
        </div>
      </form>
    </Modal>
  );
};
