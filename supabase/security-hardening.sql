-- ============================================================
-- UBIT GPA Calculator — Security Hardening Migration
-- Run this ONCE in Supabase SQL Editor (Dashboard -> SQL Editor)
--
-- Fixes:
-- 1. Prevents privilege escalation (self-setting is_admin / is_verified / overwriting seat_no).
-- 2. Locks down profiles table so emails & names are NOT world-readable.
-- 3. Replaces public profiles policy with a minimal 2-column view (public_profile_visibility).
-- 4. Removes anonymous read access to student_results (server /api/results masks hidden marks).
-- 5. Locks down leaderboard so anonymous users cannot spoof/overwrite entries.
-- 6. Adds mark_audit_log table to record mark edits.
-- ============================================================

-- ── 1. Helper function to check admin status (bypasses RLS safely) ──────────
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true
  );
END;
$$;

-- ── 2. Guard trigger on profiles (blocks self-promotion & seat hijacking) ────
CREATE OR REPLACE FUNCTION public.guard_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow service_role (SQL Editor / backend Edge functions) and admins
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_admin := false;
    NEW.is_verified := false;
  ELSE
    NEW.is_admin := OLD.is_admin;
    NEW.is_verified := OLD.is_verified;
    -- Once a seat_no is set, non-admins cannot swap it to claim someone else's seat
    NEW.seat_no := COALESCE(OLD.seat_no, NEW.seat_no);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profile ON public.profiles;
CREATE TRIGGER guard_profile
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile();

-- ── 3. Lock down profiles RLS (no more USING (true) world-readable policies) ─
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visibility settings" ON public.profiles;
DROP POLICY IF EXISTS "Public can read own visibility" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin can update all profiles" ON public.profiles;

CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admin can read all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admin can update all profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Expose ONLY non-sensitive visibility fields via view (no emails, names, admin flags)
CREATE OR REPLACE VIEW public.public_profile_visibility AS
  SELECT seat_no, show_results_publicly
  FROM public.profiles
  WHERE seat_no IS NOT NULL;

REVOKE ALL ON public.public_profile_visibility FROM PUBLIC;
GRANT SELECT ON public.public_profile_visibility TO anon, authenticated;

-- ── 4. Lock down student_results RLS (prevent bypassing /api/results masking) ─
ALTER TABLE public.student_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anon can read student_results" ON public.student_results;
DROP POLICY IF EXISTS "Auth can read student_results" ON public.student_results;
DROP POLICY IF EXISTS "Auth can update own results" ON public.student_results;
DROP POLICY IF EXISTS "Users can read own student_results" ON public.student_results;
DROP POLICY IF EXISTS "Admins can read all student_results" ON public.student_results;

-- Authenticated users can read ONLY their own row; admins can read all rows.
-- Public/class views go through /api/results which strips hidden marks server-side.
CREATE POLICY "Users can read own student_results" ON public.student_results
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND upper(trim(p.seat_no)) = upper(trim(student_results.seat_no))
    )
  );

CREATE POLICY "Admins can read all student_results" ON public.student_results
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- Only verified owners or admins may update student_results directly
CREATE POLICY "Auth can update own results" ON public.student_results
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (
          p.is_admin = true
          OR (p.is_verified = true AND upper(trim(p.seat_no)) = upper(trim(student_results.seat_no)))
        )
    )
  );

-- ── 5. Lock down leaderboard RLS (no anonymous inserts, no IP exposure) ──────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'leaderboard') THEN
    EXECUTE 'ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY';

    -- Ensure seat_no column and unique constraint exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'leaderboard' AND column_name = 'seat_no'
    ) THEN
      EXECUTE 'ALTER TABLE public.leaderboard ADD COLUMN seat_no TEXT';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_seat_no_key'
    ) THEN
      EXECUTE 'ALTER TABLE public.leaderboard ADD CONSTRAINT leaderboard_seat_no_key UNIQUE (seat_no)';
    END IF;

    -- Drop overly permissive write policies if present
    EXECUTE 'DROP POLICY IF EXISTS "Public can insert leaderboard" ON public.leaderboard';
    EXECUTE 'DROP POLICY IF EXISTS "Anon can insert leaderboard" ON public.leaderboard';
    EXECUTE 'DROP POLICY IF EXISTS "Anyone can submit" ON public.leaderboard';
    EXECUTE 'DROP POLICY IF EXISTS "Auth can upsert own leaderboard entry" ON public.leaderboard';
    EXECUTE 'DROP POLICY IF EXISTS "Public can read leaderboard" ON public.leaderboard';

    -- Restrict public reads via /api/leaderboard (which omits ip_address)
    -- and allow authenticated users to insert/update only their own seat_no via service role / policy
    EXECUTE '
      CREATE POLICY "Auth can upsert own leaderboard entry" ON public.leaderboard
        FOR INSERT TO authenticated
        WITH CHECK (
          seat_no IS NOT NULL
          AND seat_no = (SELECT seat_no FROM public.profiles WHERE id = auth.uid() LIMIT 1)
        )
    ';
  END IF;
END $$;

-- ── 6. Audit log table for mark edits ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mark_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  is_admin_action BOOLEAN DEFAULT FALSE,
  target_seat_no TEXT NOT NULL,
  changes JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.mark_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read mark_audit_log" ON public.mark_audit_log;
CREATE POLICY "Admins can read mark_audit_log" ON public.mark_audit_log
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- ── 7. Verification query (run after migration to check admins!) ─────────────
-- SELECT id, email, full_name, seat_no, is_admin, is_verified FROM public.profiles WHERE is_admin = true;
