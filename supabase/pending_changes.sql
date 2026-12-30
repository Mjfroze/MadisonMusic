-- ---------------------------------------------------------------------------
-- PENDING DATABASE CHANGES (everything added since user_accounts.sql was run)
--
-- One file collecting every database change still to run, so it can all be run together
-- at the end. Run it once in the Supabase SQL Editor, AFTER user_accounts.sql. Every part is
-- safe to run more than once, so if one part was already run, running the whole file is fine.
--
-- New changes get added at the bottom as new numbered parts.
-- To undo: each part says how. (undo_user_accounts.sql also undoes all of these, since it
-- removes the tables and functions they build on.)
-- ---------------------------------------------------------------------------


-- ---------- 1. Owners can remove a band / venue from their own profile ----------
-- Lets an account remove a band / venue from its own profile (the "Remove" button in the
-- Edit Profile popup). It deletes only that account's own row in `owners`: the band / venue
-- itself, its shows and its requests are untouched. To run it again later, they'd send a new
-- request for the team to verify.
-- To undo: drop policy "Owners can remove themselves" on public.owners;

drop policy if exists "Owners can remove themselves" on public.owners;
create policy "Owners can remove themselves" on public.owners
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------- 2. Account privacy (Settings > Privacy) ----------
-- Each account's privacy choices, saved as one JSON value on its profiles row:
--   { "private": true/false,                         -- "Private Account"
--     "public":    { "music": .., "likes": .., "rsvps": .., "reviews": .., "band": .., "venue": .. },
--     "followers": { "music": .., "likes": .., "rsvps": .., "reviews": .., "band": .., "venue": .. } }
-- true = "Hide". Missing = not hidden.
--
-- Who can see one thing (`item`: music, likes, rsvps, reviews, band or venue) of an account:
--   - the account itself, and admins: always;
--   - everyone: unless "Private Account" is on, or it's hidden in the Public column;
--   - followers: also when it's hidden from the public, unless it's hidden in the Followers column.
-- (Followers are part of "everyone", so anything public is visible to them too.)
--
-- Enforced here, in the database, so a future "view a friend's profile" page can't show what's
-- hidden even by mistake:
--   - who runs a band / venue (the owners table) is only readable where can_view allows it;
--   - visible_favorites(account) returns their My Music only where can_view allows it.
-- Likes, RSVPs and reviews don't exist yet; their choices are saved now, ready for when they do.
-- For reviews, "hidden" will mean the review still shows but says "Anonymous" instead of the
-- username: can_view(author, 'reviews') false = show "Anonymous".
-- Follow REQUESTS (approving followers, like Instagram) will need a change to `follows` later;
-- can_view only counts follows that are in the table.
--
-- To undo:
--   drop policy if exists "See ownerships the owner shares" on public.owners;
--   create policy "Anyone can see who owns what" on public.owners for select to anon, authenticated using (true);
--   drop function public.visible_favorites(uuid); drop function public.can_view(uuid, text);
--   alter table public.profiles drop column privacy;

alter table public.profiles add column if not exists privacy jsonb not null default '{}'::jsonb;
-- People can change their own privacy (the existing "update their own profile" rule limits it
-- to their own row); everyone can read it, like the rest of the profile.
grant update (privacy) on public.profiles to authenticated;

create or replace function public.can_view(account uuid, item text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select case
    when account = (select auth.uid()) or public.is_admin() then true
    else coalesce((
      select
        -- Shown to everyone?
        not (coalesce((p.privacy->>'private')::boolean, false)
             or coalesce((p.privacy->'public'->>item)::boolean, false))
        -- Or shown to followers, and the viewer follows them?
        or (not coalesce((p.privacy->'followers'->>item)::boolean, false)
            and exists (select 1 from public.follows f
                         where f.follower_id = (select auth.uid()) and f.followee_id = account))
      from public.profiles p
      where p.user_id = account
    ), true)
  end;
$$;

-- Who runs which band / venue: only where that account lets the viewer see it.
drop policy if exists "Anyone can see who owns what" on public.owners;
drop policy if exists "See ownerships the owner shares" on public.owners;
create policy "See ownerships the owner shares" on public.owners
  for select to anon, authenticated
  using (public.can_view(user_id, case when band_id is not null then 'band' else 'venue' end));

-- An account's My Music (their hearts), or null when they've hidden it from the viewer.
create or replace function public.visible_favorites(account uuid)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select case when public.can_view(account, 'music')
    then (select a.favorites from public.account_private a where a.user_id = account)
  end;
$$;

grant execute on function public.can_view(uuid, text) to anon, authenticated;
grant execute on function public.visible_favorites(uuid) to anon, authenticated;


-- ---------- 3. "Keep this private?" on a band / venue request ----------
-- The switch on "Add your band / venue" (Edit Profile) means: don't show that I run it. It
-- doesn't affect what they can do: once approved they can still edit it like any owner.
-- So when an admin approves a request with it on, this switches on "Hide My Band" (or
-- "Hide My Venue") in that account's Settings > Privacy, in both the Public and Followers
-- columns. They can change that later in Settings like any other privacy choice.
--
-- It also makes sure the contact given to verify them stays admin-only: it lives only in the
-- request (which only admins can read) and is never copied anywhere public. Any copies already
-- made are cleared.
--
-- To undo:
--   drop trigger if exists owners_05_keep_private on public.owners;
--   drop function public.owner_keep_private();

update public.owners set public_contact = null where public_contact is not null;

create or replace function public.owner_keep_private()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  item text := case when new.band_id is not null then 'band' else 'venue' end;
  keep boolean;
begin
  -- Contacts are for admins only.
  new.public_contact := null;

  -- Only when the ownership is first made (an approval), not on later edits to it.
  if tg_op <> 'INSERT' then
    return new;
  end if;

  select coalesce((r.data->>'keep_private')::boolean, false) into keep
    from public.requests r where r.id::text = new.request_id;

  if coalesce(keep, false) then
    update public.profiles p
       set privacy = coalesce(p.privacy, '{}'::jsonb)
         || jsonb_build_object(
              'public',    coalesce(p.privacy->'public', '{}'::jsonb)    || jsonb_build_object(item, true),
              'followers', coalesce(p.privacy->'followers', '{}'::jsonb) || jsonb_build_object(item, true))
     where p.user_id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists owners_05_keep_private on public.owners;
create trigger owners_05_keep_private
  before insert or update on public.owners
  for each row execute function public.owner_keep_private();


-- ---------- 4. Add Show: new bands and a new venue in the same request ----------
-- The Add Show form can now ask for brand-new bands and a brand-new venue at the same time as
-- the show (its "+ Add" buttons). Each new band / venue is its own request, so the team can
-- approve them separately. They're tied together with a "link": a random code the form puts
-- in the band / venue request (bands.request_link / venues.request_link once approved) and in
-- the show request's `waiting` value:
--   waiting = { "lineup": [ {"id": "<band uuid>"} or {"link": "<code>", "name": "New Band"}, ... ],
--               "venue":  {"link": "<code>", "name": "New Venue"} or null }
-- The lineup is the bands in the order they were picked (headliner first).
--
-- Whichever gets approved first, it works out:
--   - Show first: it goes live with only the bands / venue that already exist. A band still
--     waiting isn't shown, and with no venue yet the site says "Venue unannounced".
--   - Then, when a waiting band / venue is approved, it's filled into the show automatically,
--     in its place in the lineup.
--   - Band / venue first: the show picks it up the moment it's approved.
-- A denied band / venue just never shows up; the show stays as it is.
-- To undo: drop the three triggers and two functions below, then
--   alter table public.shows drop column if exists waiting;
--   alter table public.bands drop column if exists request_link;
--   alter table public.venues drop column if exists request_link;

alter table public.bands  add column if not exists request_link text;
alter table public.venues add column if not exists request_link text;
alter table public.shows  add column if not exists waiting jsonb;
-- A show can now go live before its band / venue exists.
alter table public.shows alter column band_id drop not null;
alter table public.shows alter column venue drop not null;

-- Fills in whatever the show is waiting for that now exists. Runs before every new / changed
-- show (the name makes it run before shows_10_link_venue, which then finds the venue's id).
create or replace function public.show_fill_waiting()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  entry     jsonb;
  found_id  uuid;
  lineup    jsonb := '[]'::jsonb;
  newly     uuid[] := '{}';   -- bands found just now
  current   uuid[];
  ordered   uuid[] := '{}';
  still_open boolean := false;
  venue_row public.venues;
begin
  if new.waiting is null then
    return new;
  end if;

  -- Bands: swap each found link for the band's id.
  for entry in select value from jsonb_array_elements(coalesce(new.waiting->'lineup', '[]'::jsonb)) loop
    if entry ? 'link' then
      select id into found_id from public.bands where request_link = entry->>'link' limit 1;
      if found_id is not null then
        entry := jsonb_build_object('id', found_id);
        newly := newly || found_id;
      else
        still_open := true;
      end if;
    end if;
    lineup := lineup || jsonb_build_array(entry);
  end loop;

  -- Rebuild the bill only when a band was found (or for a brand-new show), so a band taken
  -- off the show later doesn't come back. Order: the lineup order, keeping only bands still
  -- on the show (or just found), then any band added since that isn't in the lineup.
  if tg_op = 'INSERT' or cardinality(newly) > 0 then
    current := public.show_band_ids(new.band_id, new.band_ids) || newly;
    select coalesce(array_agg(id order by place), '{}') into ordered
      from (
        select (e->>'id')::uuid as id, min(place) as place
          from jsonb_array_elements(lineup) with ordinality as t (e, place)
         where e ? 'id' and (e->>'id')::uuid = any (current)
         group by 1
      ) as listed;
    ordered := ordered || array(select c from unnest(current) as c where c <> all (ordered));
    new.band_id := ordered[1];
    new.band_ids := case when cardinality(ordered) > 1 then to_jsonb(ordered) else null end;
  end if;

  -- The venue.
  if new.waiting->'venue' ? 'link' then
    select * into venue_row from public.venues where request_link = new.waiting->'venue'->>'link' limit 1;
    if venue_row.id is not null then
      new.venue := venue_row.name;
    else
      still_open := true;
    end if;
  end if;

  -- Still waiting for something? Keep the note; otherwise it's done.
  new.waiting := case
    when still_open then jsonb_build_object('lineup', lineup,
      'venue', case when venue_row.id is null then new.waiting->'venue' else null end)
    else null
  end;
  return new;
end $$;

drop trigger if exists shows_05_fill_waiting on public.shows;
create trigger shows_05_fill_waiting
  before insert or update on public.shows for each row execute function public.show_fill_waiting();

-- When a band / venue that a show is waiting for gets approved, nudge those shows: the
-- trigger above then fills it in.
create or replace function public.fill_waiting_shows()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.request_link is null then
    return new;
  end if;
  if tg_table_name = 'bands' then
    update public.shows s set waiting = s.waiting
     where s.waiting is not null
       and exists (select 1 from jsonb_array_elements(coalesce(s.waiting->'lineup', '[]'::jsonb)) as e
                    where e->>'link' = new.request_link);
  else
    update public.shows s set waiting = s.waiting
     where s.waiting->'venue'->>'link' = new.request_link;
  end if;
  return new;
end $$;

drop trigger if exists bands_fill_waiting_shows on public.bands;
create trigger bands_fill_waiting_shows
  after insert on public.bands for each row execute function public.fill_waiting_shows();
drop trigger if exists venues_fill_waiting_shows on public.venues;
create trigger venues_fill_waiting_shows
  after insert on public.venues for each row execute function public.fill_waiting_shows();

-- Tells Supabase's API about the new columns right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';


-- ---------- 5. RSVPs, and save / RSVP counts ----------
-- RSVPs are kept with each account's hearts, in account_private.favorites, as one more list:
--   favorites = { "show": [...], "band": [...], "venue": [...], "rsvp": [show ids] }
-- (so nothing new is needed for storing them: the account already saves that value).
--
-- Every show, band and venue shows how many accounts saved it ("12 ♥"); shows also show how
-- many RSVP'd ("4 🎟"). Each can hide its counts with "Hide Save Count" / "Hide RSVP Count"
-- (the Add and Edit forms). Hidden counts aren't sent to anyone.
--
-- item_counts() adds them up across every account. Nobody can read other accounts' hearts
-- directly, so it runs with the database's own rights (security definer) and returns only the
-- totals, never who saved what.
-- To undo: drop function public.item_counts(); then
--   alter table public.shows drop column if exists hide_saves, drop column if exists hide_rsvps;
--   alter table public.bands drop column if exists hide_saves;
--   alter table public.venues drop column if exists hide_saves;

alter table public.shows  add column if not exists hide_saves boolean not null default false;
alter table public.shows  add column if not exists hide_rsvps boolean not null default false;
alter table public.bands  add column if not exists hide_saves boolean not null default false;
alter table public.venues add column if not exists hide_saves boolean not null default false;

-- One row per show / band / venue that anyone has saved or RSVP'd to:
--   kind ('show' | 'band' | 'venue'), item_id, saves, rsvps (null when hidden; bands and venues
--   have no RSVPs, so always 0).
create or replace function public.item_counts()
returns table (kind text, item_id text, saves integer, rsvps integer)
language sql stable security definer set search_path = '' as $$
  with entries as (
    -- Every (account, list, id), once each, even if a list somehow holds an id twice.
    select distinct a.user_id, l.list, e.id
      from public.account_private a
      cross join (values ('show'), ('band'), ('venue'), ('rsvp')) as l (list)
      cross join lateral jsonb_array_elements_text(
        case when jsonb_typeof(a.favorites -> l.list) = 'array' then a.favorites -> l.list else '[]'::jsonb end
      ) as e (id)
  ),
  totals as (
    select case when list = 'rsvp' then 'show' else list end as kind,
           id as item_id,
           (count(*) filter (where list <> 'rsvp'))::integer as saves,
           (count(*) filter (where list = 'rsvp'))::integer as rsvps
      from entries
     group by 1, 2
  )
  select t.kind, t.item_id,
         case when coalesce(s.hide_saves, b.hide_saves, v.hide_saves, false) then null else t.saves end,
         case when coalesce(s.hide_rsvps, false) then null else t.rsvps end
    from totals t
    left join public.shows  s on t.kind = 'show'  and s.id::text = t.item_id
    left join public.bands  b on t.kind = 'band'  and b.id::text = t.item_id
    left join public.venues v on t.kind = 'venue' and v.id::text = t.item_id
   -- Only things still on the site.
   where s.id is not null or b.id is not null or v.id is not null;
$$;

grant execute on function public.item_counts() to anon, authenticated;

notify pgrst, 'reload schema';


-- =============================================================================================
-- PART 6: "Trending" tags for shows, bands and venues
-- =============================================================================================
-- A show, band or venue is trending when, over the last 7 days, it got at least 50% more new
-- saves (plus RSVPs, for shows) than 90% of the others of its kind did, and at least
-- TRENDING_FLOOR (3) of them, so one or two hearts on a quiet week don't count.
--
-- Favorites live in one jsonb column with no dates, so a trigger now notes WHEN each heart or
-- RSVP was added (favorite_events). Taking a heart back off removes its note. Only hearts added
-- after this runs have dates, so nothing is trending until people save things.
-- Nobody can read favorite_events directly; trending_items() returns only which items trend.
-- To undo: drop function public.trending_items(); drop trigger account_private_favorite_events
--   on public.account_private; drop function public.note_favorite_events();
--   drop table public.favorite_events;

create table if not exists public.favorite_events (
  user_id    uuid not null references auth.users (id) on delete cascade,
  list       text not null check (list in ('show', 'band', 'venue', 'rsvp')),
  item_id    text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, list, item_id)
);
alter table public.favorite_events enable row level security;
-- No policies: only the functions below (which run with the database's own rights) touch it.
create index if not exists favorite_events_recent on public.favorite_events (list, created_at);

create or replace function public.note_favorite_events()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  l text;
  old_ids text[];
  new_ids text[];
begin
  foreach l in array array['show', 'band', 'venue', 'rsvp'] loop
    old_ids := case when tg_op = 'UPDATE' and jsonb_typeof(old.favorites -> l) = 'array'
                    then array(select jsonb_array_elements_text(old.favorites -> l)) else '{}' end;
    new_ids := case when jsonb_typeof(new.favorites -> l) = 'array'
                    then array(select jsonb_array_elements_text(new.favorites -> l)) else '{}' end;
    -- Newly added: note them now.
    insert into public.favorite_events (user_id, list, item_id)
      select distinct new.user_id, l, i from unnest(new_ids) as i where not (i = any (old_ids))
      on conflict do nothing;
    -- Taken back off: forget them.
    delete from public.favorite_events e
     where e.user_id = new.user_id and e.list = l and not (e.item_id = any (new_ids));
  end loop;
  return new;
end;
$$;

drop trigger if exists account_private_favorite_events on public.account_private;
create trigger account_private_favorite_events
  after insert or update of favorites on public.account_private
  for each row execute function public.note_favorite_events();

-- One row per trending item: kind ('show' | 'band' | 'venue') and item_id.
create or replace function public.trending_items()
returns table (kind text, item_id text)
language sql stable security definer set search_path = '' as $$
  with recent as (
    -- New saves and RSVPs in the last 7 days, per item (an RSVP counts toward its show).
    select case when list = 'rsvp' then 'show' else list end as kind, item_id, count(*) as n
      from public.favorite_events
     where created_at > now() - interval '7 days'
     group by 1, 2
  ),
  everything as (
    -- Every item on the site, with 0 for the ones nobody saved this week.
    select 'show' as kind, s.id::text as item_id, coalesce(r.n, 0) as n
      from public.shows s left join recent r on r.kind = 'show' and r.item_id = s.id::text
    union all
    select 'band', b.id::text, coalesce(r.n, 0)
      from public.bands b left join recent r on r.kind = 'band' and r.item_id = b.id::text
    union all
    select 'venue', v.id::text, coalesce(r.n, 0)
      from public.venues v left join recent r on r.kind = 'venue' and r.item_id = v.id::text
  ),
  cutoff as (
    -- The number 90% of each kind are at or below.
    select kind, percentile_cont(0.9) within group (order by n) as p90
      from everything group by kind
  )
  select e.kind, e.item_id
    from everything e join cutoff c using (kind)
   where e.n >= 1.5 * c.p90
     and e.n > c.p90
     and e.n >= 3;  -- TRENDING_FLOOR: the fewest new saves/RSVPs that can count as trending
$$;

grant execute on function public.trending_items() to anon, authenticated;

notify pgrst, 'reload schema';


-- =============================================================================================
-- PART 7: a primary band / venue
-- =============================================================================================
-- An account can run any number of bands and venues. The star in Edit Profile marks one band
-- and one venue as primary: it comes first ("the cover") in the profile's carousel. With none
-- starred, the oldest comes first.
-- Owners can't change the owners table themselves, so set_primary_owner() does it for them,
-- and only for their own rows.
-- To undo: drop function public.set_primary_owner(text, uuid);
--   alter table public.owners drop column if exists is_primary;

alter table public.owners add column if not exists is_primary boolean not null default false;
-- At most one primary band and one primary venue per account.
create unique index if not exists owners_one_primary_band
  on public.owners (user_id) where is_primary and band_id is not null;
create unique index if not exists owners_one_primary_venue
  on public.owners (user_id) where is_primary and venue_id is not null;

-- Stars the given band / venue (p_kind 'band' | 'venue') for the logged-in account, unstarring
-- its other one.
create or replace function public.set_primary_owner(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_kind not in ('band', 'venue') then raise exception 'Unknown kind %', p_kind; end if;
  if not exists (
    select 1 from public.owners
     where user_id = auth.uid()
       and (case when p_kind = 'band' then band_id else venue_id end) = p_id
  ) then
    raise exception 'You don’t run that %.', p_kind;
  end if;
  update public.owners set is_primary = false
   where user_id = auth.uid() and is_primary
     and (case when p_kind = 'band' then band_id else venue_id end) is not null;
  update public.owners set is_primary = true
   where user_id = auth.uid()
     and (case when p_kind = 'band' then band_id else venue_id end) = p_id;
end;
$$;

revoke execute on function public.set_primary_owner(text, uuid) from public, anon;
grant execute on function public.set_primary_owner(text, uuid) to authenticated;

notify pgrst, 'reload schema';


-- =============================================================================================
-- PART 8: an optional reason on photo requests
-- =============================================================================================
-- The Add / remove photos form can now include an optional "reason" in a photo request's data.
-- It's a note for the reviewer, not a change to make, so two photo requests asking for the same
-- photos still count as "the same thing" whatever reasons they give (like removals already do).
-- This replaces approve_matching_requests() from supabase/user_accounts.sql; the only change is
-- ignoring `reason` when comparing update / photo requests.
-- To undo: run the original approve_matching_requests() from supabase/user_accounts.sql again.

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
           and (p.data - 'reason') <> '{}'::jsonb
           and not exists (select 1 from jsonb_each(p.data - 'reason') as e
                           where (new.data -> e.key) is distinct from e.value))
     );
  return null;
end $$;


-- =============================================================================================
-- PART 9: what other people see of your music (for viewing profiles)
-- =============================================================================================
-- Profiles can now be viewed by others (the Community page). Their music follows each of the
-- Settings > Privacy switches:
--   Hide My Music  - the whole section is hidden (as before)
--   Hide My Likes  - the shows, bands and venues they saved (hearted) are left out
--   Hide My RSVPs  - the shows they RSVP'd to are left out
-- This replaces visible_favorites() from part 2.
-- To undo: run part 2's visible_favorites() again.

create or replace function public.visible_favorites(account uuid)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select case when public.can_view(account, 'music') then (
    select f
      - (case when public.can_view(account, 'likes') then array[]::text[] else array['show', 'band', 'venue'] end)
      - (case when public.can_view(account, 'rsvps') then array[]::text[] else array['rsvp'] end)
      from (select coalesce(a.favorites, '{}'::jsonb) as f
              from public.account_private a where a.user_id = account) x
  ) end;
$$;

grant execute on function public.visible_favorites(uuid) to anon, authenticated;


-- =============================================================================================
-- PART 10: admins respect people's music privacy too
-- =============================================================================================
-- Admins could see everything, including a private account's music, likes and RSVPs. Now they
-- only skip privacy for who runs which band / venue (the Admin page needs that). Everything
-- else follows the account's Settings > Privacy choices for admins like anyone else.
-- This replaces can_view() from part 2.
-- To undo: run part 2's can_view() again.

create or replace function public.can_view(account uuid, item text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select case
    when account = (select auth.uid()) then true
    when item in ('band', 'venue') and public.is_admin() then true
    else coalesce((
      select
        -- Shown to everyone?
        not (coalesce((p.privacy->>'private')::boolean, false)
             or coalesce((p.privacy->'public'->>item)::boolean, false))
        -- Or shown to followers, and the viewer follows them?
        or (not coalesce((p.privacy->'followers'->>item)::boolean, false)
            and exists (select 1 from public.follows f
                         where f.follower_id = (select auth.uid()) and f.followee_id = account))
      from public.profiles p
      where p.user_id = account
    ), true)
  end;
$$;

grant execute on function public.can_view(uuid, text) to anon, authenticated;
