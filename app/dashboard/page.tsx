'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, LogOut, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useToast, ToastType } from '@/components/ui/Toast';
import { Sidebar } from '@/components/ui/Sidebar';
import { WelcomeBanner } from '@/components/ui/WelcomeBanner';
import { BreakCard } from '@/components/ui/BreakCard';
import { Timer } from '@/components/ui/Timer';
import { Modal } from '@/components/ui/Modal';
import { PinPad } from '@/components/ui/PinPad';
import { BREAK_CONFIGS, WELLNESS_NUDGES, BreakTypeId } from '@/lib/constants';
import { db } from '@/lib/supabase';
import { formatLocalTimeOnly, formatLocalDateOnly } from '@/lib/utils';

export default function EmployeeDashboard() {
  const {
    user,
    activeBreak,
    clockOut,
    startBreakSession,
    endBreakSession,
    checkActiveSession
  } = useAuth();

  const { addToast } = useToast();

  // Clock state
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  // Modal Flow States
  const [activeModalFlow, setActiveModalFlow] = useState<'none' | 'clock-out' | 'start-break' | 'end-break' | 'reconciliation'>('none');
  const [selectedBreakType, setSelectedBreakType] = useState<BreakTypeId | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  
  // Settings for wellness nudges
  const [nudgeIntervalMinutes, setNudgeIntervalMinutes] = useState(30);

  // Reconciliation data
  const [unclosedBreak, setUnclosedBreak] = useState<any>(null);

  // Initialize clock
  useEffect(() => {
    setCurrentTime(new Date());
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch settings for wellness nudges
  useEffect(() => {
    const fetchNudgeSetting = async () => {
      try {
        const val = await db.settings.getSettingByKey('hydration_nudge_interval_minutes');
        if (val) {
          setNudgeIntervalMinutes(parseInt(val));
        }
      } catch (e) {
        console.error('Failed to load nudge setting, using default 30m');
      }
    };
    fetchNudgeSetting();
  }, []);

  // Setup background Wellness Nudges loop
  useEffect(() => {
    if (!user) return;
    
    let nudgeIdx = 0;
    const intervalMs = nudgeIntervalMinutes * 60 * 1000;

    // Standard wellness nudge trigger
    const triggerNudge = () => {
      const msg = WELLNESS_NUDGES[nudgeIdx % WELLNESS_NUDGES.length];
      const types: ToastType[] = ['info', 'success', 'warning', 'info'];
      addToast(msg, types[nudgeIdx % types.length], 8000);
      nudgeIdx++;
    };

    // Trigger one minor nudge after 1 minute of logging in as a welcome nudge
    const welcomeNudgeTimeout = setTimeout(() => {
      triggerNudge();
    }, 60000);

    const nudgeInterval = setInterval(triggerNudge, intervalMs);

    return () => {
      clearTimeout(welcomeNudgeTimeout);
      clearInterval(nudgeInterval);
    };
  }, [user, nudgeIntervalMinutes]);

  // Run Time Reconciliation checks on load / page refresh
  useEffect(() => {
    const checkReconciliation = async () => {
      if (!user) return;
      try {
        // Query database for active break
        const active = await db.breakLogs.getActiveBreak(user.id);
        
        // If there's an active break but the local auth context doesn't track it,
        // or if it was started on a previous day and never closed!
        if (active) {
          const todayStr = new Date().toISOString().split('T')[0];
          if (active.date !== todayStr) {
            // Unclosed break from a previous day detected!
            setUnclosedBreak(active);
            setActiveModalFlow('reconciliation');
          }
        }
      } catch (e) {
        console.error('Error running break reconciliation check', e);
      }
    };

    checkReconciliation();
  }, [user, activeBreak]);

  // Handlers
  const handleOpenClockOut = () => {
    setPinInput('');
    setPinError(false);
    setActiveModalFlow('clock-out');
  };

  const handleClockOutConfirm = async () => {
    setModalLoading(true);
    setPinError(false);
    
    const res = await clockOut(pinInput);
    setModalLoading(false);
    
    if (res.success) {
      addToast('Day ended. Clock out logged successfully.', 'success');
      setActiveModalFlow('none');
    } else {
      setPinError(true);
      setPinInput('');
      addToast(res.error || 'Invalid PIN.', 'error');
      setTimeout(() => setPinError(false), 600);
    }
  };

  const handleStartBreakClick = (type: BreakTypeId) => {
    setSelectedBreakType(type);
    setPinInput('');
    setPinError(false);
    setActiveModalFlow('start-break');
  };

  const handleStartBreakConfirm = async () => {
    if (!selectedBreakType) return;
    setModalLoading(true);
    setPinError(false);

    const res = await startBreakSession(selectedBreakType, pinInput);
    setModalLoading(false);

    if (res.success) {
      addToast(`${BREAK_CONFIGS[selectedBreakType].label} started.`, 'success');
      setActiveModalFlow('none');
      setSelectedBreakType(null);
    } else {
      setPinError(true);
      setPinInput('');
      addToast(res.error || 'Invalid PIN.', 'error');
      setTimeout(() => setPinError(false), 600);
    }
  };

  const handleEndBreakClick = () => {
    setPinInput('');
    setPinError(false);
    setActiveModalFlow('end-break');
  };

  const handleEndBreakConfirm = async () => {
    if (!activeBreak) return;
    const breakType = activeBreak.break_type;
    setModalLoading(true);
    setPinError(false);

    const res = await endBreakSession(pinInput);
    setModalLoading(false);

    if (res.success) {
      setActiveModalFlow('none');
      if (res.exceeded) {
        addToast(
          `Break exceeded limit by ${res.exceededMinutes} minutes. HR has been notified.`,
          'warning'
        );
      } else {
        addToast(`Break ended. Duration: ${res.durationText}.`, 'success');
      }
      // Force reload fresh session states
      checkActiveSession();
    } else {
      setPinError(true);
      setPinInput('');
      addToast(res.error || 'Invalid PIN.', 'error');
      setTimeout(() => setPinError(false), 600);
    }
  };

  const handleReconcilePreviousBreak = async () => {
    if (!unclosedBreak) return;
    setModalLoading(true);
    setPinError(false);
    try {
      // Validate PIN using user session pin
      const hashed = await db.users.selectById(user!.id).then(u => u.pin);
      const inputHashed = await import('@/lib/utils').then(u => u.hashPin(pinInput));
      
      if (hashed !== inputHashed) {
        setPinError(true);
        setPinInput('');
        addToast('Invalid PIN.', 'error');
        setTimeout(() => setPinError(false), 600);
        setModalLoading(false);
        return;
      }

      // Close the break at its start date + 1 minute (or now) so it doesn't log millions of seconds
      await db.breakLogs.endBreak(user!.id, true);
      addToast('Unclosed previous break ended and archived.', 'success');
      setUnclosedBreak(null);
      setActiveModalFlow('none');
      checkActiveSession();
    } catch (e: any) {
      addToast(e.message || 'Failed to reconcile previous break.', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="flex min-h-screen pl-60 bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">
      {/* Navigation Sidebar */}
      <Sidebar />

      {/* Main Panel */}
      <main className="flex-grow p-8 max-w-7xl mx-auto flex flex-col justify-start">
        
        {/* Animated Welcome Banner */}
        <WelcomeBanner />

        {/* Header Clock Bar */}
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/40 pb-6 mb-8 select-none">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Live Attendance Card
            </h2>
            <div className="flex items-center gap-3">
              <span className="font-mono text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                {currentTime ? formatLocalTimeOnly(currentTime.toISOString()) : '--:--:--'}
              </span>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200/30 dark:border-slate-800 px-3 py-1 rounded-xl shadow-sm">
                {currentTime ? formatLocalDateOnly(currentTime.toISOString()) : 'Date Loading...'}
              </span>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenClockOut}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Clock Out</span>
          </motion.button>
        </div>

        {/* Dashboard Panels Grid */}
        <div className="relative flex-grow">
          <AnimatePresence mode="wait">
            
            {/* TIMER OVERLAY (When Break Active) */}
            {activeBreak ? (
              <motion.div
                key="timer-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ type: 'spring', damping: 25 }}
                className="flex items-center justify-center min-h-[400px]"
              >
                <Timer
                  breakType={activeBreak.break_type}
                  startTime={activeBreak.start_time}
                  maxMinutes={
                    activeBreak.break_type === 'lunch'
                      ? 30
                      : activeBreak.break_type === 'tea_coffee'
                        ? 15
                        : activeBreak.break_type === 'smoke'
                          ? 10
                          : null
                  }
                  onEndBreak={handleEndBreakClick}
                />
              </motion.div>
            ) : (
              /* BREAK CARD GRID (When working) */
              <motion.div
                key="grid-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex flex-col gap-1 select-none">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    Break Management
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-medium">
                    Start a break by clicking on its category. You will be prompted to enter your 6-digit verification PIN to confirm.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <BreakCard breakType="lunch" onStart={handleStartBreakClick} />
                  <BreakCard breakType="tea_coffee" onStart={handleStartBreakClick} />
                  <BreakCard breakType="smoke" onStart={handleStartBreakClick} />
                  <BreakCard breakType="washroom" onStart={handleStartBreakClick} />
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </main>

      {/* CLOCK OUT PIN MODAL */}
      <Modal
        isOpen={activeModalFlow === 'clock-out'}
        onClose={() => !modalLoading && setActiveModalFlow('none')}
        title="Confirm Day End Clock-Out"
        size="sm"
      >
        <div className="flex flex-col items-center gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center font-sans">
            Enter your 6-digit PIN to clock out and end your working day. Any active breaks will be closed automatically.
          </p>
          <PinPad
            pin={pinInput}
            onChange={setPinInput}
            error={pinError}
            disabled={modalLoading}
            onConfirm={handleClockOutConfirm}
          />
          {pinInput.length === 6 && (
            <button
              onClick={handleClockOutConfirm}
              disabled={modalLoading}
              className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors mt-2 cursor-pointer shadow-md"
            >
              {modalLoading ? 'Clocking Out...' : 'Confirm Clock Out'}
            </button>
          )}
        </div>
      </Modal>

      {/* START BREAK AUTHORIZE MODAL */}
      <Modal
        isOpen={activeModalFlow === 'start-break'}
        onClose={() => !modalLoading && setActiveModalFlow('none')}
        title={`Authorize ${selectedBreakType ? BREAK_CONFIGS[selectedBreakType].label : ''} Break`}
        size="sm"
      >
        <div className="flex flex-col items-center gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center font-sans">
            Enter your 6-digit verification PIN to start this break. The timer will start immediately.
          </p>
          <PinPad
            pin={pinInput}
            onChange={setPinInput}
            error={pinError}
            disabled={modalLoading}
            onConfirm={handleStartBreakConfirm}
          />
          {pinInput.length === 6 && (
            <button
              onClick={handleStartBreakConfirm}
              disabled={modalLoading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors mt-2 cursor-pointer shadow-md"
            >
              {modalLoading ? 'Authorizing...' : 'Authorize Break'}
            </button>
          )}
        </div>
      </Modal>

      {/* END BREAK CONFIRM MODAL */}
      <Modal
        isOpen={activeModalFlow === 'end-break'}
        onClose={() => !modalLoading && setActiveModalFlow('none')}
        title={`Confirm End of Break`}
        size="sm"
      >
        <div className="flex flex-col items-center gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center font-sans">
            Enter your 6-digit verification PIN to end this break. Your status will return to Working.
          </p>
          <PinPad
            pin={pinInput}
            onChange={setPinInput}
            error={pinError}
            disabled={modalLoading}
            onConfirm={handleEndBreakConfirm}
          />
          {pinInput.length === 6 && (
            <button
              onClick={handleEndBreakConfirm}
              disabled={modalLoading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors mt-2 cursor-pointer shadow-md"
            >
              {modalLoading ? 'Confirming...' : 'End Break'}
            </button>
          )}
        </div>
      </Modal>

      {/* TIME RECONCILIATION MODAL */}
      <Modal
        isOpen={activeModalFlow === 'reconciliation'}
        onClose={() => {}} // Block closing until reconciled
        showCloseButton={false}
        closeOnOverlayClick={false}
        title="Unclosed Break Detected"
        size="sm"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-full animate-pulse">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center font-sans leading-relaxed">
            You have an active, unclosed <strong>{unclosedBreak ? BREAK_CONFIGS[unclosedBreak.break_type as BreakTypeId]?.label : 'break'}</strong> that started on <strong>{unclosedBreak ? formatLocalDateOnly(unclosedBreak.start_time) : '--'}</strong>. Please enter your PIN to close it.
          </p>
          
          <PinPad
            pin={pinInput}
            onChange={setPinInput}
            error={pinError}
            disabled={modalLoading}
            onConfirm={handleReconcilePreviousBreak}
          />
          
          {pinInput.length === 6 && (
            <button
              onClick={handleReconcilePreviousBreak}
              disabled={modalLoading}
              className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors mt-2 cursor-pointer shadow-md"
            >
              {modalLoading ? 'Archiving Break...' : 'End Previous Break'}
            </button>
          )}
        </div>
      </Modal>
    </div>
  );
}
