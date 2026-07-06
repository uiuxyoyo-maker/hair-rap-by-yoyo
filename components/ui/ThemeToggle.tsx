'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/lib/theme-context';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative flex items-center justify-between w-14 h-8 bg-slate-200 dark:bg-slate-800 rounded-full p-1 cursor-pointer outline-none transition-colors duration-300 border border-slate-300/40 dark:border-slate-700/40"
      aria-label="Toggle theme mode"
    >
      {/* Light Icon */}
      <Sun className="w-4 h-4 text-amber-500 ml-1 z-10" />

      {/* Dark Icon */}
      <Moon className="w-4 h-4 text-blue-400 mr-1 z-10" />

      {/* Animated Selector Handle */}
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute left-1 w-6 h-6 bg-white dark:bg-slate-900 rounded-full shadow-md border border-slate-200/50 dark:border-slate-800"
        style={theme === 'dark' ? { x: 22 } : { x: 0 }}
      />
    </button>
  );
};
