-- Lets a show have more than one band.
-- Run this once in the Supabase SQL Editor.
--
-- band_id stays as it is (the headlining band). band_ids holds EVERY band on the show,
-- headliner first, e.g. ["b2", "b5"]. Only shows with several bands fill it in; the app
-- falls back to band_id when it is empty (see src/utils/shows.js).
alter table public.shows
  add column if not exists band_ids jsonb;

-- Tells Supabase's API about the change right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';
