'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { db } from './supabase';
import { hashPin } from './utils';
import { MOTIVATIONAL_QUOTES, DepartmentId } from './constants';

interface User {
  id: string;
  username: string;
  pin: string;
  full_name: string;
  role: 'employee' | 'hr';
  department: DepartmentId;
  created_at: string;
}

interface AttendanceSession {
  id: string;
  user_id: string;
  clock_in_time: string;
  clock_out_time: string | null;
  date: string;
}

interface BreakLog {
  id: string;
  user_id: string;
  break_type: 'lunch' | 'tea_coffee' | 'smoke' | 'washroom';
  start_time: string;
  end_time: string | null;
  duration_seconds: number | null;
  exceeded_limit: boolean;
  date: string;
}

interface AuthContextType {
  user: User | null;
  attendanceSession: AttendanceSession | null;
  activeBreak: BreakLog | null;
  motivationalQuote: string;
  loading: boolean;
  login: (username: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  register: (fullName: string, username: string, department: DepartmentId, pin: string) => Promise<{ success: boolean; error?: string }>;
  clockOut: (pin: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  startBreakSession: (breakType: 'lunch' | 'tea_coffee' | 'smoke' | 'washroom', pin: string) => Promise<{ success: boolean; error?: string }>;
  endBreakSession: (pin: string) => Promise<{ success: boolean; error?: string; durationText?: string; exceeded?: boolean; exceededMinutes?: number }>;
  refreshQuote: () => void;
  checkActiveSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);
  const [activeBreak, setActiveBreak] = useState<BreakLog | null>(null);
  const [motivationalQuote, setMotivationalQuote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const router = useRouter();
  const pathname = usePathname();

  // Helper to select a random quote
  const selectRandomQuote = (dept: DepartmentId) => {
    const quotes = MOTIVATIONAL_QUOTES[dept] || MOTIVATIONAL_QUOTES.other;
    const randomIndex = Math.floor(Math.random() * quotes.length);
    return quotes[randomIndex];
  };

  // Sync state on load
  const checkActiveSession = async () => {
    setLoading(true);
    try {
      const storedUser = localStorage.getItem('hair_rap_session_user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser) as User;
        
        // Fetch fresh details from DB to make sure they exist
        const freshUser = await db.users.selectById(parsedUser.id);
        if (freshUser) {
          setUser(freshUser);
          
          // Load quote
          const cachedQuote = sessionStorage.getItem('hair_rap_session_quote');
          if (cachedQuote) {
            setMotivationalQuote(cachedQuote);
          } else {
            const newQuote = selectRandomQuote(freshUser.department);
            setMotivationalQuote(newQuote);
            sessionStorage.setItem('hair_rap_session_quote', newQuote);
          }

          // Fetch active attendance
          const activeAttendance = await db.attendance.getActiveSession(freshUser.id);
          setAttendanceSession(activeAttendance);

          // Fetch active break
          const activeBrk = await db.breakLogs.getActiveBreak(freshUser.id);
          setActiveBreak(activeBrk);
        } else {
          // Clear invalid session
          logout();
        }
      }
    } catch (e) {
      console.error("Failed to restore session", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkActiveSession();
  }, []);

  // Route protection rules
  useEffect(() => {
    if (loading) return;

    const isAuthRoute = pathname === '/login';
    const isDashboardRoute = pathname.startsWith('/dashboard');
    const isHrRoute = pathname.startsWith('/hr');
    const isSettingsRoute = pathname.startsWith('/settings');

    if (!user) {
      // User is not logged in
      if (isDashboardRoute || isHrRoute || isSettingsRoute || pathname === '/') {
        router.replace('/login');
      }
    } else {
      // User is logged in
      if (isAuthRoute || pathname === '/') {
        if (user.role === 'hr') {
          router.replace('/hr');
        } else {
          router.replace('/dashboard');
        }
      } else if (isHrRoute && user.role !== 'hr') {
        // Employee attempting to access HR dashboard
        router.replace('/dashboard');
      }
    }
  }, [user, pathname, loading]);

  const login = async (username: string, pin: string) => {
    try {
      const fetchedUser = await db.users.selectByUsername(username);
      if (!fetchedUser) {
        return { success: false, error: 'Invalid username or PIN.' };
      }

      // Hash PIN and compare
      const hashed = await hashPin(pin);
      if (fetchedUser.pin !== hashed) {
        return { success: false, error: 'Invalid username or PIN.' };
      }

      // Log in and Clock in
      const att = await db.attendance.clockIn(fetchedUser.id);
      
      // Select motivational quote
      const quote = selectRandomQuote(fetchedUser.department);
      sessionStorage.setItem('hair_rap_session_quote', quote);
      setMotivationalQuote(quote);

      // Save user session in localStorage
      localStorage.setItem('hair_rap_session_user', JSON.stringify(fetchedUser));
      setUser(fetchedUser);
      setAttendanceSession(att);

      // Check active breaks
      const activeBrk = await db.breakLogs.getActiveBreak(fetchedUser.id);
      setActiveBreak(activeBrk);

      // Redirect
      if (fetchedUser.role === 'hr') {
        router.replace('/hr');
      } else {
        router.replace('/dashboard');
      }

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Login failed.' };
    }
  };

  const register = async (fullName: string, username: string, department: DepartmentId, pin: string) => {
    try {
      const hashed = await hashPin(pin);
      await db.users.insert({
        username: username.toLowerCase().trim(),
        pin: hashed,
        full_name: fullName,
        role: 'employee', // Register default role is employee
        department
      });
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Registration failed.' };
    }
  };

  const clockOut = async (pin: string) => {
    if (!user) return { success: false, error: 'No active session.' };
    try {
      // Validate PIN
      const hashed = await hashPin(pin);
      if (user.pin !== hashed) {
        return { success: false, error: 'Invalid PIN.' };
      }

      // End active break if any
      if (activeBreak) {
        await db.breakLogs.endBreak(user.id, false);
        setActiveBreak(null);
      }

      // Clock out
      await db.attendance.clockOut(user.id);
      
      // Clear sessions
      logout();

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Clock out failed.' };
    }
  };

  const logout = () => {
    localStorage.removeItem('hair_rap_session_user');
    sessionStorage.removeItem('hair_rap_session_quote');
    setUser(null);
    setAttendanceSession(null);
    setActiveBreak(null);
    setMotivationalQuote('');
    router.replace('/login');
  };

  const startBreakSession = async (breakType: 'lunch' | 'tea_coffee' | 'smoke' | 'washroom', pin: string) => {
    if (!user) return { success: false, error: 'No active session.' };
    try {
      // Validate PIN
      const hashed = await hashPin(pin);
      if (user.pin !== hashed) {
        return { success: false, error: 'Invalid PIN.' };
      }

      // Double check active breaks
      const activeCheck = await db.breakLogs.getActiveBreak(user.id);
      if (activeCheck) {
        return { success: false, error: `Unclosed Break Detected: You have an active ${activeCheck.break_type} break.` };
      }

      // Insert start break log
      const log = await db.breakLogs.startBreak(user.id, breakType);
      setActiveBreak(log);

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Failed to start break.' };
    }
  };

  const endBreakSession = async (pin: string) => {
    if (!user || !activeBreak) return { success: false, error: 'No active break.' };
    try {
      // Validate PIN
      const hashed = await hashPin(pin);
      if (user.pin !== hashed) {
        return { success: false, error: 'Invalid PIN.' };
      }

      // Calculate if exceeded limit
      // Get settings for durations
      let maxMinutes = null;
      if (activeBreak.break_type === 'lunch') {
        const val = await db.settings.getSettingByKey('lunch_max_minutes');
        maxMinutes = parseInt(val || '30');
      } else if (activeBreak.break_type === 'tea_coffee') {
        const val = await db.settings.getSettingByKey('tea_coffee_max_minutes');
        maxMinutes = parseInt(val || '15');
      } else if (activeBreak.break_type === 'smoke') {
        const val = await db.settings.getSettingByKey('smoke_max_minutes');
        maxMinutes = parseInt(val || '10');
      }

      const startTime = new Date(activeBreak.start_time).getTime();
      const endTime = Date.now();
      const actualSeconds = Math.max(0, Math.floor((endTime - startTime) / 1000));
      const actualMinutes = actualSeconds / 60;
      
      const exceeded = maxMinutes !== null && actualMinutes > maxMinutes;
      const exceededMinutes = exceeded && maxMinutes !== null ? Math.max(0, Math.ceil(actualMinutes - maxMinutes)) : 0;

      // End break
      const updatedLog = await db.breakLogs.endBreak(user.id, exceeded);
      setActiveBreak(null);

      // Duration formatting
      const minText = Math.floor(actualSeconds / 60);
      const secText = actualSeconds % 60;
      const durationText = `${minText} minute${minText !== 1 ? 's' : ''} ${secText} second${secText !== 1 ? 's' : ''}`;

      return { 
        success: true, 
        durationText,
        exceeded,
        exceededMinutes
      };
    } catch (e: any) {
      return { success: false, error: e.message || 'Failed to end break.' };
    }
  };

  const refreshQuote = () => {
    if (!user) return;
    const newQuote = selectRandomQuote(user.department);
    sessionStorage.setItem('hair_rap_session_quote', newQuote);
    setMotivationalQuote(newQuote);
  };

  return (
    <AuthContext.Provider value={{
      user,
      attendanceSession,
      activeBreak,
      motivationalQuote,
      loading,
      login,
      register,
      clockOut,
      logout,
      startBreakSession,
      endBreakSession,
      refreshQuote,
      checkActiveSession
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
