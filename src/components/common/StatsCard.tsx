import React from 'react';
import { Card } from './Card';
import { cn } from '@/lib/utils';

export interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  progress?: {
    current: number;
    max: number;
    unit?: string;
    color?: string;
  };
  glow?: 'cyan' | 'emerald' | 'rose' | 'indigo' | 'none';
  onClick?: () => void;
  className?: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  progress,
  glow = 'none',
  onClick,
  className
}) => {
  return (
    <Card
      hoverEffect={!!onClick}
      glow={glow}
      className={cn('cursor-default select-none', onClick && 'cursor-pointer', className)}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-400 tracking-wide uppercase">{title}</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-extrabold text-white tracking-tight">{value}</h3>
            {trend && (
              <span className={cn(
                'text-xs font-semibold px-1.5 py-0.5 rounded-md flex items-center',
                trend.isPositive ? 'text-emerald-400 bg-emerald-950/60' : 'text-rose-400 bg-rose-950/60'
              )}>
                {trend.isPositive ? '↑' : '↓'} {trend.value}
              </span>
            )}
          </div>
          {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
        </div>
        <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-cyan-400 shrink-0 shadow-inner">
          {icon}
        </div>
      </div>

      {progress && (
        <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Utilisasi Kapasitas</span>
            <span className="font-mono font-semibold text-slate-200">
              {progress.current} / {progress.max} {progress.unit || ''} ({Math.round((progress.current / progress.max) * 100)}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                progress.color || (
                  (progress.current / progress.max) > 0.85
                    ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]'
                    : (progress.current / progress.max) > 0.7
                    ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                    : 'bg-gradient-to-r from-cyan-500 to-emerald-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]'
                )
              )}
              style={{ width: `${Math.min(100, (progress.current / progress.max) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </Card>
  );
};
