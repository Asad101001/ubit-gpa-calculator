-- ============================================================
-- UBIT GPA Calculator — Admin Observability Migration
-- Run ONCE in Supabase SQL Editor
--
-- Adds:
-- 1. profiles.updated_at column (backfilled from created_at)
-- 2. BEFORE UPDATE trigger to auto-stamp profiles.updated_at = NOW()
-- 3. Ensures mark_audit_log is strictly readable only by admins
-- ============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Backfill existing profiles where updated_at is null
UPDATE public.profiles
SET updated_at = COALESCE(updated_at, created_at, NOW())
WHERE updated_at IS NULL;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Ensure mark_audit_log remains strictly admin-only
ALTER TABLE public.mark_audit_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read mark_audit_log" ON public.mark_audit_log;
CREATE POLICY "Admins can read mark_audit_log" ON public.mark_audit_log
  FOR SELECT TO authenticated
  USING (public.is_admin());
