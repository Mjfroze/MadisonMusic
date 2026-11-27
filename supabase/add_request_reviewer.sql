-- Records WHO approved or denied each request, and when, for the admin page's History tab.
-- Run this once in the Supabase SQL Editor.
--
-- reviewed_by holds the email of the admin who approved/denied it (the app shows the team
-- member's name for it, see src/utils/team.js). reviewed_at is when they did it.
-- Until this is run, the admin page still works; History just can't show who reviewed.
alter table public.requests
  add column if not exists reviewed_by text,
  add column if not exists reviewed_at timestamptz;

-- Tells Supabase's API about the change right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';
