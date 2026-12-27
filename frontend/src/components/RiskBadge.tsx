import React from 'react';
import { RiskLevel } from '../types';
import { ShieldCheck, ShieldAlert, AlertTriangle, AlertOctagon, CheckCircle2 } from 'lucide-react';

interface RiskBadgeProps {
  level: RiskLevel;
  score?: number;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const getRiskConfig = (level: RiskLevel) => {
  switch (level) {
    case 'SAFE':
      return {
        bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
        solidBg: 'bg-emerald-500',
        color: '#10b981',
        label: 'SAFE',
        icon: CheckCircle2,
        description: 'Optimal road conditions & minimal risk',
      };
    case 'LOW':
      return {
        bg: 'bg-lime-500/10 text-lime-400 border-lime-500/30',
        solidBg: 'bg-lime-500',
        color: '#84cc16',
        label: 'LOW RISK',
        icon: ShieldCheck,
        description: 'Normal driving conditions with minor cautions',
      };
    case 'MODERATE':
      return {
        bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        solidBg: 'bg-amber-500',
        color: '#eab308',
        label: 'MODERATE RISK',
        icon: AlertTriangle,
        description: 'Caution advised: minor hazards or surface wear',
      };
    case 'HIGH':
      return {
        bg: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
        solidBg: 'bg-orange-500',
        color: '#f97316',
        label: 'HIGH RISK',
        icon: ShieldAlert,
        description: 'Severe hazards detected: waterlogging or damaged road',
      };
    case 'CRITICAL':
      return {
        bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse',
        solidBg: 'bg-rose-600',
        color: '#ef4444',
        label: 'CRITICAL RISK',
        icon: AlertOctagon,
        description: 'Danger: Avoid travel, active flood or road obstruction',
      };
    default:
      return {
        bg: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
        solidBg: 'bg-slate-500',
        color: '#64748b',
        label: 'UNKNOWN',
        icon: ShieldCheck,
        description: 'Pending analysis',
      };
  }
};

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  score,
  size = 'md',
  showIcon = true,
}) => {
  const config = getRiskConfig(level);
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 space-x-1',
    md: 'text-sm px-3 py-1 space-x-1.5',
    lg: 'text-base px-4 py-2 space-x-2 font-semibold',
  }[size];

  const iconSizes = {
    sm: 12,
    md: 16,
    lg: 20,
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-full border ${config.bg} ${sizeClasses} font-medium transition-all`}
    >
      {showIcon && <Icon size={iconSizes} className="shrink-0" />}
      <span>{config.label}</span>
      {score !== undefined && (
        <span className="ml-1 opacity-75 text-xs font-mono font-bold">
          ({score}/100)
        </span>
      )}
    </span>
  );
};
