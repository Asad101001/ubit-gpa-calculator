ALTER TABLE student_results
  ADD COLUMN IF NOT EXISTS cs452 TEXT DEFAULT 'Results Unannounced',
  ADD COLUMN IF NOT EXISTS cs454 TEXT DEFAULT 'Results Unannounced',
  ADD COLUMN IF NOT EXISTS cs456 TEXT DEFAULT 'Results Unannounced',
  ADD COLUMN IF NOT EXISTS cs458 TEXT DEFAULT 'Results Unannounced',
  ADD COLUMN IF NOT EXISTS cs460 TEXT DEFAULT 'Results Unannounced',
  ADD COLUMN IF NOT EXISTS cs462 TEXT DEFAULT 'Results Unannounced';

UPDATE student_results
SET
  cs452 = COALESCE(cs452, 'Results Unannounced'),
  cs454 = COALESCE(cs454, 'Results Unannounced'),
  cs456 = COALESCE(cs456, 'Results Unannounced'),
  cs458 = COALESCE(cs458, 'Results Unannounced'),
  cs460 = COALESCE(cs460, 'Results Unannounced'),
  cs462 = COALESCE(cs462, 'Results Unannounced');

NOTIFY pgrst, 'reload schema';
