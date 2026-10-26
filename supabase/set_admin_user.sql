-- ============================================================================
-- Helper Script: set_admin_user.sql
-- Run this in your Supabase Dashboard SQL Editor AFTER signing up / creating your user.
-- ============================================================================

-- Step 1: Find your user UUID in Supabase Dashboard > Authentication > Users,
-- or run: SELECT id, email FROM auth.users WHERE email = 'your-email@example.com';

-- Step 2: Replace 'REPLACE_WITH_YOUR_AUTH_USER_UUID' and 'your.email@example.com' below:
INSERT INTO public.admin_users (user_id, email)
VALUES (
  'REPLACE_WITH_YOUR_AUTH_USER_UUID'::uuid,
  'your.email@example.com'
)
ON CONFLICT (user_id) DO UPDATE
SET email = EXCLUDED.email;

-- Verify admin status:
SELECT a.user_id, a.email, a.created_at, u.last_sign_in_at
FROM public.admin_users a
JOIN auth.users u ON u.id = a.user_id;
