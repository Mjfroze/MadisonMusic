-- ---------------------------------------------------------------------------
-- Lets an account remove a band / venue from its own profile (the "Remove" button in the
-- Edit Profile popup). It deletes only that account's own row in `owners`: the band / venue
-- itself, its shows and its requests are untouched. To run it again later, they'd send a new
-- request for the team to verify.
--
-- Run once in the Supabase SQL Editor, after user_accounts.sql. Safe to run again.
-- To undo: drop policy "Owners can remove themselves" on public.owners;
-- (undo_user_accounts.sql also removes it, since it drops the whole owners table.)
-- ---------------------------------------------------------------------------

drop policy if exists "Owners can remove themselves" on public.owners;
create policy "Owners can remove themselves" on public.owners
  for delete to authenticated
  using (user_id = (select auth.uid()));
