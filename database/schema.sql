-- ============================================================================
-- TimeThief Database Schema for Supabase PostgreSQL
-- Run this script in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- Enable UUID generation extension (enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. APPLICATION USERS
-- Password hashes are managed by the backend, never exposed to the client.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. PROFILES TABLE
-- Stores user preferences and metadata linked 1:1 with application users.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  daily_target_hours NUMERIC(4, 2) NOT NULL DEFAULT 8.00 CHECK (daily_target_hours > 0 AND daily_target_hours <= 24),
  theme_preference TEXT NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('dark', 'midnight', 'violet')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. ACTIVITIES TABLE
-- Core time tracking records for each user
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  category TEXT NOT NULL CHECK (
    category IN (
      'Studying',
      'Work',
      'Exercise',
      'Sleep',
      'Social Media',
      'Entertainment',
      'Travel',
      'Eating',
      'Personal',
      'Other'
    )
  ),
  activity_type TEXT NOT NULL DEFAULT 'personal' CHECK (
    activity_type IN ('productive', 'personal', 'leisure')
  ),
  description TEXT DEFAULT '',
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0 AND duration_seconds <= 86400),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT activities_valid_time_range CHECK (end_time > start_time)
);

-- Indexes for fast user-scoped chronological and category queries
CREATE INDEX IF NOT EXISTS idx_activities_user_start
  ON public.activities (user_id, start_time DESC);

CREATE INDEX IF NOT EXISTS idx_activities_user_end
  ON public.activities (user_id, end_time DESC);

CREATE INDEX IF NOT EXISTS idx_activities_user_category
  ON public.activities (user_id, category);

-- ============================================================================
-- 4. GOALS TABLE
-- Daily and weekly targets or limits per category
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  category TEXT NOT NULL CHECK (
    category IN (
      'Studying',
      'Work',
      'Exercise',
      'Sleep',
      'Social Media',
      'Entertainment',
      'Travel',
      'Eating',
      'Personal',
      'Other'
    )
  ),
  goal_type TEXT NOT NULL DEFAULT 'target' CHECK (goal_type IN ('target', 'limit')),
  target_duration_seconds INTEGER NOT NULL CHECK (target_duration_seconds > 0 AND target_duration_seconds <= 604800),
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_user_created
  ON public.goals (user_id, created_at DESC);

-- ============================================================================
-- 5. TIMER_SESSIONS TABLE
-- Persisted live stopwatch sessions across page reloads
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.timer_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  activity_title TEXT NOT NULL CHECK (char_length(trim(activity_title)) BETWEEN 1 AND 120),
  category TEXT NOT NULL CHECK (
    category IN (
      'Studying',
      'Work',
      'Exercise',
      'Sleep',
      'Social Media',
      'Entertainment',
      'Travel',
      'Eating',
      'Personal',
      'Other'
    )
  ),
  activity_type TEXT NOT NULL DEFAULT 'productive' CHECK (
    activity_type IN ('productive', 'personal', 'leisure')
  ),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_resumed_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  accumulated_seconds INTEGER NOT NULL DEFAULT 0 CHECK (accumulated_seconds >= 0),
  status TEXT NOT NULL DEFAULT 'running' CHECK (
    status IN ('running', 'paused', 'completed', 'cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_timer_sessions_user_status
  ON public.timer_sessions (user_id, status);

-- Enforce at most ONE active ('running' or 'paused') timer per user at the database level
CREATE UNIQUE INDEX IF NOT EXISTS idx_timer_one_active_per_user
  ON public.timer_sessions (user_id)
  WHERE status IN ('running', 'paused');

-- ============================================================================
-- 6. TRIGGERS FOR PROFILE CREATION & UPDATED_AT
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_app_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP TRIGGER IF EXISTS on_app_user_created ON public.app_users;
CREATE TRIGGER on_app_user_created
  AFTER INSERT ON public.app_users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_app_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- API access uses the backend-only secret key and enforces user_id scoping.
-- No client-facing policies are created for these custom-authenticated tables.
-- ============================================================================
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timer_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own activities" ON public.activities;
DROP POLICY IF EXISTS "Users can insert own activities" ON public.activities;
DROP POLICY IF EXISTS "Users can update own activities" ON public.activities;
DROP POLICY IF EXISTS "Users can delete own activities" ON public.activities;
DROP POLICY IF EXISTS "Users can view own goals" ON public.goals;
DROP POLICY IF EXISTS "Users can insert own goals" ON public.goals;
DROP POLICY IF EXISTS "Users can update own goals" ON public.goals;
DROP POLICY IF EXISTS "Users can delete own goals" ON public.goals;
DROP POLICY IF EXISTS "Users can view own timer sessions" ON public.timer_sessions;
DROP POLICY IF EXISTS "Users can insert own timer sessions" ON public.timer_sessions;
DROP POLICY IF EXISTS "Users can update own timer sessions" ON public.timer_sessions;
DROP POLICY IF EXISTS "Users can delete own timer sessions" ON public.timer_sessions;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.app_users, public.profiles, public.activities, public.goals, public.timer_sessions
  TO service_role;
