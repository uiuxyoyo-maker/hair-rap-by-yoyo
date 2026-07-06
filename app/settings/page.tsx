'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, User, KeyRound, Building, CheckCircle2 } from 'lucide-react';
import { Sidebar } from '@/components/ui/Sidebar';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ui/Toast';
import { db } from '@/lib/supabase';
import { DEPARTMENTS } from '@/lib/constants';
import { hashPin } from '@/lib/utils';
import { PinPad } from '@/components/ui/PinPad';

export default function SettingsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  // Change PIN states
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  
  // Validation error states
  const [currentPinError, setCurrentPinError] = useState(false);
  const [newPinError, setNewPinError] = useState(false);
  
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Enter current PIN, 2: Enter new PIN, 3: Confirm new PIN
  const [loading, setLoading] = useState(false);

  const handleVerifyCurrentPin = async (pin: string) => {
    if (!user) return;
    setLoading(true);
    
    // Hash and compare
    const hashed = await hashPin(pin);
    if (hashed === user.pin) {
      setStep(2);
    } else {
      setCurrentPinError(true);
      setCurrentPin('');
      addToast('Current PIN is incorrect.', 'error');
      setTimeout(() => setCurrentPinError(false), 600);
    }
    setLoading(false);
  };

  const handleConfirmNewPin = async (confirmPinVal: string) => {
    if (!user) return;
    if (newPin !== confirmPinVal) {
      setNewPinError(true);
      setConfirmPin('');
      addToast('PINs do not match. Please try again.', 'error');
      setTimeout(() => setNewPinError(false), 600);
      return;
    }

    setLoading(true);
    try {
      const hashed = await hashPin(confirmPinVal);
      await db.users.updatePin(user.id, hashed);
      
      // Update session values
      user.pin = hashed;
      localStorage.setItem('hair_rap_session_user', JSON.stringify(user));

      addToast('Your security PIN has been successfully changed.', 'success');
      
      // Reset
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setStep(1);
    } catch (e: any) {
      addToast(e.message || 'Failed to update PIN.', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;
  const deptLabel = DEPARTMENTS.find(d => d.id === user.department)?.label || user.department;

  return (
    <div className="flex min-h-screen pl-60 bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Panel Content */}
      <main className="flex-grow p-8 max-w-4xl mx-auto flex flex-col justify-start">
        
        {/* Header Title */}
        <div className="border-b border-slate-200/50 dark:border-slate-800/40 pb-6 mb-8 select-none">
          <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Profile Settings
          </h2>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
            Account Configuration
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Column 1: Profile Info details card */}
          <div className="md:col-span-1 space-y-6">
            <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-4 select-none">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-750 pb-2.5">
                Profile Details
              </h3>

              {/* Name */}
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>Full Name</span>
                </span>
                <p className="text-sm font-semibold text-slate-850 dark:text-slate-200">{user.full_name}</p>
              </div>

              {/* Username */}
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Username</span>
                <p className="text-sm font-semibold text-slate-850 dark:text-slate-200">@{user.username}</p>
              </div>

              {/* Department */}
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" />
                  <span>Department</span>
                </span>
                <p className="text-sm font-semibold text-slate-850 dark:text-slate-200">{deptLabel}</p>
              </div>

              {/* System Role */}
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>System Role</span>
                </span>
                <p className="text-sm font-semibold text-slate-850 dark:text-slate-200 capitalize">{user.role === 'hr' ? 'HR Administrator' : 'Employee'}</p>
              </div>
            </div>
          </div>

          {/* Columns 2-3: Change PIN Pad Security Card */}
          <div className="md:col-span-2 space-y-6">
            <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-750 pb-3 mb-6 select-none">
                <KeyRound className="w-5 h-5 text-blue-500" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Update Security PIN</h3>
              </div>

              <div className="flex flex-col items-center gap-5">
                <div className="text-center max-w-sm select-none">
                  {step === 1 && (
                    <>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">Enter Current PIN</p>
                      <p className="text-xs text-slate-400 mt-1">Please enter your current 6-digit PIN to authenticate this change.</p>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">Create New PIN</p>
                      <p className="text-xs text-slate-400 mt-1">Choose a new, secure 6-digit numeric PIN sequence.</p>
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">Confirm New PIN</p>
                      <p className="text-xs text-slate-400 mt-1">Re-enter the new 6-digit PIN to verify spelling matches.</p>
                    </>
                  )}
                </div>

                {/* Step 1 input */}
                {step === 1 && (
                  <PinPad
                    pin={currentPin}
                    onChange={setCurrentPin}
                    error={currentPinError}
                    disabled={loading}
                    onConfirm={handleVerifyCurrentPin}
                  />
                )}

                {/* Step 2 input */}
                {step === 2 && (
                  <PinPad
                    pin={newPin}
                    onChange={setNewPin}
                    disabled={loading}
                    onConfirm={() => setStep(3)}
                  />
                )}

                {/* Step 3 input */}
                {step === 3 && (
                  <PinPad
                    pin={confirmPin}
                    onChange={setConfirmPin}
                    error={newPinError}
                    disabled={loading}
                    onConfirm={handleConfirmNewPin}
                  />
                )}

                {/* Navigation Buttons for change steps */}
                <div className="flex items-center gap-4 w-full max-w-[280px]">
                  {step > 1 && (
                    <button
                      onClick={() => {
                        if (step === 2) {
                          setCurrentPin('');
                          setStep(1);
                        } else if (step === 3) {
                          setNewPin('');
                          setConfirmPin('');
                          setStep(2);
                        }
                      }}
                      className="flex-1 py-2 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                    >
                      Back
                    </button>
                  )}
                  {step === 1 && currentPin.length === 6 && (
                    <button
                      onClick={() => handleVerifyCurrentPin(currentPin)}
                      disabled={loading}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
                    >
                      Verify PIN
                    </button>
                  )}
                  {step === 2 && newPin.length === 6 && (
                    <button
                      onClick={() => setStep(3)}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
                    >
                      Confirm PIN
                    </button>
                  )}
                  {step === 3 && confirmPin.length === 6 && (
                    <button
                      onClick={() => handleConfirmNewPin(confirmPin)}
                      disabled={loading}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
                    >
                      Update PIN
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
