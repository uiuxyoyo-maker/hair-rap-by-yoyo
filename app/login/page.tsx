'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, ShieldAlert, Sparkles, Building, Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ui/Toast';
import { PinPad } from '@/components/ui/PinPad';
import { DEPARTMENTS, DepartmentId } from '@/lib/constants';
import { db } from '@/lib/supabase';

type Tab = 'login' | 'register';

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState<Tab>('login');
  
  // Login State
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);

  // Registration State
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1); // 1: Details, 2: Create PIN, 3: Confirm PIN
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regDept, setRegDept] = useState<DepartmentId>('fashion_design');
  const [regPin, setRegPin] = useState('');
  const [regConfirmPin, setRegConfirmPin] = useState('');
  const [regPinError, setRegPinError] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  const { login, register } = useAuth();
  const { addToast } = useToast();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername || loginPin.length !== 6 || loginLoading) return;

    setLoginLoading(true);
    setLoginError(false);
    
    const result = await login(loginUsername.trim().toLowerCase(), loginPin);
    
    if (!result.success) {
      setLoginError(true);
      setLoginPin(''); // Clear PIN on error
      addToast(result.error || 'Invalid username or PIN.', 'error');
      // Reset error shake state after animation runs
      setTimeout(() => setLoginError(false), 600);
    }
    setLoginLoading(false);
  };

  const handleNextRegStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName || !regUsername) {
      addToast('Please fill in all details.', 'warning');
      return;
    }
    
    // Check if username unique
    try {
      const existing = await db.users.selectByUsername(regUsername.trim().toLowerCase());
      if (existing) {
        addToast('Username already taken. Please choose another.', 'warning');
        return;
      }
      setRegStep(2);
    } catch (err: any) {
      addToast('Error checking username availability.', 'error');
    }
  };

  const handleCreatePin = (pin: string) => {
    setRegPin(pin);
    if (pin.length === 6) {
      setTimeout(() => setRegStep(3), 300);
    }
  };

  const handleConfirmPin = async (confirmPin: string) => {
    setRegConfirmPin(confirmPin);
    if (confirmPin.length !== 6) return;

    if (regPin !== confirmPin) {
      setRegPinError(true);
      setRegConfirmPin('');
      addToast('PINs do not match. Try again.', 'error');
      setTimeout(() => setRegPinError(false), 600);
      return;
    }

    // Submit Registration
    setRegLoading(true);
    const result = await register(regFullName, regUsername.trim().toLowerCase(), regDept, confirmPin);
    setRegLoading(false);

    if (result.success) {
      addToast('Account created successfully! Please log in.', 'success');
      // Reset fields
      setRegFullName('');
      setRegUsername('');
      setRegDept('fashion_design');
      setRegPin('');
      setRegConfirmPin('');
      setRegStep(1);
      setActiveTab('login');
    } else {
      addToast(result.error || 'Registration failed.', 'error');
      // Go back to PIN setup
      setRegPin('');
      setRegConfirmPin('');
      setRegStep(2);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gradient-to-br from-slate-50 via-slate-100 to-indigo-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors duration-500">
      
      {/* Centered Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 180 }}
        className="w-full max-w-[460px] bg-white/75 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800/60 backdrop-blur-xl shadow-2xl rounded-3xl overflow-hidden flex flex-col p-8 md:p-10"
      >
        {/* Branding header */}
        <div className="flex flex-col items-center mb-8 select-none">
          <div className="space-y-0.5 text-center">
            <h1 className="logo-font text-3xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-indigo-400 dark:to-purple-400 italic">
              Hair Rap
            </h1>
            <p className="text-[10px] font-sans font-bold uppercase tracking-widest text-slate-500">
              by Yoyo
            </p>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-medium tracking-wide mt-2 italic flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Where creativity meets excellence</span>
          </span>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 dark:bg-slate-850 p-1 rounded-xl mb-6 relative">
          <button
            onClick={() => setActiveTab('login')}
            className={`flex-1 py-2 text-sm font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer outline-none relative z-10 ${
              activeTab === 'login' ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setActiveTab('register')}
            className={`flex-1 py-2 text-sm font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer outline-none relative z-10 ${
              activeTab === 'register' ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500'
            }`}
          >
            Register
          </button>
          
          {/* Sliding backdrop */}
          <motion.div
            layout
            className="absolute top-1 bottom-1 bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200/10"
            style={{
              width: 'calc(50% - 4px)',
              left: activeTab === 'login' ? '4px' : 'calc(50%)'
            }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          />
        </div>

        {/* Dynamic Forms Render */}
        <div className="flex-grow flex flex-col justify-center min-h-[360px]">
          <AnimatePresence mode="wait">
            
            {/* LOGIN FORM */}
            {activeTab === 'login' && (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onSubmit={handleLoginSubmit}
                className="space-y-6 flex flex-col items-center"
              >
                {/* Username field */}
                <div className="w-full space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Username</span>
                  </label>
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Enter your username"
                    disabled={loginLoading}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm focus:border-blue-500 focus:outline-none transition-colors duration-200 font-sans font-medium"
                  />
                </div>

                {/* PIN pad */}
                <div className="w-full flex flex-col items-center space-y-2 mt-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 self-start flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Enter 6-Digit PIN</span>
                  </label>
                  <PinPad
                    pin={loginPin}
                    onChange={setLoginPin}
                    error={loginError}
                    disabled={loginLoading}
                    onConfirm={(pin) => {
                      // Trigger submit on ENTER or check confirmation
                    }}
                  />
                </div>

                {/* Submit button */}
                {loginUsername && loginPin.length === 6 && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-blue-500/10 transition-all duration-200 mt-2 cursor-pointer"
                  >
                    {loginLoading ? 'Clocking In...' : 'Clock In & Start Day'}
                  </motion.button>
                )}
              </motion.form>
            )}

            {/* REGISTRATION FORM */}
            {activeTab === 'register' && (
              <motion.div
                key="register-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-5"
              >
                <AnimatePresence mode="wait">
                  
                  {/* Step 1: Text Fields */}
                  {regStep === 1 && (
                    <motion.form
                      key="reg-step-1"
                      initial={{ opacity: 0, x: 5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -5 }}
                      onSubmit={handleNextRegStep}
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Full Name</label>
                        <input
                          type="text"
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          placeholder="e.g. John Stitch"
                          required
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm focus:border-blue-500 focus:outline-none transition-colors duration-200 font-sans font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Username</label>
                        <input
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="e.g. john_s"
                          required
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm focus:border-blue-500 focus:outline-none transition-colors duration-200 font-sans font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Building className="w-3.5 h-3.5" />
                          <span>Department</span>
                        </label>
                        <select
                          value={regDept}
                          onChange={(e) => setRegDept(e.target.value as DepartmentId)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm focus:border-blue-500 focus:outline-none transition-colors duration-200 font-sans font-medium"
                        >
                          {DEPARTMENTS.filter(d => d.id !== 'hr').map(d => (
                            <option key={d.id} value={d.id}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors shadow-md mt-6 cursor-pointer"
                      >
                        Next: Set PIN
                      </motion.button>
                    </motion.form>
                  )}

                  {/* Step 2: Create PIN */}
                  {regStep === 2 && (
                    <motion.div
                      key="reg-step-2"
                      initial={{ opacity: 0, x: 5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -5 }}
                      className="flex flex-col items-center space-y-4"
                    >
                      <div className="text-center">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Create your 6-digit PIN</h3>
                        <p className="text-xs text-slate-400 mt-1">This will be used to log in and authorize breaks.</p>
                      </div>
                      
                      <PinPad
                        pin={regPin}
                        onChange={handleCreatePin}
                        disabled={regLoading}
                      />

                      <button
                        onClick={() => setRegStep(1)}
                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline uppercase tracking-wider"
                      >
                        Go Back
                      </button>
                    </motion.div>
                  )}

                  {/* Step 3: Confirm PIN */}
                  {regStep === 3 && (
                    <motion.div
                      key="reg-step-3"
                      initial={{ opacity: 0, x: 5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -5 }}
                      className="flex flex-col items-center space-y-4"
                    >
                      <div className="text-center">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Confirm your 6-digit PIN</h3>
                        <p className="text-xs text-slate-400 mt-1">Enter your new PIN once more to verify accuracy.</p>
                      </div>
                      
                      <PinPad
                        pin={regConfirmPin}
                        onChange={handleConfirmPin}
                        error={regPinError}
                        disabled={regLoading}
                      />

                      <button
                        onClick={() => {
                          setRegConfirmPin('');
                          setRegStep(2);
                        }}
                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline uppercase tracking-wider"
                      >
                        Re-enter PIN
                      </button>
                    </motion.div>
                  )}

                </AnimatePresence>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </motion.div>
    </div>
  );
}
