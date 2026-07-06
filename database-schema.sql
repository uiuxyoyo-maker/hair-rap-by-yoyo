-- Supabase Database Schema for Hair Rap by Yoyo Break Management System

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  pin TEXT NOT NULL, -- Stored as a hashed representation of the 6-digit string
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employee', 'hr')),
  department TEXT NOT NULL CHECK (department IN ('fashion_design', 'marketing', 'it', 'hr', 'other')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Table: daily_attendance
CREATE TABLE IF NOT EXISTS daily_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  clock_in_time TIMESTAMP WITH TIME ZONE NOT NULL,
  clock_out_time TIMESTAMP WITH TIME ZONE,
  date DATE NOT NULL,
  CONSTRAINT daily_attendance_user_date_unique UNIQUE (user_id, date)
);

-- Table: break_logs
CREATE TABLE IF NOT EXISTS break_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  break_type TEXT NOT NULL CHECK (break_type IN ('lunch', 'tea_coffee', 'smoke', 'washroom')),
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER, -- Calculated when break ends
  exceeded_limit BOOLEAN DEFAULT FALSE NOT NULL, -- Flagged if break exceeds limits
  date DATE NOT NULL
);

-- Table: feedback (Anonymous feedback system)
-- Note: Completely anonymous, DO NOT store user_id
CREATE TABLE IF NOT EXISTS feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('query', 'complaint', 'suggestion')),
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  is_read BOOLEAN DEFAULT FALSE NOT NULL,
  hr_response TEXT,
  responded_at TIMESTAMP WITH TIME ZONE
);

-- Table: settings
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Pre-populate configurations into settings
INSERT INTO settings (key, value) VALUES
  ('lunch_max_minutes', '30'),
  ('tea_coffee_max_minutes', '15'),
  ('smoke_max_minutes', '10'),
  ('hydration_nudge_interval_minutes', '30')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE break_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Enable read/write for all users" ON users;
DROP POLICY IF EXISTS "Enable read/write for all attendance" ON daily_attendance;
DROP POLICY IF EXISTS "Enable read/write for all break logs" ON break_logs;
DROP POLICY IF EXISTS "Enable read/write for all feedback" ON feedback;
DROP POLICY IF EXISTS "Enable read/write for all settings" ON settings;

-- Create basic unrestricted policies for simplicity
CREATE POLICY "Enable read/write for all users" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write for all attendance" ON daily_attendance FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write for all break logs" ON break_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write for all feedback" ON feedback FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable read/write for all settings" ON settings FOR ALL USING (true) WITH CHECK (true);

-- Create performance indexes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON daily_attendance(user_id, date);
CREATE INDEX IF NOT EXISTS idx_break_logs_user_date ON break_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_break_logs_active ON break_logs(user_id) WHERE end_time IS NULL;
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at DESC);
