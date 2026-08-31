import React, { useState } from 'react';
import { UserPlus, ShieldCheck, Mail, User, Layers } from 'lucide-react';
import { useServerContext } from '@/context/ServerContext';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { UserRole } from '@/types';

interface NewMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewMemberModal: React.FC<NewMemberModalProps> = ({ isOpen, onClose }) => {
  const { servers, projects, addTeamMember, showToast } = useServerContext();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('developer');
  const [selectedServers, setSelectedServers] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) {
      showToast('error', 'Nama dan Email wajib diisi');
      return;
    }

    addTeamMember({
      name,
      email,
      avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
      role,
      twoFactorEnabled: false,
      status: 'active',
      assignedServerIds: role === 'superadmin' ? undefined : selectedServers,
      assignedProjectIds: role === 'superadmin' ? undefined : selectedProjects
    });

    onClose();
    setName('');
    setEmail('');
    setSelectedServers([]);
    setSelectedProjects([]);
  };

  const toggleServer = (id: string) => {
    setSelectedServers(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const toggleProject = (id: string) => {
    setSelectedProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title="Undang Anggota Tim Baru (RBAC)"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={handleSubmit}>
            Kirim Undangan
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Lengkap *</label>
          <input
            type="text"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Budi Raharjo"
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Alamat Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="e.g. budi@company.com"
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Role / Peran Akses *</label>
          <select
            value={role}
            onChange={e => setRole(e.target.value as UserRole)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
          >
            <option value="superadmin">Superadmin (Akses Penuh Seluruh Server & Pengaturan)</option>
            <option value="devops">DevOps Engineer (Akses Server Fleet, Docker, & Terminal)</option>
            <option value="developer">Developer (Akses Git CI/CD & Deploy Saja)</option>
            <option value="client">Client (Read-Only Status & Server Tertentu)</option>
          </select>
        </div>

        {/* Server Scopes if not superadmin */}
        {role !== 'superadmin' && (
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="block text-xs font-semibold text-slate-300">
              Batasi Akses Server Spesifik
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto custom-scrollbar">
              {servers.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleServer(s.id)}
                  className={`p-2 rounded-lg text-left text-xs font-mono border transition cursor-pointer ${
                    selectedServers.includes(s.id)
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {s.locationFlag} {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
