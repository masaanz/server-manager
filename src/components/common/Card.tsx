import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
  glow?: 'cyan' | 'emerald' | 'rose' | 'indigo' | 'none';
}

export const Card: React.FC<CardProps> = ({
  children,
  hoverEffect = false,
  glow = 'none',
  className,
  ...props
}) => {
  const glowStyles = {
    cyan: 'glass-card-glow-cyan border-cyan-500/20',
    emerald: 'glass-card-glow-emerald border-emerald-500/20',
    rose: 'glass-card-glow-rose border-rose-500/20',
    indigo: 'glass-card-glow-indigo border-indigo-500/20',
    none: ''
  };

  return (
    <div
      className={cn(
        'glass-panel rounded-2xl p-5 relative overflow-hidden transition-all duration-200',
        hoverEffect && 'glass-panel-hover',
        glowStyles[glow],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className,
  ...props
}) => (
  <div className={cn('flex items-center justify-between gap-3 mb-4', className)} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className,
  ...props
}) => (
  <h3 className={cn('text-base font-semibold text-slate-100 tracking-tight', className)} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className,
  ...props
}) => (
  <p className={cn('text-xs text-slate-400', className)} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className,
  ...props
}) => (
  <div className={cn('space-y-3', className)} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className,
  ...props
}) => (
  <div className={cn('mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3', className)} {...props}>
    {children}
  </div>
);
