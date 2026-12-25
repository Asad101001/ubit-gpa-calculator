-- =========================================================================
-- UBIT GPA Calculator — Security Hardening v2 (Idempotent)
-- Run in Supabase SQL Editor
--
-- Fixes:
-- 1. Ensures leaderboard.gpa4 exists.
-- 2. Requires p.is_verified = true for "Users can read own student_results".
-- 3. Drops direct client UPDATE policy on student_results (all edits go via /api/update-marks).
-- 4. Drops direct client INSERT/UPDATE policies on leaderboard (all writes go via /api/submit).
-- 5. Ensures public SELECT policy exists on leaderboard (non-PII columns only).
-- =========================================================================

-- 1. Ensure gpa3 and gpa4 columns exist on leaderboard
ALTER TABLE public.leaderboard ADD COLUMN IF NOT EXISTS gpa3 numeric;
ALTER TABLE public.leaderboard ADD COLUMN IF NOT EXISTS gpa4 numeric;

-- 2. Lock down student_results reads: owner MUST be verified (admins always allowed)
DROP POLICY IF EXISTS "Users can read own student_results" ON public.student_results;
CREATE POLICY "Users can read own student_results"
ON public.student_results
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_verified = true
      AND upper(trim(p.seat_no)) = upper(trim(student_results.seat_no))
  )
);

-- 3. Remove direct client UPDATE policy on student_results (force /api/update-marks + audit log)
DROP POLICY IF EXISTS "Users can update own student_results" ON public.student_results;
DROP POLICY IF EXISTS "Verified users can update own student_results" ON public.student_results;
DROP POLICY IF EXISTS "Admins can update student_results" ON public.student_results;
DROP POLICY IF EXISTS "Enable update for all users" ON public.student_results;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.student_results;

-- 4. Lock down leaderboard writes (force /api/submit with JWT + is_verified + server CGPA)
DROP POLICY IF EXISTS "Authenticated users can insert leaderboard" ON public.leaderboard;
DROP POLICY IF EXISTS "Users can insert own leaderboard" ON public.leaderboard;
DROP POLICY IF EXISTS "Users can update own leaderboard" ON public.leaderboard;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.leaderboard;
DROP POLICY IF EXISTS "Enable update for all users" ON public.leaderboard;

-- 5. Ensure public read on leaderboard
DROP POLICY IF EXISTS "Public can read leaderboard" ON public.leaderboard;
CREATE POLICY "Public can read leaderboard"
ON public.leaderboard
FOR SELECT TO anon, authenticated
USING (true);
