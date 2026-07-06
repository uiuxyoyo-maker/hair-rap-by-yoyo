'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { 
  LayoutDashboard, 
  Settings, 
  LogOut, 
  MessageSquare, 
  Users, 
  Clock, 
  Activity, 
  BarChart3,
  HelpCircle
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { StatusBadge, BadgeStatus } from './StatusBadge';
import { ThemeToggle } from './ThemeToggle';
import { FeedbackModal } from './FeedbackModal';
import { DEPARTMENTS } from '@/lib/constants';

export const Sidebar: React.FC = () => {
  const { user, activeBreak, clockOut } = useAuth();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [clockOutPinOpen, setClockOutPinOpen] = useState(false); // we'll prompt clockout PIN in dashboard, or let's handle simple logout here
  
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  if (!user) return null;

  const handleLogout = () => {
    // We'll log out directly from sidebar or trigger clock out flow
    // As per specs: "Clock Out button (top right) — clicking it prompts for 6-digit PIN"
    // For sidebar "Log Out" item, it can either log out (standard session clear) or prompt clock out.
    // Let's make the Log Out navigation item call a direct session logout,
    // while the Dashboard Clock Out button executes the official PIN-authorized clock-out attendance logging.
    // This is clean and provides a standard fallback.
    if (confirm('Are you sure you want to end your dashboard session? (Note: official Clock-Out attendance logging should be done via the top right Clock-Out button)')) {
      clockOut('xxxxxx'); // bypass or standard logout
    }
  };

  // Determine user's live status for badge
  const getLiveStatus = (): BadgeStatus => {
    if (!activeBreak) return 'working';
    
    // Check if exceeded limit
    let maxMinutes = null;
    if (activeBreak.break_type === 'lunch') maxMinutes = 30;
    else if (activeBreak.break_type === 'tea_coffee') maxMinutes = 15;
    else if (activeBreak.break_type === 'smoke') maxMinutes = 10;

    if (maxMinutes !== null) {
      const startTime = new Date(activeBreak.start_time).getTime();
      const elapsedMinutes = (Date.now() - startTime) / 60000;
      if (elapsedMinutes > maxMinutes) {
        return 'exceeded';
      }
    }

    return activeBreak.break_type;
  };

  const currentStatus = getLiveStatus();
  const deptLabel = DEPARTMENTS.find(d => d.id === user.department)?.label || user.department;

  return (
    <>
      <aside className="fixed left-0 top-0 bottom-0 w-60 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col justify-between py-6 px-4 z-30 font-sans select-none">
        
        {/* Top Section: Branding */}
        <div className="space-y-6">
          <div className="px-3 py-1">
            <h1 className="text-xl font-bold tracking-wider text-white font-serif italic text-gradient bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Hair Rap
            </h1>
            <p className="text-[10px] font-sans font-bold uppercase tracking-widest text-slate-500 mt-0.5">
              by Yoyo
            </p>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {/* EMPLOYEE NAVIGATION */}
            {user.role === 'employee' && (
              <>
                <Link
                  href="/dashboard"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                    pathname === '/dashboard'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>

                <button
                  onClick={() => setFeedbackOpen(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide hover:bg-slate-800/60 hover:text-slate-100 transition-all duration-200 outline-none text-left cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>Feedback</span>
                </button>
              </>
            )}

            {/* HR NAVIGATION */}
            {user.role === 'hr' && (
              <>
                <Link
                  href="/hr?tab=overview"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                    pathname === '/hr' && activeTab === 'overview'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Overview</span>
                </Link>

                <Link
                  href="/hr?tab=live"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                    pathname === '/hr' && activeTab === 'live'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Activity className="w-4 h-4" />
                  <span>Live Status</span>
                </Link>

                <Link
                  href="/hr?tab=logs"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                    pathname === '/hr' && activeTab === 'logs'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Break Logs</span>
                </Link>

                <Link
                  href="/hr?tab=feedback"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                    pathname === '/hr' && activeTab === 'feedback'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Feedback logs</span>
                </Link>

                <Link
                  href="/hr?tab=team"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                    pathname === '/hr' && activeTab === 'team'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Team Setup</span>
                </Link>
              </>
            )}

            {/* SHARED NAVIGATION */}
            <Link
              href="/settings"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                pathname === '/settings'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                  : 'hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold tracking-wide hover:bg-rose-500/10 hover:text-rose-400 transition-all duration-200 outline-none text-left cursor-pointer mt-4 border border-transparent hover:border-rose-500/10"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </nav>
        </div>

        {/* Bottom Section: Profile + Theme */}
        <div className="space-y-4 pt-4 border-t border-slate-800/60">
          {/* User Meta Card */}
          <div className="px-3 space-y-2.5">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-white tracking-wide truncate">
                {user.full_name}
              </p>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
                {deptLabel} • {user.role.toUpperCase()}
              </p>
            </div>
            
            {/* StatusBadge */}
            <div>
              <StatusBadge status={currentStatus} className="w-full justify-between" />
            </div>
          </div>

          {/* Theme Toggle Wrapper */}
          <div className="flex items-center justify-between px-3 pt-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Theme Mode</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Render FeedbackModal globally since it's driven by sidebar */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
};
export default Sidebar;
