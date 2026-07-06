'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Utensils, Coffee, Flame, Bath, Clock, AlertTriangle } from 'lucide-react';
import { BREAK_CONFIGS, BreakTypeId } from '@/lib/constants';
import { formatTime } from '@/lib/utils';

interface TimerProps {
  breakType: BreakTypeId;
  startTime: string;
  maxMinutes: number | null;
  onEndBreak: () => void;
}

export const Timer: React.FC<TimerProps> = ({
  breakType,
  startTime,
  maxMinutes,
  onEndBreak
}) => {
  const [elapsed, setElapsed] = useState(0);

  const config = BREAK_CONFIGS[breakType];
  const totalSeconds = maxMinutes ? maxMinutes * 60 : 0;
  const isCountdown = maxMinutes !== null;

  useEffect(() => {
    const startMs = new Date(startTime).getTime();
    
    const updateTimer = () => {
      const nowMs = Date.now();
      const diffSeconds = Math.max(0, Math.floor((nowMs - startMs) / 1000));
      setElapsed(diffSeconds);
    };

    updateTimer(); // run once immediately
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  // Compute timer display state
  let timeText = '00:00';
  let isAmber = false;
  let isRed = false;
  let progress = 0; // 0 to 1

  if (isCountdown) {
    const remaining = totalSeconds - elapsed;
    if (remaining >= 0) {
      timeText = formatTime(remaining);
      progress = remaining / totalSeconds;
      if (remaining <= 120) {
        isAmber = true; // Last 2 minutes
      }
    } else {
      // Exceeded limit
      const exceeded = elapsed - totalSeconds;
      timeText = `-${formatTime(exceeded)}`;
      progress = 0; // Ring is fully empty/depleted
      isRed = true;
    }
  } else {
    // Washroom (Count up)
    timeText = formatTime(elapsed);
    // Target is 15 minutes (900 seconds) for progress ring representation
    const washroomTarget = 15 * 60;
    progress = Math.min(1, elapsed / washroomTarget);
    if (elapsed >= washroomTarget) {
      isAmber = true;
    }
  }

  // Icons Mapping
  const iconMap = {
    lunch: <Utensils className="w-8 h-8" />,
    tea_coffee: <Coffee className="w-8 h-8" />,
    smoke: <Flame className="w-8 h-8" />,
    washroom: <Bath className="w-8 h-8" />
  };

  // Ring configurations
  const radius = 110;
  const stroke = 10;
  const circumference = 2 * Math.PI * radius; // ~691
  const strokeDashoffset = isCountdown
    ? circumference - progress * circumference
    : circumference - progress * circumference; // fill up or deplete

  // Theme colors for timer ring
  let ringColor = 'stroke-blue-600 dark:stroke-blue-400';
  if (isRed) {
    ringColor = 'stroke-rose-600 dark:stroke-rose-500';
  } else if (isAmber) {
    ringColor = 'stroke-amber-500 dark:stroke-amber-400';
  } else {
    // Default config colors
    if (breakType === 'lunch') ringColor = 'stroke-amber-500 dark:stroke-amber-400';
    if (breakType === 'tea_coffee') ringColor = 'stroke-blue-500 dark:stroke-blue-400';
    if (breakType === 'smoke') ringColor = 'stroke-purple-500 dark:stroke-purple-400';
    if (breakType === 'washroom') ringColor = 'stroke-teal-500 dark:stroke-teal-400';
  }

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white/40 dark:bg-slate-900/40 rounded-3xl border border-white/20 dark:border-slate-800/40 backdrop-blur-md max-w-sm w-full mx-auto shadow-2xl">
      <div className="flex items-center gap-2.5 mb-6 px-4 py-1.5 rounded-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/40 dark:border-slate-700/40 shadow-sm">
        <span className="text-slate-600 dark:text-slate-300 flex items-center justify-center">
          {iconMap[breakType]}
        </span>
        <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm tracking-wide">
          {config.label}
        </span>
      </div>

      {/* Circle Ring Timer */}
      <div className="relative flex items-center justify-center mb-8">
        <svg className="w-64 h-64 transform -rotate-90">
          {/* Background circle */}
          <circle
            cx="128"
            cy="128"
            r={radius}
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth={stroke}
            fill="transparent"
          />
          {/* Progress circle */}
          <motion.circle
            cx="128"
            cy="128"
            r={radius}
            className={ringColor}
            strokeWidth={stroke}
            fill="transparent"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.5, ease: 'linear' }}
            strokeLinecap="round"
          />
        </svg>

        {/* Text Timer */}
        <div className="absolute flex flex-col items-center justify-center">
          <motion.span
            animate={isRed ? { scale: [1, 1.05, 1], opacity: [1, 0.8, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${
              isRed 
                ? 'text-rose-600 dark:text-rose-500' 
                : isAmber 
                  ? 'text-amber-500 dark:text-amber-400' 
                  : 'text-slate-800 dark:text-slate-100'
            }`}
          >
            {timeText}
          </motion.span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium tracking-widest mt-1">
            {isRed ? 'LIMIT EXCEEDED' : isCountdown ? 'REMAINING' : 'ELAPSED'}
          </span>
        </div>
      </div>

      {isRed && (
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-semibold px-4 py-2 bg-rose-500/10 border border-rose-500/20 rounded-xl mb-6 text-center leading-relaxed">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 animate-bounce" />
          <span>Break exceeded limit! End it now to minimize notification flags.</span>
        </div>
      )}

      {isAmber && !isRed && (
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-semibold px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl mb-6 text-center leading-relaxed">
          <Clock className="w-4 h-4 flex-shrink-0" />
          <span>{isCountdown ? "Warning: Less than 2 minutes left!" : "Break is exceeding 15 minutes!"}</span>
        </div>
      )}

      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onEndBreak}
        className="w-full bg-slate-900 text-white font-semibold py-3.5 px-6 rounded-2xl hover:bg-slate-800 active:bg-slate-950 transition-colors shadow-lg shadow-slate-900/10 dark:bg-blue-600 dark:hover:bg-blue-500 dark:shadow-blue-500/15 text-sm uppercase tracking-wider"
      >
        End Break
      </motion.button>
    </div>
  );
};
