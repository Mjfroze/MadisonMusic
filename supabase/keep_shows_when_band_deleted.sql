-- Lets a show stay on the site after its band is deleted.
-- Run this once in the Supabase SQL Editor.
--
-- When an admin deletes a band, the app takes the band off its shows first (src/lib/admin.js).
-- If the deleted band was the headliner, the next band on the show takes over band_id; a show
-- with no other band is left with an empty band_id and shows "Band unavailable".
-- This allows that empty value. (It does nothing if band_id already allows it.)
alter table public.shows
  alter column band_id drop not null;

-- Tells Supabase's API about the change right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';
