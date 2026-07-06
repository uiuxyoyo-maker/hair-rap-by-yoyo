'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Utensils, Coffee, Flame, Bath, Play } from 'lucide-react';
import { BREAK_CONFIGS, BreakTypeId } from '@/lib/constants';

interface BreakCardProps {
  breakType: BreakTypeId;
  onStart: (breakType: BreakTypeId) => void;
  disabled?: boolean;
}

export const BreakCard: React.FC<BreakCardProps> = ({
  breakType,
  onStart,
  disabled = false
}) => {
  const config = BREAK_CONFIGS[breakType];

  // Map icon strings to actual Lucide component instances
  const getIcon = () => {
    switch (config.icon) {
      case 'Utensils':
        return <Utensils className="w-6 h-6" />;
      case 'Coffee':
        return <Coffee className="w-6 h-6" />;
      case 'Flame':
        return <Flame className="w-6 h-6" />;
      case 'Bath':
        return <Bath className="w-6 h-6" />;
      default:
        return <Coffee className="w-6 h-6" />;
    }
  };

  const limitText = config.maxMinutes ? `${config.maxMinutes} min max` : 'No limit';

  return (
    <motion.div
      whileHover={disabled ? {} : { scale: 1.02, y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`relative flex flex-col p-6 rounded-2xl border transition-all duration-300 shadow-sm hover:shadow-md ${
        disabled 
          ? 'bg-slate-100/40 border-slate-200/40 opacity-50 dark:bg-slate-900/20 dark:border-slate-800/30' 
          : 'bg-white/60 dark:bg-slate-800/50 backdrop-blur-md border-white/20 dark:border-slate-700/30 hover:border-blue-500/30 dark:hover:border-blue-400/30'
      }`}
    >
      {/* Icon Badge */}
      <div className={`self-start p-3 rounded-xl mb-4 ${config.bgLight}`}>
        {getIcon()}
      </div>

      {/* Details */}
      <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
        {config.label}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider mb-5">
        {limitText}
      </p>

      {/* Action Button */}
      <button
        onClick={() => !disabled && onStart(breakType)}
        disabled={disabled}
        className={`mt-auto flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
          disabled
            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/10 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer active:scale-[0.98]'
        }`}
      >
        <Play className="w-3.5 h-3.5 fill-current" />
        <span>Start</span>
      </button>
    </motion.div>
  );
};
