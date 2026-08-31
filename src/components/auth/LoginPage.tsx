import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Mail, 
  ArrowRight, 
  Terminal, 
  Cpu, 
  Zap, 
  AlertCircle,
  Key,
  Server as ServerIcon,
  Sparkles
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';

export const LoginPage: React.FC = () => {
  const { login, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [require2FA, setRequire2FA] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      const res = await login(email, password, require2FA ? twoFactorCode : undefined);
      if (res && res.require2FA) {
        setRequire2FA(true);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Email atau password salah. Silakan coba lagi.');
    }
  };

  const handleFillSuperadmin = () => {
    setEmail('admin@vortexops.io');
    setPassword('VortexSuperAdmin2026!');
    setRequire2FA(false);
    setTwoFactorCode('');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen w-full bg-[#050811] text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Dynamic Background Gradients */}
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none z-0" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-radial-gradient pointer-events-none z-0" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Login Card */}
      <div className="w-full max-w-md relative z-10 space-y-6 animate-in fade-in zoom-in-95 duration-300">
        {/* Brand Logo & Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.25)] mb-1">
            <div className="relative">
              <ServerIcon className="w-8 h-8 text-cyan-400" />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-white font-mono">
              VORTEX<span className="text-cyan-400">OPS</span>
            </h1>
            <Badge variant="cyan" size="sm">
              v2.4
            </Badge>
          </div>

          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Centralized Agentless VPS Management & Git CI/CD Automation Platform
          </p>
        </div>

        {/* Login Form Container */}
        <div className="p-7 rounded-3xl bg-slate-900/80 backdrop-blur-xl border border-slate-800 shadow-2xl space-y-5">
          {/* Superadmin Indicator */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-xs">
            <div className="flex items-center gap-2 text-slate-300 font-semibold font-mono">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Superadmin Authentication</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> AES-256 Vault
            </span>
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!require2FA ? (
              <>
                {/* Email Field */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Email Superadmin
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="admin@vortexops.io"
                      className="w-full pl-10 pr-4 py-2.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-600 focus:outline-none transition shadow-inner"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Master Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••••••••••"
                      className="w-full pl-10 pr-4 py-2.5 text-xs font-mono rounded-xl bg-[#060a12] border border-slate-800 focus:border-cyan-500 text-slate-100 placeholder:text-slate-600 focus:outline-none transition shadow-inner"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3 p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/30 animate-in fade-in">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold font-mono">
                  <Key className="w-4 h-4" />
                  <span>Google Authenticator (2FA)</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Masukkan 6-digit kode OTP dari aplikasi Google Authenticator atau Authy Anda:
                </p>
                <input
                  type="text"
                  required
                  maxLength={6}
                  autoFocus
                  value={twoFactorCode}
                  onChange={e => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full text-center tracking-[0.4em] py-3 text-lg font-mono font-bold rounded-xl bg-[#060a12] border border-cyan-500/50 text-cyan-300 placeholder:text-slate-700 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="w-full font-bold shadow-lg shadow-cyan-500/25 h-11"
            >
              {require2FA ? 'Verifikasi Kode 2FA & Masuk' : 'Sign In to Control Plane'}
            </Button>
          </form>

          {/* Quick Default Fill Helper */}
          <div className="pt-2 border-t border-slate-800 text-center">
            <button
              type="button"
              onClick={handleFillSuperadmin}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 font-mono flex items-center justify-center gap-1.5 mx-auto transition cursor-pointer hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Gunakan Kredensial Default Superadmin</span>
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-[11px] text-slate-500 font-mono space-y-1">
          <p>Protected by VortexOps Master Key & Rate Limiter</p>
          <p className="text-[10px]">© 2026 VortexOps Technologies Inc. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};
