// Supabase Client with robust LocalStorage Mock DB Fallback for Hair Rap by Yoyo
import { createClient } from '@supabase/supabase-js';

// Retrieve environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Determine if we have valid Supabase config
export const isSupabaseConfigured = 
  supabaseUrl && 
  supabaseUrl !== 'YOUR_SUPABASE_URL' && 
  supabaseAnonKey && 
  supabaseAnonKey !== 'YOUR_SUPABASE_ANON_KEY';

// Initialize real Supabase client (only if credentials are correct)
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

// ==========================================
// LOCAL STORAGE DATABASE SIMULATOR (FALLBACK)
// ==========================================

// Initial settings seed
const DEFAULT_SETTINGS = [
  { key: 'lunch_max_minutes', value: '30' },
  { key: 'tea_coffee_max_minutes', value: '15' },
  { key: 'smoke_max_minutes', value: '10' },
  { key: 'hydration_nudge_interval_minutes', value: '30' }
];

// Pre-seeded users (PINs are pre-hashed versions of '111111', '222222', '333333')
// Hashed values are generated using the utility hashing function in lib/utils:
// SHA-256 of PIN + salt "hair-rap-salt-yoyo-2026"
// 111111 + salt -> "d4d29f8f307cb812fa4817a0b36cc543abf16b2cf7b05537cf463cfbfdcf4e22"
// 222222 + salt -> "d376ca320ef45b736b0ca8c38cae105e4663efdcf26fb3d44dbd9d6e872d8ebf"
// 333333 + salt -> "dfeb5d97f2597405206c9a6fe42cd02941cb914948c26be6df39e31d4ccebf3c"
const DEFAULT_USERS = [
  {
    id: 'hr-uuid-1111',
    username: 'hr',
    pin: 'd4d29f8f307cb812fa4817a0b36cc543abf16b2cf7b05537cf463cfbfdcf4e22', // hashed PIN "111111"
    full_name: 'Jane Doe (HR Director)',
    role: 'hr',
    department: 'hr',
    created_at: new Date('2026-01-01T08:00:00Z').toISOString()
  },
  {
    id: 'employee-uuid-2222',
    username: 'designer',
    pin: 'd376ca320ef45b736b0ca8c38cae105e4663efdcf26fb3d44dbd9d6e872d8ebf', // hashed PIN "222222"
    full_name: 'John Stitch (Fashion Designer)',
    role: 'employee',
    department: 'fashion_design',
    created_at: new Date('2026-01-02T09:00:00Z').toISOString()
  },
  {
    id: 'employee-uuid-3333',
    username: 'coder',
    pin: 'dfeb5d97f2597405206c9a6fe42cd02941cb914948c26be6df39e31d4ccebf3c', // hashed PIN "333333"
    full_name: 'Yoyo Code (IT Head)',
    role: 'employee',
    department: 'it',
    created_at: new Date('2026-01-03T10:00:00Z').toISOString()
  },
  {
    id: 'employee-uuid-4444',
    username: 'marketer',
    pin: 'dfeb5d97f2597405206c9a6fe42cd02941cb914948c26be6df39e31d4ccebf3c', // hashed PIN "333333"
    full_name: 'Jane Social (Marketing Specialist)',
    role: 'employee',
    department: 'marketing',
    created_at: new Date('2026-01-04T11:00:00Z').toISOString()
  }
];

// Helper to get and set local lists with dynamic seeding for today's date
const getLocalData = (key: string): any[] => {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(`hair_rap_${key}`);
  if (!raw) {
    const todayStr = new Date().toISOString().split('T')[0];

    if (key === 'users') {
      localStorage.setItem(`hair_rap_users`, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    if (key === 'settings') {
      localStorage.setItem(`hair_rap_settings`, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    if (key === 'attendance') {
      // Seed clock-ins for today
      const attendanceSeed = [
        {
          id: 'att-seed-1',
          user_id: 'employee-uuid-2222', // designer
          clock_in_time: new Date(new Date().setHours(9, 0, 0, 0)).toISOString(),
          clock_out_time: null,
          date: todayStr
        },
        {
          id: 'att-seed-2',
          user_id: 'employee-uuid-3333', // coder
          clock_in_time: new Date(new Date().setHours(10, 0, 0, 0)).toISOString(),
          clock_out_time: null,
          date: todayStr
        },
        {
          id: 'att-seed-3',
          user_id: 'employee-uuid-4444', // marketer
          clock_in_time: new Date(new Date().setHours(8, 30, 0, 0)).toISOString(),
          clock_out_time: new Date(new Date().setHours(17, 0, 0, 0)).toISOString(),
          date: todayStr
        }
      ];
      localStorage.setItem(`hair_rap_attendance`, JSON.stringify(attendanceSeed));
      return attendanceSeed;
    }
    if (key === 'break_logs') {
      // Seed completed and active breaks for today
      const breakLogsSeed = [
        {
          id: 'break-seed-1',
          user_id: 'employee-uuid-2222', // designer
          break_type: 'lunch',
          start_time: new Date(new Date().setHours(12, 30, 0, 0)).toISOString(),
          end_time: new Date(new Date().setHours(12, 55, 0, 0)).toISOString(),
          duration_seconds: 25 * 60, // 25 minutes (normal)
          exceeded_limit: false,
          date: todayStr
        },
        {
          id: 'break-seed-2',
          user_id: 'employee-uuid-2222', // designer
          break_type: 'washroom',
          start_time: new Date(new Date().setHours(15, 0, 0, 0)).toISOString(),
          end_time: new Date(new Date().setHours(15, 5, 0, 0)).toISOString(),
          duration_seconds: 5 * 60, // 5 minutes
          exceeded_limit: false,
          date: todayStr
        },
        {
          id: 'break-seed-3',
          user_id: 'employee-uuid-3333', // coder
          break_type: 'tea_coffee',
          start_time: new Date(new Date().setHours(11, 0, 0, 0)).toISOString(),
          end_time: new Date(new Date().setHours(11, 12, 0, 0)).toISOString(),
          duration_seconds: 12 * 60, // 12 minutes (normal)
          exceeded_limit: false,
          date: todayStr
        },
        {
          id: 'break-seed-4',
          user_id: 'employee-uuid-3333', // coder
          break_type: 'smoke',
          // Started 15 minutes ago, still active (limit is 10 mins, so currently exceeded!)
          start_time: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          end_time: null,
          duration_seconds: null,
          exceeded_limit: false,
          date: todayStr
        },
        {
          id: 'break-seed-5',
          user_id: 'employee-uuid-4444', // marketer
          break_type: 'lunch',
          start_time: new Date(new Date().setHours(13, 0, 0, 0)).toISOString(),
          end_time: new Date(new Date().setHours(13, 38, 0, 0)).toISOString(),
          duration_seconds: 38 * 60, // 38 minutes (exceeded 30 mins limit!)
          exceeded_limit: true,
          date: todayStr
        }
      ];
      localStorage.setItem(`hair_rap_break_logs`, JSON.stringify(breakLogsSeed));
      return breakLogsSeed;
    }
    if (key === 'feedback') {
      // Seed anonymous feedback
      const feedbackSeed = [
        {
          id: 'fb-seed-1',
          category: 'complaint',
          message: 'The water dispenser in the Fashion Design room is making a loud buzzing noise.',
          created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hrs ago
          is_read: false,
          hr_response: null,
          responded_at: null
        },
        {
          id: 'fb-seed-2',
          category: 'suggestion',
          message: 'Can we install a bike rack outside the office? Many designers cycle to work.',
          created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Yesterday
          is_read: true,
          hr_response: 'Logged request with facilities. Will follow up in next budget meeting.',
          responded_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'fb-seed-3',
          category: 'query',
          message: 'What is the policy for working from home during severe weather conditions?',
          created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
          is_read: false,
          hr_response: null,
          responded_at: null
        }
      ];
      localStorage.setItem(`hair_rap_feedback`, JSON.stringify(feedbackSeed));
      return feedbackSeed;
    }
    return [];
  }
  return JSON.parse(raw);
};

const setLocalData = (key: string, data: any[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`hair_rap_${key}`, JSON.stringify(data));
};

// Unified DB API client for both modes
export const db = {
  // --- USERS ---
  users: {
    async selectAll() {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('users').select('*');
        if (error) throw error;
        return data;
      }
      return getLocalData('users');
    },

    async selectByUsername(username: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('users').select('*').eq('username', username).maybeSingle();
        if (error) throw error;
        return data;
      }
      const users = getLocalData('users');
      return users.find(u => u.username.toLowerCase() === username.toLowerCase()) || null;
    },

    async selectById(id: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('users').select('*').eq('id', id).maybeSingle();
        if (error) throw error;
        return data;
      }
      const users = getLocalData('users');
      return users.find(u => u.id === id) || null;
    },

    async insert(user: { username: string; pin: string; full_name: string; role: string; department: string }) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('users').insert([user]).select().single();
        if (error) throw error;
        return data;
      }
      const users = getLocalData('users');
      // Check uniqueness
      if (users.some(u => u.username.toLowerCase() === user.username.toLowerCase())) {
        throw new Error('Username already exists');
      }
      const newUser = {
        ...user,
        id: `user-uuid-${Math.random().toString(36).substr(2, 9)}`,
        created_at: new Date().toISOString()
      };
      users.push(newUser);
      setLocalData('users', users);
      return newUser;
    },

    async updatePin(userId: string, hashedPin: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('users').update({ pin: hashedPin }).eq('id', userId).select().single();
        if (error) throw error;
        return data;
      }
      const users = getLocalData('users');
      const idx = users.findIndex(u => u.id === userId);
      if (idx === -1) throw new Error('User not found');
      users[idx].pin = hashedPin;
      setLocalData('users', users);
      return users[idx];
    },

    async updateDetails(userId: string, updates: { full_name: string; department: string; role: string }) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('users').update(updates).eq('id', userId).select().single();
        if (error) throw error;
        return data;
      }
      const users = getLocalData('users');
      const idx = users.findIndex(u => u.id === userId);
      if (idx === -1) throw new Error('User not found');
      users[idx] = { ...users[idx], ...updates };
      setLocalData('users', users);
      return users[idx];
    }
  },

  // --- ATTENDANCE ---
  attendance: {
    async getActiveSession(userId: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('daily_attendance')
          .select('*')
          .eq('user_id', userId)
          .is('clock_out_time', null)
          .maybeSingle();
        if (error) throw error;
        return data;
      }
      const attendance = getLocalData('attendance');
      return attendance.find(a => a.user_id === userId && !a.clock_out_time) || null;
    },

    async getSessionsForToday() {
      if (isSupabaseConfigured && supabase) {
        const todayStr = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from('daily_attendance')
          .select('*, users!inner(*)')
          .eq('date', todayStr);
        if (error) throw error;
        return data;
      }
      const attendance = getLocalData('attendance');
      const users = getLocalData('users');
      const todayStr = new Date().toISOString().split('T')[0];
      return attendance
        .filter(a => a.date === todayStr)
        .map(a => ({
          ...a,
          users: users.find(u => u.id === a.user_id) || null
        }));
    },

    async clockIn(userId: string) {
      const todayStr = new Date().toISOString().split('T')[0];
      const nowStr = new Date().toISOString();
      
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('daily_attendance')
          .insert([{ user_id: userId, clock_in_time: nowStr, date: todayStr }])
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      
      const attendance = getLocalData('attendance');
      // Double check active session
      if (attendance.some(a => a.user_id === userId && a.date === todayStr && !a.clock_out_time)) {
        return attendance.find(a => a.user_id === userId && a.date === todayStr && !a.clock_out_time);
      }
      
      const newSession = {
        id: `att-uuid-${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        clock_in_time: nowStr,
        clock_out_time: null,
        date: todayStr
      };
      attendance.push(newSession);
      setLocalData('attendance', attendance);
      return newSession;
    },

    async clockOut(userId: string) {
      const nowStr = new Date().toISOString();
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('daily_attendance')
          .update({ clock_out_time: nowStr })
          .eq('user_id', userId)
          .is('clock_out_time', null)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const attendance = getLocalData('attendance');
      const activeIdx = attendance.findIndex(a => a.user_id === userId && !a.clock_out_time);
      if (activeIdx === -1) throw new Error('No active clock-in session found');
      attendance[activeIdx].clock_out_time = nowStr;
      setLocalData('attendance', attendance);
      return attendance[activeIdx];
    }
  },

  // --- BREAK LOGS ---
  breakLogs: {
    async getActiveBreak(userId: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('break_logs')
          .select('*')
          .eq('user_id', userId)
          .is('end_time', null)
          .maybeSingle();
        if (error) throw error;
        return data;
      }
      const logs = getLocalData('break_logs');
      return logs.find(l => l.user_id === userId && !l.end_time) || null;
    },

    async getLogsForToday() {
      if (isSupabaseConfigured && supabase) {
        const todayStr = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from('break_logs')
          .select('*, users!inner(*)')
          .eq('date', todayStr);
        if (error) throw error;
        return data;
      }
      const logs = getLocalData('break_logs');
      const users = getLocalData('users');
      const todayStr = new Date().toISOString().split('T')[0];
      return logs
        .filter(l => l.date === todayStr)
        .map(l => ({
          ...l,
          users: users.find(u => u.id === l.user_id) || null
        }));
    },

    async getLogsAll() {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('break_logs')
          .select('*, users!inner(*)');
        if (error) throw error;
        return data;
      }
      const logs = getLocalData('break_logs');
      const users = getLocalData('users');
      return logs.map(l => ({
        ...l,
        users: users.find(u => u.id === l.user_id) || null
      })).sort((a,b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
    },

    async startBreak(userId: string, breakType: string) {
      const todayStr = new Date().toISOString().split('T')[0];
      const nowStr = new Date().toISOString();
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('break_logs')
          .insert([{ user_id: userId, break_type: breakType, start_time: nowStr, date: todayStr }])
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const logs = getLocalData('break_logs');
      // Block if active break exists
      if (logs.some(l => l.user_id === userId && !l.end_time)) {
        throw new Error('An active break is already running.');
      }
      const newLog = {
        id: `break-uuid-${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        break_type: breakType,
        start_time: nowStr,
        end_time: null,
        duration_seconds: null,
        exceeded_limit: false,
        date: todayStr
      };
      logs.push(newLog);
      setLocalData('break_logs', logs);
      return newLog;
    },

    async endBreak(userId: string, exceeded: boolean) {
      const now = new Date();
      const nowStr = now.toISOString();
      
      // We need to retrieve start_time to compute duration
      let activeLog: any = null;
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('break_logs')
          .select('*')
          .eq('user_id', userId)
          .is('end_time', null)
          .maybeSingle();
        if (error) throw error;
        activeLog = data;
      } else {
        const logs = getLocalData('break_logs');
        activeLog = logs.find(l => l.user_id === userId && !l.end_time);
      }

      if (!activeLog) throw new Error('No active break found to end.');

      const durationSeconds = Math.max(0, Math.floor((now.getTime() - new Date(activeLog.start_time).getTime()) / 1000));

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('break_logs')
          .update({
            end_time: nowStr,
            duration_seconds: durationSeconds,
            exceeded_limit: exceeded
          })
          .eq('id', activeLog.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }

      const logs = getLocalData('break_logs');
      const idx = logs.findIndex(l => l.id === activeLog.id);
      logs[idx].end_time = nowStr;
      logs[idx].duration_seconds = durationSeconds;
      logs[idx].exceeded_limit = exceeded;
      setLocalData('break_logs', logs);
      return logs[idx];
    }
  },

  // --- ANONYMOUS FEEDBACK ---
  feedback: {
    async getFeedbackAll() {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('feedback')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      }
      const feedback = getLocalData('feedback');
      return feedback.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },

    async insert(category: string, message: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('feedback')
          .insert([{ category, message }])
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const feedback = getLocalData('feedback');
      const newItem = {
        id: `fb-uuid-${Math.random().toString(36).substr(2, 9)}`,
        category,
        message,
        created_at: new Date().toISOString(),
        is_read: false,
        hr_response: null,
        responded_at: null
      };
      feedback.push(newItem);
      setLocalData('feedback', feedback);
      return newItem;
    },

    async markAsRead(id: string, isRead: boolean) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('feedback')
          .update({ is_read: isRead })
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const feedback = getLocalData('feedback');
      const idx = feedback.findIndex(f => f.id === id);
      if (idx === -1) throw new Error('Feedback item not found');
      feedback[idx].is_read = isRead;
      setLocalData('feedback', feedback);
      return feedback[idx];
    },

    async respond(id: string, response: string) {
      const nowStr = new Date().toISOString();
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('feedback')
          .update({ hr_response: response, responded_at: nowStr })
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const feedback = getLocalData('feedback');
      const idx = feedback.findIndex(f => f.id === id);
      if (idx === -1) throw new Error('Feedback item not found');
      feedback[idx].hr_response = response;
      feedback[idx].responded_at = nowStr;
      setLocalData('feedback', feedback);
      return feedback[idx];
    },

    async delete(id: string) {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('feedback')
          .delete()
          .eq('id', id);
        if (error) throw error;
        return true;
      }
      const feedback = getLocalData('feedback');
      const filtered = feedback.filter(f => f.id !== id);
      setLocalData('feedback', filtered);
      return true;
    }
  },

  // --- SETTINGS ---
  settings: {
    async getSettings() {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('settings').select('*');
        if (error) throw error;
        return data;
      }
      return getLocalData('settings');
    },

    async getSettingByKey(key: string): Promise<string | null> {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.from('settings').select('value').eq('key', key).maybeSingle();
        if (error) throw error;
        return data ? data.value : null;
      }
      const settings = getLocalData('settings');
      const item = settings.find(s => s.key === key);
      return item ? item.value : null;
    },

    async updateSetting(key: string, value: string) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('settings')
          .upsert({ key, value })
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const settings = getLocalData('settings');
      const idx = settings.findIndex(s => s.key === key);
      if (idx !== -1) {
        settings[idx].value = value;
      } else {
        settings.push({ key, value });
      }
      setLocalData('settings', settings);
      return { key, value };
    }
  }
};
