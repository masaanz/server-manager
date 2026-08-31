import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Copy, 
  Check, 
  Terminal, 
  Cpu, 
  ShieldAlert, 
  Zap, 
  RefreshCw,
  Layers,
  ArrowRight
} from 'lucide-react';
import { api } from '../../lib/api';
import { AiDiagnosisResult } from '../../types';

interface AiLogDiagnosisModalProps {
  isOpen: boolean;
  onClose: () => void;
  logText: string;
  contextTitle?: string;
  contextType?: 'deploy' | 'docker' | 'nginx' | 'server';
}

export const AiLogDiagnosisModal: React.FC<AiLogDiagnosisModalProps> = ({
  isOpen,
  onClose,
  logText,
  contextTitle = 'Deployment Error Log',
  contextType = 'deploy'
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [diagnosis, setDiagnosis] = useState<AiDiagnosisResult | null>(null);
  const [modelSource, setModelSource] = useState<string>('gemini-3.5-flash');
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runDiagnosis = async () => {
    if (!logText) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.diagnoseLog(logText, contextType);
      if (res.success && res.data) {
        setDiagnosis(res.data);
        setModelSource(res.source || 'AI Engine');
      } else {
        setErrorMsg('Gagal memproses diagnosis error.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghubungi service AI');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && logText) {
      runDiagnosis();
    }
  }, [isOpen, logText]);

  if (!isOpen) return null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getSeverityBadge = (severity?: string) => {
    switch (severity?.toLowerCase()) {
      case 'critical':
        return {
          bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
          dot: 'bg-rose-500',
          label: 'CRITICAL SEVERITY'
        };
      case 'high':
        return {
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          dot: 'bg-amber-500',
          label: 'HIGH SEVERITY'
        };
      case 'medium':
        return {
          bg: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
          dot: 'bg-blue-500',
          label: 'MEDIUM SEVERITY'
        };
      default:
        return {
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          dot: 'bg-emerald-500',
          label: 'LOW SEVERITY'
        };
    }
  };

  const sev = getSeverityBadge(diagnosis?.severity);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-950/40 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Neon Top Header Accent */}
        <div className="h-1 w-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500 animate-pulse" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/40 text-cyan-400 shadow-inner">
              <Sparkles className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-lg tracking-tight">AI DevOps Incident Diagnostician</h3>
                <span className="px-2 py-0.5 text-[10px] font-mono font-medium rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  {modelSource}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{contextTitle}</p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin" />
                <Cpu className="w-6 h-6 text-cyan-400 absolute inset-0 m-auto animate-pulse" />
              </div>
              <div>
                <h4 className="font-semibold text-white text-base">Menganalisis Error Log dengan AI Engine...</h4>
                <p className="text-xs text-slate-400 max-w-sm mt-1">
                  Mengekstrak stack trace, mendeteksi akar masalah sistem, dan menyusun formula script auto-fix.
                </p>
              </div>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : diagnosis ? (
            <>
              {/* Title & Severity Meter */}
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2.5 py-0.5 text-[10px] font-bold tracking-wider rounded-md border flex items-center gap-1.5 ${sev.bg}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sev.dot} animate-ping`} />
                      {sev.label}
                    </span>
                    <span className="text-xs text-slate-400">
                      Confidence: <strong className="text-emerald-400">{diagnosis.confidence}%</strong>
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-white">{diagnosis.title}</h4>
                </div>

                <button
                  onClick={runDiagnosis}
                  className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-700/50 hover:bg-slate-700 rounded-lg border border-slate-600 transition flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Re-Diagnose
                </button>
              </div>

              {/* Summary */}
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                  📋 Ringkasan Masalah
                </label>
                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-750 text-slate-300 text-sm leading-relaxed">
                  {diagnosis.summary}
                </div>
              </div>

              {/* Root Cause */}
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  Akar Penyebab (Root Cause)
                </label>
                <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 text-amber-200/90 text-sm leading-relaxed">
                  {diagnosis.rootCause}
                </div>
              </div>

              {/* Step by Step Remediation */}
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  Langkah Perbaikan yang Direkomendasikan
                </label>
                <div className="space-y-2">
                  {diagnosis.stepsToFix?.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/30 border border-slate-750 text-xs text-slate-200">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1-Click Auto Fix Terminal Box */}
              {diagnosis.autoFixCommand && (
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                      1-Click Auto-Fix Script
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">Siap dieksekusi via WebSSH / Terminal</span>
                  </label>
                  
                  <div className="relative group rounded-xl bg-black/90 border border-emerald-500/30 p-3.5 font-mono text-xs text-emerald-400 shadow-inner">
                    <div className="pr-16 overflow-x-auto whitespace-pre-wrap select-all">
                      $ {diagnosis.autoFixCommand}
                    </div>

                    <button
                      onClick={() => copyToClipboard(diagnosis.autoFixCommand)}
                      className="absolute top-2.5 right-2.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 transition flex items-center gap-1"
                      title="Salin Perintah"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>AI DevOps Assistant Powered by VortexOps</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
