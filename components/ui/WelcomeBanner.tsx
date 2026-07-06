'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export const WelcomeBanner: React.FC = () => {
  const { user, motivationalQuote, refreshQuote } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    if (!user) return;

    // Determine greeting based on current local hours
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Good morning');
    } else if (hour < 17) {
      setGreeting('Good afternoon');
    } else {
      setGreeting('Good evening');
    }

    // Check localStorage dismissal for today
    const todayStr = new Date().toISOString().split('T')[0];
    const dismissalDate = localStorage.getItem(`hair_rap_welcome_dismiss_${user.id}`);
    
    if (dismissalDate !== todayStr) {
      setIsVisible(true);
    }
  }, [user]);

  const handleDismiss = () => {
    if (!user) return;
    const todayStr = new Date().toISOString().split('T')[0];
    localStorage.setItem(`hair_rap_welcome_dismiss_${user.id}`, todayStr);
    setIsVisible(false);
  };

  if (!user || !isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ type: 'spring', damping: 20, stiffness: 150 }}
        className="relative overflow-hidden mb-8 p-6 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-xl dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 dark:border dark:border-indigo-500/20"
      >
        {/* Subtle Decorative Background Circles */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute -bottom-8 left-1/4 w-32 h-32 bg-white/5 rounded-full pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10 pr-6">
          <div className="space-y-1.5 max-w-3xl">
            <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2 tracking-wide font-sans">
              <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
              <span>{greeting}, {user.full_name}!</span>
            </h2>
            
            {/* Animated Quote */}
            <motion.p
              key={motivationalQuote}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="text-sm md:text-base italic text-indigo-100/90 leading-relaxed font-sans font-medium select-none"
            >
              &ldquo;{motivationalQuote}&rdquo;
            </motion.p>
          </div>

          {/* Action button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={refreshQuote}
            className="flex items-center gap-1.5 bg-white/10 border border-white/20 hover:bg-white/20 py-2 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white transition-colors cursor-pointer self-start md:self-center"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Quote</span>
          </motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
