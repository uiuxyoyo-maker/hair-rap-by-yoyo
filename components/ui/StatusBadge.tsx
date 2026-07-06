'use client';

import React from 'react';
import { Play, Coffee, Utensils, Flame, Bath, ShieldAlert, Power } from 'lucide-react';

export type BadgeStatus = 'working' | 'lunch' | 'tea_coffee' | 'smoke' | 'washroom' | 'exceeded' | 'offline';

interface StatusBadgeProps {
  status: BadgeStatus;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const statusConfig = {
    working: {
      label: 'Working',
      bg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400',
      icon: <Play className="w-3.5 h-3.5" />,
      dot: 'bg-emerald-500'
    },
    lunch: {
      label: 'On Lunch',
      bg: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
      icon: <Utensils className="w-3.5 h-3.5" />,
      dot: 'bg-amber-500'
    },
    tea_coffee: {
      label: 'On Tea Break',
      bg: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
      icon: <Coffee className="w-3.5 h-3.5" />,
      dot: 'bg-blue-500'
    },
    smoke: {
      label: 'On Smoke Break',
      bg: 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400',
      icon: <Flame className="w-3.5 h-3.5" />,
      dot: 'bg-purple-500'
    },
    washroom: {
      label: 'On Washroom Break',
      bg: 'bg-teal-500/10 border-teal-500/20 text-teal-600 dark:text-teal-400',
      icon: <Bath className="w-3.5 h-3.5" />,
      dot: 'bg-teal-500'
    },
    exceeded: {
      label: 'Limit Exceeded',
      bg: 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400 animate-pulse',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-bounce" />,
      dot: 'bg-rose-500 ring-4 ring-rose-500/20'
    },
    offline: {
      label: 'Offline',
      bg: 'bg-slate-500/10 border-slate-500/20 text-slate-500 dark:text-slate-400',
      icon: <Power className="w-3.5 h-3.5" />,
      dot: 'bg-slate-400'
    }
  };

  const config = statusConfig[status] || statusConfig.offline;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border shadow-sm select-none ${config.bg} ${className}`}
    >
      <span className="flex-shrink-0">{config.icon}</span>
      <span className="font-sans leading-none">{config.label}</span>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} flex-shrink-0`} />
    </span>
  );
};
