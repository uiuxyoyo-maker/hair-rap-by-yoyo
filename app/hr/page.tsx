'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Coffee, 
  AlertTriangle, 
  Activity, 
  Calendar,
  Search,
  UserPlus,
  RefreshCw,
  Edit,
  ShieldCheck,
  Building
} from 'lucide-react';
import { Sidebar } from '@/components/ui/Sidebar';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ui/Toast';
import { db } from '@/lib/supabase';
import { DEPARTMENTS, DepartmentId, BREAK_CONFIGS, BreakTypeId } from '@/lib/constants';
import { formatLocalTimeOnly, formatLocalDateOnly, formatLocalDateTime, formatDuration, hashPin } from '@/lib/utils';
import { BreakChart } from '@/components/charts/BreakChart';
import { DepartmentChart } from '@/components/charts/DepartmentChart';
import { DataTable } from '@/components/ui/DataTable';
import { FeedbackList } from '@/components/ui/FeedbackList';
import { ExportButton } from '@/components/ui/ExportButton';
import { Modal } from '@/components/ui/Modal';
import { PinPad } from '@/components/ui/PinPad';

function HrDashboardContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  
  const { addToast } = useToast();

  // Clock
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  // Global Data States
  const [users, setUsers] = useState<any[]>([]);
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const [allLogs, setAllLogs] = useState<any[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Live timer states (re-trigger renders for active row times)
  const [liveTicks, setLiveTicks] = useState(0);

  // Filters for Break Logs Tab
  const [filterDept, setFilterDept] = useState<string>('all');
  const [filterBreakType, setFilterBreakType] = useState<string>('all');
  const [searchEmployee, setSearchEmployee] = useState<string>('');
  const [logStartDate, setLogStartDate] = useState<string>('');
  const [logEndDate, setLogEndDate] = useState<string>('');

  // Team Setup forms
  const [newHrFullName, setNewHrFullName] = useState('');
  const [newHrUsername, setNewHrUsername] = useState('');
  const [newHrPin, setNewHrPin] = useState('');
  const [newHrPinConfirm, setNewHrPinConfirm] = useState('');
  const [newHrStep, setNewHrStep] = useState<1 | 2>(1); // 1: Details, 2: PIN Setup
  const [hrCreating, setHrCreating] = useState(false);

  // PIN Reset forms
  const [resettingUser, setResettingUser] = useState<any | null>(null);
  const [resetPin, setResetPin] = useState('');
  const [resetPinConfirm, setResetPinConfirm] = useState('');
  const [resetPinStep, setResetPinStep] = useState<1 | 2>(1); // 1: Enter, 2: Confirm
  const [pinResetting, setPinResetting] = useState(false);

  // Edit employee Details modal
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editDept, setEditDept] = useState<DepartmentId>('fashion_design');
  const [editRole, setEditRole] = useState<'employee' | 'hr'>('employee');
  const [savingDetails, setSavingDetails] = useState(false);

  // Sync clock
  useEffect(() => {
    setCurrentTime(new Date());
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    
    // Live ticking interval for active break durations (every 10 seconds is fine, or 1 second)
    const liveTicksInterval = setInterval(() => {
      setLiveTicks(prev => prev + 1);
    }, 1000);

    return () => {
      clearInterval(clockInterval);
      clearInterval(liveTicksInterval);
    };
  }, []);

  // Fetch metrics & data
  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const allUsers = await db.users.selectAll();
      const tAttendance = await db.attendance.getSessionsForToday();
      const tLogs = await db.breakLogs.getLogsForToday();
      const aLogs = await db.breakLogs.getLogsAll();

      setUsers(allUsers);
      setTodayAttendance(tAttendance);
      setTodayLogs(tLogs);
      setAllLogs(aLogs);
    } catch (e: any) {
      addToast(e.message || 'Failed to retrieve HR logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'hr') return;
    loadDashboardData();
  }, [user, activeTab]);

  // Live Status tab: Auto-refresh data every 10 seconds
  useEffect(() => {
    if (activeTab !== 'live' || !user || user.role !== 'hr') return;
    
    const autoRefresh = setInterval(() => {
      loadDashboardData();
    }, 10000);

    return () => clearInterval(autoRefresh);
  }, [activeTab, user]);

  // Stats Card Aggregators
  const stats = React.useMemo(() => {
    const totalOnline = todayAttendance.filter(a => !a.clock_out_time).length;
    const currentOnBreak = todayLogs.filter(l => !l.end_time).length;
    const limitExceeded = todayLogs.filter(l => l.exceeded_limit).length;
    
    const completedBreaks = todayLogs.filter(l => l.end_time && l.duration_seconds);
    const avgSeconds = completedBreaks.length > 0
      ? completedBreaks.reduce((acc, l) => acc + (l.duration_seconds || 0), 0) / completedBreaks.length
      : 0;

    return {
      totalOnline,
      currentOnBreak,
      limitExceeded,
      avgBreakDuration: formatDuration(Math.round(avgSeconds))
    };
  }, [todayAttendance, todayLogs]);

  // Live status grid details builder
  const liveEmployeesList = React.useMemo(() => {
    return users.map(u => {
      // Find today's clock in
      const att = todayAttendance.find(a => a.user_id === u.id);
      const isClockedIn = att && !att.clock_out_time;
      const clockInTime = att ? att.clock_in_time : null;

      // Find active break
      const activeBrk = todayLogs.find(l => l.user_id === u.id && !l.end_time);

      let status: 'working' | 'lunch' | 'tea_coffee' | 'smoke' | 'washroom' | 'exceeded' | 'offline' = 'offline';
      let breakStartTime = null;
      let isExceeded = false;

      if (isClockedIn) {
        if (activeBrk) {
          status = activeBrk.break_type;
          breakStartTime = activeBrk.start_time;
          
          // Check limits
          let maxMinutes = null;
          if (activeBrk.break_type === 'lunch') maxMinutes = 30;
          else if (activeBrk.break_type === 'tea_coffee') maxMinutes = 15;
          else if (activeBrk.break_type === 'smoke') maxMinutes = 10;

          if (maxMinutes !== null) {
            const elapsedMin = (Date.now() - new Date(activeBrk.start_time).getTime()) / 60000;
            if (elapsedMin > maxMinutes) {
              status = 'exceeded';
              isExceeded = true;
            }
          }
        } else {
          status = 'working';
        }
      }

      return {
        id: u.id,
        fullName: u.full_name,
        username: u.username,
        department: u.department,
        role: u.role,
        status,
        clockInTime,
        breakStartTime,
        isExceeded
      };
    });
  }, [users, todayAttendance, todayLogs, liveTicks]);

  // Break Logs Filter Aggregator
  const filteredBreakLogs = React.useMemo(() => {
    return allLogs.filter(log => {
      const deptMatch = filterDept === 'all' || (log.users && log.users.department === filterDept);
      const typeMatch = filterBreakType === 'all' || log.break_type === filterBreakType;
      
      const employeeMatch = !searchEmployee || (
        log.users && (
          log.users.full_name.toLowerCase().includes(searchEmployee.toLowerCase()) ||
          log.users.username.toLowerCase().includes(searchEmployee.toLowerCase())
        )
      );

      let dateMatch = true;
      if (logStartDate) {
        const startMs = new Date(logStartDate + 'T00:00:00').getTime();
        const logMs = new Date(log.start_time).getTime();
        dateMatch = dateMatch && logMs >= startMs;
      }
      if (logEndDate) {
        const endMs = new Date(logEndDate + 'T23:59:59').getTime();
        const logMs = new Date(log.start_time).getTime();
        dateMatch = dateMatch && logMs <= endMs;
      }

      return deptMatch && typeMatch && employeeMatch && dateMatch;
    });
  }, [allLogs, filterDept, filterBreakType, searchEmployee, logStartDate, logEndDate]);

  // Form Handlers
  const handleCreateHrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHrFullName || !newHrUsername || newHrPin.length !== 6 || newHrPin !== newHrPinConfirm) {
      addToast('Please complete all form fields and verify matching PINs.', 'warning');
      return;
    }

    setHrCreating(true);
    try {
      const hashed = await hashPin(newHrPin);
      await db.users.insert({
        username: newHrUsername.toLowerCase().trim(),
        pin: hashed,
        full_name: newHrFullName,
        role: 'hr',
        department: 'hr'
      });
      addToast('HR Administrator account successfully created.', 'success');
      
      // Reset
      setNewHrFullName('');
      setNewHrUsername('');
      setNewHrPin('');
      setNewHrPinConfirm('');
      setNewHrStep(1);
      
      loadDashboardData();
    } catch (e: any) {
      addToast(e.message || 'Failed to create HR account.', 'error');
    } finally {
      setHrCreating(false);
    }
  };

  const handleResetPinSubmit = async () => {
    if (!resettingUser || resetPin.length !== 6 || resetPin !== resetPinConfirm) {
      addToast('Verify that the reset PIN matches.', 'warning');
      return;
    }

    setPinResetting(true);
    try {
      const hashed = await hashPin(resetPin);
      await db.users.updatePin(resettingUser.id, hashed);
      addToast(`PIN successfully reset for ${resettingUser.full_name}.`, 'success');
      
      setResettingUser(null);
      setResetPin('');
      setResetPinConfirm('');
      setResetPinStep(1);
    } catch (e: any) {
      addToast(e.message || 'PIN reset failed.', 'error');
    } finally {
      setPinResetting(false);
    }
  };

  const handleOpenEditDetails = (u: any) => {
    setEditingUser(u);
    setEditFullName(u.full_name);
    setEditDept(u.department);
    setEditRole(u.role);
  };

  const handleSaveDetails = async () => {
    if (!editingUser || !editFullName) return;
    setSavingDetails(true);
    try {
      await db.users.updateDetails(editingUser.id, {
        full_name: editFullName,
        department: editDept,
        role: editRole
      });
      addToast('Employee details updated.', 'success');
      setEditingUser(null);
      loadDashboardData();
    } catch (e: any) {
      addToast(e.message || 'Failed to save details.', 'error');
    } finally {
      setSavingDetails(false);
    }
  };

  // DataTable columns for Break Logs tab
  const logColumns = [
    { key: 'users.full_name', label: 'Employee Name', sortable: true },
    { 
      key: 'users.department', 
      label: 'Department', 
      sortable: true,
      render: (row: any) => {
        const id = row.users?.department;
        return DEPARTMENTS.find(d => d.id === id)?.label || id || '--';
      }
    },
    { 
      key: 'break_type', 
      label: 'Break Type', 
      sortable: true,
      render: (row: any) => {
        const config = BREAK_CONFIGS[row.break_type as BreakTypeId];
        return config ? config.label : row.break_type;
      }
    },
    { 
      key: 'start_time', 
      label: 'Start Time', 
      sortable: true,
      render: (row: any) => formatLocalDateTime(row.start_time)
    },
    { 
      key: 'end_time', 
      label: 'End Time', 
      sortable: true,
      render: (row: any) => row.end_time ? formatLocalDateTime(row.end_time) : 'Active Break'
    },
    { 
      key: 'duration_seconds', 
      label: 'Duration', 
      sortable: true,
      render: (row: any) => row.duration_seconds !== null ? formatDuration(row.duration_seconds) : '--'
    },
    { 
      key: 'exceeded_limit', 
      label: 'Status', 
      sortable: true,
      render: (row: any) => row.exceeded_limit ? (
        <span className="text-rose-500 font-bold bg-rose-500/10 px-2.5 py-0.5 rounded border border-rose-500/20 text-xs">Exceeded Limit</span>
      ) : row.end_time ? (
        <span className="text-emerald-500 font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20 text-xs">Normal</span>
      ) : (
        <span className="text-blue-500 font-bold bg-blue-500/10 px-2.5 py-0.5 rounded border border-blue-500/20 text-xs">In Progress</span>
      )
    }
  ];

  if (!user || user.role !== 'hr') return null;

  return (
    <div className="flex min-h-screen pl-60 bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">
      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main Panel Content */}
      <main className="flex-grow p-8 max-w-7xl mx-auto flex flex-col justify-start">
        
        {/* Top Header Card */}
        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/40 pb-6 mb-8 select-none">
          <div className="space-y-0.5">
            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Hair Rap Admin Portal
            </h2>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight capitalize">
                {activeTab === 'overview' && 'Dashboard Overview'}
                {activeTab === 'live' && 'Real-time Live Status'}
                {activeTab === 'logs' && 'Break Activity Logs'}
                {activeTab === 'feedback' && 'Anonymous Feedback'}
                {activeTab === 'team' && 'Team Administration'}
              </h1>
              {currentTime && (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200/30 dark:border-slate-800 px-3 py-1 rounded-xl shadow-sm">
                  {formatLocalTimeOnly(currentTime.toISOString())}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadDashboardData}
              className="p-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-800 dark:text-slate-300 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
              title="Refresh logs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            
            {/* Export data button */}
            <ExportButton />
          </div>
        </div>

        {/* Dashboard Tabs Rendering */}
        <div className="flex-grow">
          {loading && activeTab !== 'live' ? (
            <div className="flex flex-col items-center justify-center py-40 text-slate-500 dark:text-slate-400">
              <div className="w-8 h-8 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-blue-500 animate-spin mb-4" />
              <span className="text-sm font-semibold tracking-wide">Syncing data tables...</span>
            </div>
          ) : (
            <>
              {/* ==========================================
                  TAB 1: OVERVIEW
                  ========================================== */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  {/* Top Stats Cards Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Stat Card 1 */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <Users className="w-5 h-5 text-blue-500" />
                        <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400">ONLINE</span>
                      </div>
                      <p className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">{stats.totalOnline}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Employees active today</p>
                    </div>

                    {/* Stat Card 2 */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <Coffee className="w-5 h-5 text-teal-500" />
                        <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400">ON BREAK</span>
                      </div>
                      <p className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">{stats.currentOnBreak}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Currently away from desk</p>
                    </div>

                    {/* Stat Card 3 */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <AlertTriangle className="w-5 h-5 text-rose-500" />
                        <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400">EXCEEDED</span>
                      </div>
                      <p className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">{stats.limitExceeded}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Break limits exceeded today</p>
                    </div>

                    {/* Stat Card 4 */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <Activity className="w-5 h-5 text-amber-500" />
                        <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400 font-sans">AVERAGE</span>
                      </div>
                      <p className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">{stats.avgBreakDuration}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Mean duration per break</p>
                    </div>
                  </div>

                  {/* Analytics charts Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Break Distribution */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-4">
                      <div className="flex flex-col gap-0.5 border-b border-slate-100 dark:border-slate-750 pb-3 select-none">
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Break Type Distribution</h3>
                        <p className="text-xs text-slate-400 dark:text-slate-500">Summary of total minutes clocked by break type</p>
                      </div>
                      <BreakChart logs={todayLogs} />
                    </div>

                    {/* Department Distribution */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm space-y-4">
                      <div className="flex flex-col gap-0.5 border-b border-slate-100 dark:border-slate-750 pb-3 select-none">
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Break Usage by Department</h3>
                        <p className="text-xs text-slate-400 dark:text-slate-500">Total break minutes clocked per department</p>
                      </div>
                      <DepartmentChart logs={todayLogs} />
                    </div>
                  </div>
                </div>
              )}

              {/* ==========================================
                  TAB 2: LIVE STATUS
                  ========================================== */}
              {activeTab === 'live' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between select-none">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-sans font-medium">
                      Real-time grid showing all employee states. Exceeded limits will highlight rows in red with warning triggers. (Auto-refreshes every 10s).
                    </p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                      <span>Live Stream Active</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {/* Live status Table */}
                    <div className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl overflow-hidden shadow-sm">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/10">
                            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Employee Name</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Department</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Current Status</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Time Clocked</th>
                            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Clock-in Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {liveEmployeesList.map(emp => {
                            const deptLabel = DEPARTMENTS.find(d => d.id === emp.department)?.label || emp.department;
                            
                            // Render active timer
                            let breakElapsedText = '--';
                            if (emp.breakStartTime) {
                              const elapsedSeconds = Math.max(0, Math.floor((Date.now() - new Date(emp.breakStartTime).getTime()) / 1000));
                              const minutes = Math.floor(elapsedSeconds / 60);
                              const seconds = elapsedSeconds % 60;
                              breakElapsedText = `${minutes}m ${seconds}s`;
                            }

                            // Dynamic status badge mapping
                            const statusMapping = {
                              working: 'working' as const,
                              lunch: 'lunch' as const,
                              tea_coffee: 'tea_coffee' as const,
                              smoke: 'smoke' as const,
                              washroom: 'washroom' as const,
                              exceeded: 'exceeded' as const,
                              offline: 'offline' as const
                            };

                            const mappedStatus = statusMapping[emp.status] || statusMapping.offline;

                            return (
                              <tr 
                                key={emp.id} 
                                className={`border-b border-slate-100 last:border-0 dark:border-slate-700/30 transition-colors ${
                                  emp.status === 'exceeded' 
                                    ? 'bg-rose-500/[0.04] dark:bg-rose-950/20 hover:bg-rose-500/[0.08]' 
                                    : 'hover:bg-slate-50/40 dark:hover:bg-slate-900/10'
                                }`}
                              >
                                <td className="px-6 py-4 text-sm font-sans font-medium text-slate-800 dark:text-slate-200">
                                  <div className="flex items-center gap-2">
                                    {emp.status === 'exceeded' && (
                                      <span className="flex h-2.5 w-2.5 rounded-full bg-rose-500 ring-4 ring-rose-500/20 animate-pulse flex-shrink-0" />
                                    )}
                                    <span>{emp.fullName}</span>
                                    <span className="text-xs text-slate-400 font-normal">(@{emp.username})</span>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm font-sans font-medium text-slate-500 dark:text-slate-400">
                                  {deptLabel}
                                </td>
                                <td className="px-6 py-4 text-sm font-sans font-medium">
                                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border shadow-sm ${
                                    emp.status === 'working' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' :
                                    emp.status === 'exceeded' ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400 animate-pulse' :
                                    emp.status === 'offline' ? 'bg-slate-500/10 border-slate-500/20 text-slate-500 dark:text-slate-400' :
                                    'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                                  }`}>
                                    {emp.status === 'working' ? 'Working' :
                                     emp.status === 'exceeded' ? 'LIMIT EXCEEDED' :
                                     emp.status === 'offline' ? 'Offline' :
                                     `On ${BREAK_CONFIGS[emp.status as BreakTypeId]?.label || emp.status}`}
                                  </span>
                                </td>
                                <td className={`px-6 py-4 text-sm font-mono font-bold ${emp.status === 'exceeded' ? 'text-rose-500 animate-pulse' : 'text-slate-700 dark:text-slate-300'}`}>
                                  {breakElapsedText}
                                </td>
                                <td className="px-6 py-4 text-sm font-sans font-semibold text-slate-500 dark:text-slate-400">
                                  {emp.clockInTime ? formatLocalTimeOnly(emp.clockInTime) : '--'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ==========================================
                  TAB 3: BREAK LOGS
                  ========================================== */}
              {activeTab === 'logs' && (
                <div className="space-y-6">
                  {/* Filters Bar */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-sm">
                    {/* Employee Search */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Search className="w-3.5 h-3.5" />
                        <span>Search Employee</span>
                      </label>
                      <input
                        type="text"
                        value={searchEmployee}
                        onChange={(e) => setSearchEmployee(e.target.value)}
                        placeholder="Name or username..."
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-750 dark:text-slate-250 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>

                    {/* Department Selector */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Department</label>
                      <select
                        value={filterDept}
                        onChange={(e) => setFilterDept(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-250 focus:outline-none focus:border-blue-500 font-sans"
                      >
                        <option value="all">All Departments</option>
                        {DEPARTMENTS.map(d => (
                          <option key={d.id} value={d.id}>{d.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Break Type Selector */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Break Type</label>
                      <select
                        value={filterBreakType}
                        onChange={(e) => setFilterBreakType(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-250 focus:outline-none focus:border-blue-500 font-sans"
                      >
                        <option value="all">All Types</option>
                        <option value="lunch">Lunch Break</option>
                        <option value="tea_coffee">Tea / Coffee</option>
                        <option value="smoke">Smoke Break</option>
                        <option value="washroom">Washroom Break</option>
                      </select>
                    </div>

                    {/* Start Date */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>From Date</span>
                      </label>
                      <input
                        type="date"
                        value={logStartDate}
                        onChange={(e) => setLogStartDate(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>

                    {/* End Date */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>To Date</span>
                      </label>
                      <input
                        type="date"
                        value={logEndDate}
                        onChange={(e) => setLogEndDate(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>
                  </div>

                  {/* DataTable rendering */}
                  <DataTable
                    columns={logColumns}
                    data={filteredBreakLogs}
                    pageSize={25}
                    emptyMessage="No historical break logs found matching your filters."
                  />
                </div>
              )}

              {/* ==========================================
                  TAB 4: FEEDBACK LOGS
                  ========================================== */}
              {activeTab === 'feedback' && (
                <FeedbackList />
              )}

              {/* ==========================================
                  TAB 5: TEAM SETUP
                  ========================================== */}
              {activeTab === 'team' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: HR Account Creator Form & PIN Reset Trigger */}
                  <div className="lg:col-span-1 space-y-8">
                    
                    {/* HR Administrator Account Creator */}
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm">
                      <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-750 pb-3.5 mb-5 select-none">
                        <UserPlus className="w-5 h-5 text-blue-500" />
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Create HR Account</h3>
                      </div>

                      <form onSubmit={handleCreateHrSubmit} className="space-y-4">
                        <AnimatePresence mode="wait">
                          
                          {/* HR Creator Step 1 */}
                          {newHrStep === 1 && (
                            <motion.div
                              key="hr-step-1"
                              initial={{ opacity: 0, x: -5 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 5 }}
                              className="space-y-4"
                            >
                              <div className="space-y-1">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Full Name</label>
                                <input
                                  type="text"
                                  value={newHrFullName}
                                  onChange={(e) => setNewHrFullName(e.target.value)}
                                  placeholder="Jane Admin"
                                  required
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Username</label>
                                <input
                                  type="text"
                                  value={newHrUsername}
                                  onChange={(e) => setNewHrUsername(e.target.value)}
                                  placeholder="jane_hr"
                                  required
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  if (newHrFullName && newHrUsername) setNewHrStep(2);
                                  else addToast('Please fill out Name and Username first.', 'warning');
                                }}
                                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-md mt-6 cursor-pointer"
                              >
                                Next: Set HR PIN
                              </button>
                            </motion.div>
                          )}

                          {/* HR Creator Step 2 */}
                          {newHrStep === 2 && (
                            <motion.div
                              key="hr-step-2"
                              initial={{ opacity: 0, x: 5 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -5 }}
                              className="flex flex-col items-center space-y-4"
                            >
                              <div className="text-center">
                                <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Setup 6-digit HR PIN</p>
                              </div>
                              <input
                                type="password"
                                maxLength={6}
                                value={newHrPin}
                                onChange={(e) => setNewHrPin(e.target.value.replace(/\D/g, ''))}
                                placeholder="Enter 6-digit PIN"
                                className="w-full px-4 py-2.5 text-center text-lg font-bold border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-900 rounded-xl focus:outline-none focus:border-blue-500 font-mono tracking-widest"
                              />
                              <input
                                type="password"
                                maxLength={6}
                                value={newHrPinConfirm}
                                onChange={(e) => setNewHrPinConfirm(e.target.value.replace(/\D/g, ''))}
                                placeholder="Confirm 6-digit PIN"
                                className="w-full px-4 py-2.5 text-center text-lg font-bold border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-900 rounded-xl focus:outline-none focus:border-blue-500 font-mono tracking-widest"
                              />

                              <div className="flex gap-2 w-full pt-2">
                                <button
                                  type="button"
                                  onClick={() => setNewHrStep(1)}
                                  className="flex-1 py-2 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                                >
                                  Back
                                </button>
                                <button
                                  type="submit"
                                  disabled={newHrPin.length !== 6 || newHrPin !== newHrPinConfirm || hrCreating}
                                  className="flex-grow py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                                >
                                  {hrCreating ? 'Creating...' : 'Create Admin'}
                                </button>
                              </div>
                            </motion.div>
                          )}

                        </AnimatePresence>
                      </form>
                    </div>

                  </div>

                  {/* Right Column: Registered Employees Directory */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="p-6 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-750 pb-3.5 mb-5 select-none">
                        <div className="flex items-center gap-2">
                          <Users className="w-5 h-5 text-blue-500" />
                          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Employees Directory</h3>
                        </div>
                        <span className="text-xs font-bold text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-900 border border-slate-200/20 px-2.5 py-0.5 rounded-lg">
                          {users.length} Registered Accounts
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-700/40 text-xs font-bold uppercase tracking-wider text-slate-400">
                              <th className="py-3 px-3">Name</th>
                              <th className="py-3 px-3">Department</th>
                              <th className="py-3 px-3">Role</th>
                              <th className="py-3 px-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {users.map(u => {
                              const deptLabel = DEPARTMENTS.find(d => d.id === u.department)?.label || u.department;
                              return (
                                <tr key={u.id} className="border-b border-slate-50 last:border-0 dark:border-slate-700/20 text-sm font-sans font-medium hover:bg-slate-50/40 dark:hover:bg-slate-900/10 transition-colors">
                                  <td className="py-3 px-3 text-slate-800 dark:text-slate-200">
                                    <div className="flex flex-col">
                                      <span>{u.full_name}</span>
                                      <span className="text-xs text-slate-400 font-normal">@{u.username}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{deptLabel}</td>
                                  <td className="py-3 px-3">
                                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${
                                      u.role === 'hr' 
                                        ? 'bg-purple-100 border-purple-200 text-purple-800 dark:bg-purple-900/30 dark:border-purple-800/40 dark:text-purple-400'
                                        : 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-900/50 dark:border-slate-800 dark:text-slate-400'
                                    }`}>
                                      {u.role === 'hr' ? (
                                        <>
                                          <ShieldCheck className="w-3 h-3 text-purple-500" />
                                          <span>HR Admin</span>
                                        </>
                                      ) : (
                                        <span>Employee</span>
                                      )}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      {/* Edit Details */}
                                      <button
                                        onClick={() => handleOpenEditDetails(u)}
                                        className="p-1 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer"
                                        title="Edit profile details"
                                      >
                                        <Edit className="w-4 h-4" />
                                      </button>
                                      {/* Reset PIN */}
                                      <button
                                        onClick={() => {
                                          setResettingUser(u);
                                          setResetPin('');
                                          setResetPinConfirm('');
                                          setResetPinStep(1);
                                        }}
                                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                                        title="Reset PIN"
                                      >
                                        Reset PIN
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                </div>
              )}
            </>
          )}
        </div>

      </main>

      {/* EDIT USER DETAILS MODAL */}
      <Modal
        isOpen={editingUser !== null}
        onClose={() => setEditingUser(null)}
        title="Edit Employee Details"
        size="md"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Full Name</label>
            <input
              type="text"
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Building className="w-3.5 h-3.5" />
              <span>Department</span>
            </label>
            <select
              value={editDept}
              onChange={(e) => setEditDept(e.target.value as DepartmentId)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
            >
              {DEPARTMENTS.map(d => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>System Role</span>
            </label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as 'employee' | 'hr')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
            >
              <option value="employee">Employee (Break Cards)</option>
              <option value="hr">HR Administrator</option>
            </select>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              onClick={() => setEditingUser(null)}
              className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-750 dark:hover:text-slate-350 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveDetails}
              disabled={savingDetails || !editFullName}
              className="flex-grow py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
            >
              {savingDetails ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>

      {/* RESET USER PIN MODAL */}
      <Modal
        isOpen={resettingUser !== null}
        onClose={() => setResettingUser(null)}
        title={`Reset PIN for ${resettingUser ? resettingUser.full_name : ''}`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
            Specify a new 6-digit verification PIN for this employee.
          </p>

          <AnimatePresence mode="wait">
            
            {/* PIN Reset step 1 */}
            {resetPinStep === 1 && (
              <motion.div
                key="reset-step-1"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 5 }}
                className="space-y-4 flex flex-col items-center"
              >
                <PinPad
                  pin={resetPin}
                  onChange={setResetPin}
                  disabled={pinResetting}
                />
                
                {resetPin.length === 6 && (
                  <button
                    onClick={() => setResetPinStep(2)}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-md"
                  >
                    Confirm: Confirm PIN
                  </button>
                )}
              </motion.div>
            )}

            {/* PIN Reset step 2 */}
            {resetPinStep === 2 && (
              <motion.div
                key="reset-step-2"
                initial={{ opacity: 0, x: 5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -5 }}
                className="space-y-4 flex flex-col items-center"
              >
                <div className="text-center text-xs font-bold text-slate-700 dark:text-slate-350">Confirm Reset PIN</div>
                
                <PinPad
                  pin={resetPinConfirm}
                  onChange={setResetPinConfirm}
                  disabled={pinResetting}
                />

                <div className="flex gap-2 w-full pt-2">
                  <button
                    onClick={() => {
                      setResetPinConfirm('');
                      setResetPinStep(1);
                    }}
                    className="flex-1 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleResetPinSubmit}
                    disabled={resetPinConfirm.length !== 6 || resetPin !== resetPinConfirm || pinResetting}
                    className="flex-grow py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {pinResetting ? 'Saving...' : 'Reset PIN Now'}
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </Modal>
    </div>
  );
}

export default function HrDashboard() {
  return (
    <React.Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white select-none">
        <div className="w-8 h-8 rounded-full border-2 border-slate-800 border-t-blue-500 animate-spin mb-4" />
        <span className="text-sm font-semibold tracking-wide">Syncing Admin Dashboard...</span>
      </div>
    }>
      <HrDashboardContent />
    </React.Suspense>
  );
}
