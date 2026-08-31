import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral' | 'outline' | 'cyan';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
  pulse?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  pulse = false,
  className,
  ...props
}) => {
  const variantStyles = {
    success: 'bg-emerald-950/70 text-emerald-400 border-emerald-700/50 shadow-emerald-950/20',
    warning: 'bg-amber-950/70 text-amber-300 border-amber-700/50 shadow-amber-950/20',
    danger: 'bg-rose-950/70 text-rose-300 border-rose-700/50 shadow-rose-950/20',
    info: 'bg-sky-950/70 text-sky-300 border-sky-700/50 shadow-sky-950/20',
    purple: 'bg-purple-950/70 text-purple-300 border-purple-700/50 shadow-purple-950/20',
    cyan: 'bg-cyan-950/70 text-cyan-300 border-cyan-700/50 shadow-cyan-950/20',
    neutral: 'bg-slate-800/80 text-slate-300 border-slate-700/60 shadow-slate-950/20',
    outline: 'bg-transparent text-slate-300 border-slate-700 hover:border-slate-500'
  };

  const dotStyles = {
    success: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
    warning: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
    danger: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]',
    info: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]',
    purple: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.8)]',
    cyan: 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]',
    neutral: 'bg-slate-400',
    outline: 'bg-slate-400'
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[10px] font-medium',
    md: 'px-2.5 py-1 text-xs font-semibold',
    lg: 'px-3 py-1.5 text-sm font-semibold'
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border shadow-sm transition-colors',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full shrink-0',
            dotStyles[variant],
            pulse && 'animate-ping'
          )}
        />
      )}
      {children}
    </span>
  );
};
