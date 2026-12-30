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
