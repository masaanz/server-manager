import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  X, 
  Smartphone, 
  Copy, 
  Check, 
  AlertTriangle, 
  RefreshCw, 
  Lock, 
  KeyRound, 
  ShieldAlert,
  QrCode
} from 'lucide-react';
import { api } from '../../lib/api';
import { TwoFactorSetupResponse } from '../../types';

interface TwoFactorSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  is2FAEnabled: boolean;
  onSuccess: () => void;
}

export const TwoFactorSetupModal: React.FC<TwoFactorSetupModalProps> = ({
  isOpen,
  onClose,
  is2FAEnabled,
  onSuccess
}) => {
  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [otpCode, setOtpCode] = useState<string>('');
  const [disablePassword, setDisablePassword] = useState<string>('');
  const [verifyLoading, setVerifyLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && !is2FAEnabled) {
      fetchSetupData();
    }
  }, [isOpen, is2FAEnabled]);

  const fetchSetupData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.setup2FA();
      if (res.success) {
        setSetupData(res);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyiapkan autentikasi 2FA');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const copySecret = () => {
    if (!setupData?.secret) return;
    navigator.clipboard.writeText(setupData.secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6) {
      setErrorMessage('Masukkan 6 digit kode OTP dari Google Authenticator');
      return;
    }

    setVerifyLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.verify2FA(otpCode);
      if (res.success) {
        setSuccessMessage('Autentikasi 2-Faktor berhasil diaktifkan!');
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1500);
      } else {
        setErrorMessage(res.message || 'Kode OTP tidak cocok.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Kode OTP tidak valid.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.disable2FA(disablePassword);
      if (res.success) {
        setSuccessMessage('2FA telah dinonaktifkan.');
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1500);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menonaktifkan 2FA');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                {is2FAEnabled ? 'Kelola Autentikasi 2-Faktor (2FA)' : 'Aktivasi Google Authenticator (2FA)'}
              </h3>
              <p className="text-xs text-slate-400">RFC 6238 TOTP Two-Factor Security</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          
          {/* Alerts */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {is2FAEnabled ? (
            /* Disable 2FA Form */
            <form onSubmit={handleDisable} className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                <div className="flex items-center gap-2 font-bold mb-1 text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  Akun Anda Saat Ini Dilindungi 2FA
                </div>
                Setiap kali login, Anda akan diminta memasukkan 6 digit kode dari aplikasi autentikator.
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300">
                  Konfirmasi Password untuk Menonaktifkan 2FA:
                </label>
                <input
                  type="password"
                  value={disablePassword}
                  onChange={e => setDisablePassword(e.target.value)}
                  placeholder="Masukkan password akun Anda..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800"
                >
                  Tutup
                </button>

                <button
                  type="submit"
                  disabled={verifyLoading}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {verifyLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Nonaktifkan 2FA</span>
                </button>
              </div>
            </form>
          ) : (
            /* Enable 2FA Setup Form */
            <form onSubmit={handleVerify} className="space-y-4">
              
              {loading ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                  <span>Menyiapkan kunci enkripsi 2FA...</span>
                </div>
              ) : setupData ? (
                <>
                  {/* Step 1: Scan QR or Copy Key */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-300">
                      1. Scan QR Code atau Salin Kunci Rahasia
                    </p>
                    
                    {/* Visual QR Simulator & URI */}
                    <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 flex flex-col items-center text-center space-y-3">
                      <div className="p-3 bg-white rounded-xl shadow-lg">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(setupData.otpAuthUrl)}`}
                          alt="2FA QR Code"
                          className="w-32 h-32"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Scan dengan <strong>Google Authenticator</strong>, <strong>Authy</strong>, atau <strong>1Password</strong>
                      </p>
                    </div>

                    {/* Manual Secret Code */}
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-between gap-2 font-mono text-xs">
                      <span className="text-cyan-300 tracking-wider truncate">{setupData.secret}</span>
                      <button
                        type="button"
                        onClick={copySecret}
                        className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs transition shrink-0 flex items-center gap-1"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Step 2: Input 6-Digit OTP */}
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <label className="text-xs font-semibold text-slate-300">
                      2. Masukkan 6-Digit Kode Verifikasi OTP
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Contoh: 123456"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-center text-xl tracking-[0.5em] font-mono text-cyan-300 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
                      autoFocus
                      required
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800"
                    >
                      Batal
                    </button>

                    <button
                      type="submit"
                      disabled={verifyLoading || otpCode.length < 6}
                      className="px-5 py-2 rounded-xl text-xs font-semibold text-black bg-cyan-400 hover:bg-cyan-300 transition shadow-lg shadow-cyan-950/50 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {verifyLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                      <span>Verifikasi & Aktifkan</span>
                    </button>
                  </div>
                </>
              ) : null}

            </form>
          )}

        </div>

      </div>
    </div>
  );
};
