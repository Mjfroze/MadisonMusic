-- =====================================================================================
-- UNDO for user_accounts.sql: puts the database back the way it was before that file ran.
-- Run it in the Supabase SQL Editor (the whole file at once). Safe to run more than once.
--
-- WHAT IS LOST: everything that only exists because of user_accounts.sql:
--   - every account's profile, favorites, band/venue ownership, and follows
--     (the accounts themselves stay: people can still log in)
--   - requests of the new kinds: account requests (asking to own a band/venue) and band
--     removals from shows. Other requests stay, minus the new columns (who sent / reviewed
--     them as which role, the saved name, "matched").
--   - show TIMES: shows.date goes back to a plain date, so "2026-12-20T19:30" becomes 2026-12-20
--   - bands' and venues' cities
-- Everything else (shows, bands, venues, the other requests, admins, the old security rules)
-- is left as it is.
--
-- reviewed_by / reviewed_at on requests are KEPT: they came from add_request_reviewer.sql.
-- =====================================================================================


-- ---------- Functions the app calls, and follows ----------
drop function if exists public.approve_account_request(text);
drop function if exists public.undo_band_removal(text);
drop function if exists public.can_review_request_id(text);
drop table if exists public.follows;


-- ---------- Security rules added for owners ----------
drop policy if exists "Owners update their band" on public.bands;
drop policy if exists "Owners update their venue" on public.venues;
drop policy if exists "Owners update their shows" on public.shows;
drop policy if exists "Venue owners add shows at their venue" on public.shows;
drop policy if exists "Venue owners delete shows at their venue" on public.shows;
drop policy if exists "Users read their own and reviewable requests" on public.requests;
drop policy if exists "Owners approve or deny requests about their things" on public.requests;


-- ---------- Triggers ----------
drop trigger if exists requests_approve_matching on public.requests;
drop trigger if exists requests_stamp_review on public.requests;
drop trigger if exists requests_prepare on public.requests;
drop trigger if exists shows_05_fill_waiting on public.shows;       -- from pending_changes.sql
drop trigger if exists bands_fill_waiting_shows on public.bands;     -- from pending_changes.sql
drop trigger if exists venues_fill_waiting_shows on public.venues;   -- from pending_changes.sql
drop function if exists public.show_fill_waiting();                  -- from pending_changes.sql
drop function if exists public.fill_waiting_shows();                 -- from pending_changes.sql
alter table public.shows drop column if exists waiting;              -- from pending_changes.sql
alter table public.bands drop column if exists request_link;         -- from pending_changes.sql
alter table public.venues drop column if exists request_link;        -- from pending_changes.sql
drop function if exists public.item_counts();                        -- from pending_changes.sql
drop function if exists public.trending_items();                     -- from pending_changes.sql
drop function if exists public.set_primary_owner(text, uuid);        -- from pending_changes.sql
drop trigger if exists account_private_favorite_events on public.account_private;
drop function if exists public.note_favorite_events();
drop table if exists public.favorite_events;
alter table public.shows drop column if exists hide_saves;           -- from pending_changes.sql
alter table public.shows drop column if exists hide_rsvps;           -- from pending_changes.sql
alter table public.bands drop column if exists hide_saves;           -- from pending_changes.sql
alter table public.venues drop column if exists hide_saves;          -- from pending_changes.sql
drop trigger if exists shows_10_link_venue on public.shows;
drop trigger if exists shows_20_guard_update on public.shows;
drop trigger if exists venues_rename_shows on public.venues;
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_email_changed on auth.users;


-- ---------- Requests: back to the original kinds, actions and columns ----------
-- Requests of the new kinds can't fit the original rules, so they go.
delete from public.requests
  where kind not in ('show', 'band', 'venue')
     or action not in ('new', 'update', 'photo', 'delete');

alter table public.requests
  drop column if exists requested_by,
  drop column if exists requested_as,
  drop column if exists reviewed_by_id,
  drop column if exists reviewed_as,
  drop column if exists band_id,
  drop column if exists venue_id,
  drop column if exists removes_band_ids,
  drop column if exists undone_at,
  drop column if exists undone_by,
  drop column if exists target_name,
  drop column if exists same_as;

-- The original checks, exactly as they were (copied from the live database before the change).
alter table public.requests
  drop constraint if exists requests_kind_check,
  drop constraint if exists requests_action_check,
  drop constraint if exists requests_status_check;
alter table public.requests
  add constraint requests_action_check
    check ((action = any (array['new'::text, 'update'::text, 'photo'::text, 'delete'::text]))),
  add constraint requests_kind_check
    check ((kind = any (array['show'::text, 'band'::text, 'venue'::text]))),
  add constraint requests_status_check
    check ((status = any (array['pending'::text, 'approved'::text, 'denied'::text])));


-- ---------- Shows, bands, venues ----------
-- shows.date back to a real date (any time after the "T" is dropped). Skipped if it already is one.
do $$
begin
  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'shows' and column_name = 'date') = 'text' then
    alter table public.shows alter column date type date using nullif(left(date, 10), '')::date;
  end if;
end $$;
alter table public.shows drop column if exists venue_id;
alter table public.bands drop column if exists city;
alter table public.venues drop column if exists city;


-- ---------- Helper functions ----------
drop function if exists public.approve_matching_requests();
drop function if exists public.stamp_request_review();
drop function if exists public.prepare_request();
drop function if exists public.can_review_request(text, text, uuid, uuid, uuid[]);
drop function if exists public.request_role(text, uuid, uuid, uuid[], uuid[]);
drop function if exists public.guard_show_update();
drop function if exists public.venue_rename_shows();
drop function if exists public.show_link_venue();
drop function if exists public.show_band_ids(uuid, jsonb);
drop function if exists public.owns_any_band(uuid[]);
drop function if exists public.owns_band(uuid);
drop function if exists public.owns_venue(uuid);
drop function if exists public.handle_new_user();
drop function if exists public.handle_user_email_change();


-- ---------- Account tables ----------
drop table if exists public.owners;
-- (After the owners table, whose privacy rule uses can_view. From pending_changes.sql.)
drop function if exists public.visible_favorites(uuid); -- from pending_changes.sql
drop function if exists public.can_view(uuid, text);   -- from pending_changes.sql
drop function if exists public.owner_keep_private();  -- from pending_changes.sql
drop table if exists public.account_private;
drop table if exists public.profiles;

-- Tells Supabase's API about the changes right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';
