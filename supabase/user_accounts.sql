-- =====================================================================================
-- USER ACCOUNTS: profiles, band/venue ownership, and owners reviewing requests.
-- Run this ONCE in the Supabase SQL Editor (paste the whole file, then Run). It is safe to
-- run again: every step checks whether it was already done.
--
-- What it sets up:
--   1. profiles         - each account's public profile (username, bio, photo, colors...),
--                         plus an "email verified" flag only the database can change
--   2. account_private  - each account's email and My Music favorites (only they + admins)
--   3. owners           - which accounts own which band / venue (added when an admin
--                         approves an "account" request)
--   4. shows.venue_id   - links each show to its venue by id (shows only stored the NAME).
--                         shows.date becomes text that can carry a time: '2026-12-20T19:30'
--                         (or just '2026-12-20' when there's no time)
--      bands/venues.city - the city, as picked from a search: {name, state, state_code,
--                         country, country_code, latitude, longitude}
--   5. requests         - who sent / reviewed each request and in what role, which band or
--                         venue it's about, the new "account" and "remove_band" requests, the
--                         item's name (so deleted items still have one in history), and
--                         matching requests approved together (same_as)
--   6b. follows         - who follows whom (for Following / Followers on profiles)
--   6. security rules   - band owners edit their band, venue owners their venue and its shows,
--                         and both review requests about their things
--   7. two functions the app calls: approve an account request, undo a band's removal
--
-- Who can do what (everything else is still admin-only, as before):
--   Anyone            read shows/bands/venues/profiles/owners, send requests
--   Logged-in user    edit their own profile and favorites, ask to own a band/venue
--   Band owner        edit their band; take their band off a show (or put it back);
--                     approve/deny update & photo requests about their band, and requests
--                     that take their band off a show
--   Venue owner       edit their venue; edit, add and delete shows at their venue; approve/deny
--                     update & photo requests about their venue and every request about its shows
--   Admin             everything; the only ones who approve account requests and removals
--                     of a whole band or venue
-- =====================================================================================


-- ---------- 1. PROFILES (public) ----------
create table if not exists public.profiles (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  -- username, bio, photo, contacts, favColor, favColor2, favBand, favVenue
  -- (the same shape as EMPTY_PROFILE in src/context/DataProvider.jsx)
  profile        jsonb not null default '{}'::jsonb,
  -- false until the account's email is verified. Only the database (or the SQL Editor)
  -- can change it, so the "Unverified" tag can be trusted.
  email_verified boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "Anyone can read profiles" on public.profiles;
create policy "Anyone can read profiles" on public.profiles
  for select to anon, authenticated using (true);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Rows are made by the database when someone signs up (below), never by the app. Users may
-- change only `profile` and `updated_at`: never `email_verified`.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (profile, updated_at) on public.profiles to authenticated;


-- ---------- 2. ACCOUNT_PRIVATE (only the user and admins) ----------
create table if not exists public.account_private (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  email     text,
  -- My Music hearts: { "band": [ids], "venue": [ids], "show": [ids] }, or null until the first heart
  favorites jsonb
);
alter table public.account_private enable row level security;

drop policy if exists "Users and admins read private account info" on public.account_private;
create policy "Users and admins read private account info" on public.account_private
  for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Users update their own favorites" on public.account_private;
create policy "Users update their own favorites" on public.account_private
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.account_private from anon, authenticated;
grant select on public.account_private to authenticated;
grant update (favorites) on public.account_private to authenticated;


-- Every new sign-up gets a profile row and a private row.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.account_private (user_id, email) values (new.id, new.email)
    on conflict (user_id) do update set email = excluded.email;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Keeps the stored email right if someone changes theirs.
create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.account_private set email = new.email where user_id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users for each row execute function public.handle_user_email_change();

-- Accounts that already exist (the team's): give them rows too. Their email counts as
-- verified if Supabase confirmed it.
insert into public.profiles (user_id, email_verified)
  select id, email_confirmed_at is not null from auth.users
  on conflict (user_id) do nothing;
insert into public.account_private (user_id, email)
  select id, email from auth.users
  on conflict (user_id) do update set email = excluded.email;


-- ---------- 3. OWNERS (public: who runs which band / venue) ----------
create table if not exists public.owners (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (user_id) on delete cascade,
  band_id        uuid references public.bands (id) on delete cascade,
  venue_id       uuid references public.venues (id) on delete cascade,
  -- The contact they gave to verify themselves, ONLY if they chose not to keep it private.
  public_contact text,
  request_id     text, -- the account request this came from
  created_at     timestamptz not null default now(),
  constraint owners_one_thing check ((band_id is null) <> (venue_id is null)),
  constraint owners_band_once unique (user_id, band_id),
  constraint owners_venue_once unique (user_id, venue_id)
);
create index if not exists owners_band_idx on public.owners (band_id);
create index if not exists owners_venue_idx on public.owners (venue_id);
alter table public.owners enable row level security;

drop policy if exists "Anyone can see who owns what" on public.owners;
create policy "Anyone can see who owns what" on public.owners
  for select to anon, authenticated using (true);

-- Normally rows are added by approve_account_request() below; admins can also fix them by hand.
drop policy if exists "Admins manage owners" on public.owners;
create policy "Admins manage owners" on public.owners
  for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- ---------- Helper functions used by the rules below ----------
-- Does the logged-in user own this band / venue / any of these bands?
create or replace function public.owns_band(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.owners where user_id = (select auth.uid()) and band_id = target);
$$;
create or replace function public.owns_venue(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.owners where user_id = (select auth.uid()) and venue_id = target);
$$;
create or replace function public.owns_any_band(targets uuid[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.owners where user_id = (select auth.uid()) and band_id = any (targets));
$$;

-- Every band on a show, headliner first, no repeats (like bandIdsOf in src/utils/shows.js):
-- band_ids when it has entries, otherwise just band_id.
create or replace function public.show_band_ids(headliner uuid, all_bands jsonb)
returns uuid[] language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(all_bands) = 'array' and jsonb_array_length(all_bands) > 0 then
      coalesce((
        select array_agg(band order by first_place)
        from (
          select x::uuid as band, min(place) as first_place
          from jsonb_array_elements_text(all_bands) with ordinality as t (x, place)
          where x <> ''
          group by x
        ) as listed
      ), '{}'::uuid[])
    when headliner is null then '{}'::uuid[]
    else array[headliner]
  end;
$$;


-- ---------- 4. SHOWS: venue_id and time ----------
alter table public.shows
  add column if not exists venue_id uuid references public.venues (id) on delete set null;
create index if not exists shows_venue_idx on public.shows (venue_id);
-- The show's time lives in `date` as well ('2026-12-20T19:30'), so `date` must be text.
-- (If it already is, this changes nothing.)
alter table public.shows alter column date type text using date::text;

-- Bands and venues: their city (see the header above for what's stored).
alter table public.bands add column if not exists city jsonb;
alter table public.venues add column if not exists city jsonb;

-- Link existing shows to their venue by name (ignoring capitals and extra spaces).
update public.shows s set venue_id = v.id
  from public.venues v
  where s.venue_id is null and lower(trim(s.venue)) = lower(trim(v.name));

-- The app still writes the venue's NAME. Whenever it does, look up the matching venue_id.
create or replace function public.show_link_venue()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.venue is distinct from old.venue then
    new.venue_id := (select id from public.venues
                     where lower(trim(name)) = lower(trim(new.venue)) limit 1);
  end if;
  return new;
end $$;

drop trigger if exists shows_10_link_venue on public.shows;
create trigger shows_10_link_venue
  before insert or update on public.shows for each row execute function public.show_link_venue();

-- When a venue is renamed, its shows' venue name follows.
create or replace function public.venue_rename_shows()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.shows set venue = new.name where venue_id = new.id and venue is distinct from new.name;
  return new;
end $$;

drop trigger if exists venues_rename_shows on public.venues;
create trigger venues_rename_shows
  after update of name on public.venues for each row execute function public.venue_rename_shows();

-- What a NON-admin may change on a show (the security rules below decide WHICH shows):
--   venue owner - anything except moving the show to another venue
--   band owner  - only their own band(s) coming off or going back on the bill
create or replace function public.guard_show_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  old_bands uuid[] := public.show_band_ids(old.band_id, old.band_ids);
  new_bands uuid[] := public.show_band_ids(new.band_id, new.band_ids);
  changed   uuid[];
begin
  -- Admins, and the SQL Editor / other database code (no logged-in user), can do anything.
  if (select auth.uid()) is null or public.is_admin() then return new; end if;
  if new.id is distinct from old.id then raise exception 'A show''s id can''t change.'; end if;

  if public.owns_venue(old.venue_id) then
    if new.venue_id is distinct from old.venue_id then
      raise exception 'Venue owners can''t move a show to a different venue.';
    end if;
    return new;
  end if;

  -- The bands that were added or taken off.
  changed := array(
    (select unnest(old_bands) except select unnest(new_bands))
    union
    (select unnest(new_bands) except select unnest(old_bands))
  );
  if exists (select 1 from unnest(changed) as c where not public.owns_band(c)) then
    raise exception 'Bands can only take themselves off a show (or put themselves back on).';
  end if;
  if (to_jsonb(new) - 'band_id' - 'band_ids') is distinct from (to_jsonb(old) - 'band_id' - 'band_ids') then
    raise exception 'Bands can only change which bands play a show.';
  end if;
  return new;
end $$;

drop trigger if exists shows_20_guard_update on public.shows;
create trigger shows_20_guard_update
  before update on public.shows for each row execute function public.guard_show_update();


-- ---------- 5. REQUESTS: who, about what, and the new kinds ----------
alter table public.requests
  add column if not exists reviewed_by      text,        -- (from add_request_reviewer.sql) admin's email
  add column if not exists reviewed_at      timestamptz,
  add column if not exists requested_by     uuid references public.profiles (user_id) on delete set null,
  -- the role the sender had for this request: 'admin', 'band', 'venue', 'user', or 'guest' (logged out)
  add column if not exists requested_as     text,
  add column if not exists reviewed_by_id   uuid references public.profiles (user_id) on delete set null,
  -- the role the reviewer had: 'admin', 'band' or 'venue'
  add column if not exists reviewed_as      text,
  add column if not exists band_id          uuid, -- the band a band/account request is about
  add column if not exists venue_id         uuid, -- the venue a venue/account/show request is about
  add column if not exists removes_band_ids uuid[] not null default '{}', -- bands it takes off a show
  add column if not exists undone_at        timestamptz, -- when a band's removal was undone
  add column if not exists undone_by        uuid references public.profiles (user_id) on delete set null,
  -- the item's name when the request was made (it stays readable after the item is deleted)
  add column if not exists target_name      text,
  -- set when this request was approved automatically because another request asking for the
  -- same thing was approved (the id of that request). Its change was made only once.
  add column if not exists same_as          text;
create index if not exists requests_band_idx on public.requests (band_id);
create index if not exists requests_venue_idx on public.requests (venue_id);
create index if not exists requests_requested_by_idx on public.requests (requested_by);

-- Replace any old checks on kind/action/status with ones that know the new kinds:
--   kind   'account' = asking to own a band or venue
--   action 'claim' (account requests), 'remove_band' (take one band off a show)
do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.requests'::regclass and contype = 'c' loop
    execute format('alter table public.requests drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.requests
  add constraint requests_kind_check check (kind in ('show', 'band', 'venue', 'account')),
  add constraint requests_action_check
    check (action in ('new', 'update', 'photo', 'delete', 'remove_band', 'claim')),
  add constraint requests_status_check check (status in ('pending', 'approved', 'denied'));

-- The role the logged-in user has for something: their band / venue first, then admin.
create or replace function public.request_role(
  r_kind text, r_band uuid, r_venue uuid, r_removes uuid[], show_bands uuid[]
) returns text language sql stable security definer set search_path = '' as $$
  select case
    when (select auth.uid()) is null then 'guest'
    when r_kind in ('band') and public.owns_band(r_band) then 'band'
    when r_kind in ('venue', 'show') and public.owns_venue(r_venue) then 'venue'
    when r_kind = 'show' and public.owns_any_band(r_removes || coalesce(show_bands, '{}')) then 'band'
    when public.is_admin() then 'admin'
    else 'user'
  end;
$$;

-- Can the logged-in user approve/deny this request? (Used by the rules and the app.)
create or replace function public.can_review_request(
  r_kind text, r_action text, r_band uuid, r_venue uuid, r_removes uuid[]
) returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when public.is_admin() then true
    when r_kind = 'band'  then r_action in ('update', 'photo') and public.owns_band(r_band)
    when r_kind = 'venue' then r_action in ('update', 'photo') and public.owns_venue(r_venue)
    when r_kind = 'show'  then public.owns_venue(r_venue)
      or (r_action in ('update', 'remove_band') and public.owns_any_band(r_removes))
    else false -- account requests: admins only
  end;
$$;

-- The same question for one saved request, by its id (the app asks this right after
-- sending a request, to approve it on the spot when the sender is allowed to).
create or replace function public.can_review_request_id(request_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.can_review_request(kind, action, band_id, venue_id, removes_band_ids)
    from public.requests where id::text = request_id and status = 'pending'
  ), false);
$$;

-- Fills in a new request's who/what columns. The app can't set these itself.
create or replace function public.prepare_request()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  me        uuid := (select auth.uid());
  show_row  public.shows;
  show_bands uuid[];
begin
  new.requested_by := me;
  new.status := 'pending';
  new.reviewed_by := null; new.reviewed_by_id := null; new.reviewed_at := null; new.reviewed_as := null;
  new.undone_at := null; new.undone_by := null;
  new.band_id := null; new.venue_id := null; new.removes_band_ids := '{}';

  if new.kind = 'account' then
    -- data: { target_kind: 'band' | 'venue', target_id, contact, keep_private }
    if me is null then raise exception 'Log in to add a band or venue to your profile.'; end if;
    if new.data->>'target_kind' = 'band' then new.band_id := (new.data->>'target_id')::uuid;
    elsif new.data->>'target_kind' = 'venue' then new.venue_id := (new.data->>'target_id')::uuid;
    else raise exception 'An account request needs a band or a venue.';
    end if;
  elsif new.kind = 'band' then
    new.band_id := new.target_id::text::uuid;
  elsif new.kind = 'venue' then
    new.venue_id := new.target_id::text::uuid;
  elsif new.kind = 'show' then
    if new.target_id is not null then
      select * into show_row from public.shows where id = new.target_id::text::uuid;
      new.venue_id := show_row.venue_id;
      show_bands := public.show_band_ids(show_row.band_id, show_row.band_ids);
    else
      new.venue_id := (select id from public.venues
                       where lower(trim(name)) = lower(trim(new.data->>'venue')) limit 1);
    end if;
    if new.action = 'remove_band' then
      new.removes_band_ids := array[(new.data->>'band_id')::uuid];
    elsif new.action = 'update' and new.data ? 'band_ids' and show_row.id is not null then
      new.removes_band_ids := array(
        select unnest(show_bands)
        except
        select unnest(public.show_band_ids(
          coalesce((new.data->>'band_id')::uuid, show_row.band_id), new.data->'band_ids'))
      );
    end if;
  end if;

  new.target_name := case
    when new.kind = 'account' then coalesce(
      (select name from public.bands where id = new.band_id),
      (select name from public.venues where id = new.venue_id))
    when new.target_id is null then coalesce(new.data->>'name', new.data->>'venue')
    when new.kind = 'band' then (select name from public.bands where id = new.target_id::text::uuid)
    when new.kind = 'venue' then (select name from public.venues where id = new.target_id::text::uuid)
    when new.kind = 'show' then
      coalesce((select string_agg(b.name, ' & ' order by u.place)
                from unnest(show_bands) with ordinality as u (id, place)
                join public.bands b on b.id = u.id), 'Band unavailable')
      || ' @ ' || coalesce(show_row.venue, '')
  end;

  new.requested_as := public.request_role(new.kind, new.band_id, new.venue_id, new.removes_band_ids, show_bands);
  return new;
end $$;

drop trigger if exists requests_prepare on public.requests;
create trigger requests_prepare
  before insert on public.requests for each row execute function public.prepare_request();

-- When a request is approved/denied (or re-opened), record who did it, as what, and when.
-- Non-admins may change ONLY the status.
create or replace function public.stamp_request_review()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  review_fields text[] := array['status', 'reviewed_by', 'reviewed_by_id', 'reviewed_at',
                                'reviewed_as', 'undone_at', 'undone_by', 'same_as'];
begin
  if me is null then return new; end if; -- the SQL Editor / database code
  if not public.is_admin()
     and (to_jsonb(new) - review_fields) is distinct from (to_jsonb(old) - review_fields) then
    raise exception 'Only the status of a request can be changed.';
  end if;
  if new.status is distinct from old.status then
    if new.status = 'pending' then
      new.reviewed_by := null; new.reviewed_by_id := null; new.reviewed_at := null; new.reviewed_as := null;
      new.same_as := null;
    else
      new.reviewed_by_id := me;
      new.reviewed_at := now();
      new.reviewed_as := public.request_role(new.kind, new.band_id, new.venue_id, new.removes_band_ids,
        (select public.show_band_ids(s.band_id, s.band_ids) from public.shows s
         where new.kind = 'show' and s.id::text = new.target_id::text));
      -- Admins' emails are shown to the team; band/venue owners' emails stay private.
      new.reviewed_by := case when public.is_admin()
        then (select email from public.account_private where user_id = me) end;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists requests_stamp_review on public.requests;
create trigger requests_stamp_review
  before update on public.requests for each row execute function public.stamp_request_review();

-- When a request is approved, other pending requests asking for the SAME thing are approved
-- too, without making the change again (they're marked same_as = the approved request).
-- "The same thing" means:
--   delete       - removing the same show / band / venue (whatever the reason given)
--   remove_band  - taking the same band off the same show
--   update/photo - about the same item, where EVERY field it asks for gets exactly that value
--                  from the approved one (so a small request inside a bigger approved one counts,
--                  but a bigger request isn't approved by a smaller one: it stays pending, and
--                  its "Now" column shows the smaller change already made)
--   new          - adding the same thing with exactly the same details
-- Denying a request never touches the others.
create or replace function public.approve_matching_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'approved' or old.status = 'approved' or new.same_as is not null
     or new.kind = 'account' then
    return null;
  end if;
  update public.requests p
     set status = 'approved', same_as = new.id::text
   where p.status = 'pending'
     and p.id <> new.id
     and p.kind = new.kind
     and p.target_id is not distinct from new.target_id
     and (
       (new.action = 'delete' and p.action = 'delete')
       or (new.action = 'remove_band' and p.action = 'remove_band'
           and p.data->>'band_id' = new.data->>'band_id')
       or (((new.action in ('update', 'photo') and p.action in ('update', 'photo'))
            or (new.action = 'new' and p.action = 'new'))
           and p.data <> '{}'::jsonb
           and not exists (select 1 from jsonb_each(p.data) as e
                           where (new.data -> e.key) is distinct from e.value))
     );
  return null;
end $$;

drop trigger if exists requests_approve_matching on public.requests;
create trigger requests_approve_matching
  after update of status on public.requests for each row execute function public.approve_matching_requests();


-- ---------- 6. SECURITY RULES for owners ----------
-- (The existing admin rules stay as they are.)

-- Bands and venues: owners edit their own.
drop policy if exists "Owners update their band" on public.bands;
create policy "Owners update their band" on public.bands
  for update to authenticated using (public.owns_band(id)) with check (public.owns_band(id));

drop policy if exists "Owners update their venue" on public.venues;
create policy "Owners update their venue" on public.venues
  for update to authenticated using (public.owns_venue(id)) with check (public.owns_venue(id));

-- Shows: the venue owner, and owners of bands on the show. What they may change is limited
-- by guard_show_update above (which is why the check here is `true`: a band taking itself
-- off a show is no longer on it afterwards).
drop policy if exists "Owners update their shows" on public.shows;
create policy "Owners update their shows" on public.shows
  for update to authenticated
  using (public.owns_venue(venue_id) or public.owns_any_band(public.show_band_ids(band_id, band_ids)))
  with check (true);

drop policy if exists "Venue owners add shows at their venue" on public.shows;
create policy "Venue owners add shows at their venue" on public.shows
  for insert to authenticated with check (public.owns_venue(venue_id));

drop policy if exists "Venue owners delete shows at their venue" on public.shows;
create policy "Venue owners delete shows at their venue" on public.shows
  for delete to authenticated using (public.owns_venue(venue_id));

-- Requests: people see the ones they sent, and the ones they can review.
drop policy if exists "Users read their own and reviewable requests" on public.requests;
create policy "Users read their own and reviewable requests" on public.requests
  for select to authenticated
  using (requested_by = (select auth.uid())
         or public.can_review_request(kind, action, band_id, venue_id, removes_band_ids));

drop policy if exists "Owners approve or deny requests about their things" on public.requests;
create policy "Owners approve or deny requests about their things" on public.requests
  for update to authenticated
  using (public.can_review_request(kind, action, band_id, venue_id, removes_band_ids))
  with check (public.can_review_request(kind, action, band_id, venue_id, removes_band_ids));


-- ---------- 6b. FOLLOWS (public: who follows whom) ----------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles (user_id) on delete cascade,
  followee_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  constraint follows_not_self check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on public.follows (followee_id);
alter table public.follows enable row level security;

drop policy if exists "Anyone can see follows" on public.follows;
create policy "Anyone can see follows" on public.follows
  for select to anon, authenticated using (true);

drop policy if exists "Users follow others" on public.follows;
create policy "Users follow others" on public.follows
  for insert to authenticated with check (follower_id = (select auth.uid()));

drop policy if exists "Users unfollow" on public.follows;
create policy "Users unfollow" on public.follows
  for delete to authenticated using (follower_id = (select auth.uid()));

revoke update on public.follows from anon, authenticated;


-- ---------- 7. FUNCTIONS THE APP CALLS ----------

-- Approving an account request: the account becomes an owner of the band / venue.
create or replace function public.approve_account_request(request_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.requests;
begin
  if not public.is_admin() then raise exception 'Only admins can approve account requests.'; end if;
  select * into r from public.requests where id::text = request_id for update;
  if r.id is null or r.kind <> 'account' then raise exception 'That isn''t an account request.'; end if;
  if r.status <> 'pending' then raise exception 'That request was already handled.'; end if;
  if r.requested_by is null then raise exception 'The account that sent this no longer exists.'; end if;

  insert into public.owners (user_id, band_id, venue_id, public_contact, request_id)
  values (
    r.requested_by, r.band_id, r.venue_id,
    case when coalesce((r.data->>'keep_private')::boolean, true) then null else r.data->>'contact' end,
    r.id::text
  )
  on conflict do nothing;
  update public.requests set status = 'approved' where id = r.id; -- the trigger records the reviewer
end $$;

-- Undoing a band's removal from a show: puts the band(s) back on the bill.
-- Only the side that made the removal can undo it (the band if the band dropped out or approved
-- it, the venue if the venue removed them), or either side when an admin approved it.
create or replace function public.undo_band_removal(request_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r      public.requests;
  s      public.shows;
  party  text;
  lineup uuid[];
  b      uuid;
begin
  select * into r from public.requests where id::text = request_id for update;
  if r.id is null or r.kind <> 'show' or r.status <> 'approved' or r.undone_at is not null
     or cardinality(r.removes_band_ids) = 0 then
    raise exception 'This removal can''t be undone.';
  end if;

  if public.owns_venue(r.venue_id) then party := 'venue';
  elsif public.owns_any_band(r.removes_band_ids) then party := 'band';
  elsif public.is_admin() then party := 'admin';
  else raise exception 'Only the band or venue can undo this removal.';
  end if;
  if party <> 'admin' and r.reviewed_as is distinct from 'admin' and r.reviewed_as is distinct from party then
    raise exception 'Only the % that made this removal can undo it.',
      case r.reviewed_as when 'band' then 'band' else 'venue' end;
  end if;

  select * into s from public.shows where id::text = r.target_id::text for update;
  if s.id is null then raise exception 'That show is no longer on the site.'; end if;

  lineup := public.show_band_ids(s.band_id, s.band_ids);
  foreach b in array r.removes_band_ids loop
    if not (b = any (lineup)) and exists (select 1 from public.bands where id = b) then
      lineup := lineup || b;
    end if;
  end loop;
  update public.shows
    set band_id = lineup[1],
        band_ids = case when cardinality(lineup) > 1 then to_jsonb(lineup) else null end
    where id = s.id;
  update public.requests set undone_at = now(), undone_by = (select auth.uid()) where id = r.id;
end $$;

revoke execute on function public.approve_account_request(text) from public, anon;
revoke execute on function public.undo_band_removal(text) from public, anon;
grant execute on function public.approve_account_request(text) to authenticated;
grant execute on function public.undo_band_removal(text) to authenticated;
grant execute on function public.can_review_request_id(text) to authenticated;

-- Tells Supabase's API about the changes right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';
