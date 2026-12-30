// ==================================================
// DataProvider: loads the app's shows, bands and venues from Supabase and shares
// them with every component. Components read them with useData().
// Forms don't change this data directly; they send requests (src/lib/requests.js)
// that an admin (or the band's / venue's owner) approves.
//
// ACCOUNTS: people can register and log in (LoginPage.jsx). The database tables are set up by
// supabase/user_accounts.sql:
//   profiles         - the public profile (username, bio, photo, colors...) + "email verified"
//   account_private  - the account's My Music favorites (and email), only for them and admins
//   owners           - which accounts own which band / venue. An account becomes an owner when
//                      an admin approves its "account" request (sent from the Profile page).
//
// FAVORITES when logged out: each browser remembers its own in localStorage. Until someone
// taps a heart for the first time, the favorites come from the `liked` (bands) and `saved`
// (venues, shows) columns in the database. The lists handed out below always have `liked` /
// `saved` filled in from the favorites, so the home page, calendar and My Music all follow the hearts.
//
// PROFILE: only shown when logged in (the Profile page asks to log in otherwise).
// The Accessibility settings (theme, reduceMotion) are the exception: they belong to the
// DEVICE, not the account, so they're kept in localStorage and work while logged out too.
// ==================================================

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DataContext } from './DataContext'
import { supabase } from '../lib/supabase'
import { setDataRefresher } from '../lib/requests'
import { showToast } from '../utils/toast'
import { splitDateTime } from '../utils/dates'
import { NO_VENUE } from '../utils/shows'
import { ownedIdsOf } from '../utils/owners'

const FAVORITES_KEY = 'madisonmusic-favorites'
// Holds the Accessibility settings. (Before accounts existed it held the whole profile; an
// account with an empty profile starts with whatever is still left here, see loadAccount.)
// index.html reads the theme from here too, so dark mode doesn't flash white on load.
const PROFILE_KEY = 'madisonmusic-profile'

// The profile before anything is filled in. (The band / venue an account runs isn't part of
// it: that comes from the `owners` table, once an admin approves.)
//   favBand/favVenue  their "Big Two" favorites
//   photo             their picture (saved as a small data URL), or null for the default icon
const EMPTY_PROFILE = {
  username: '', bio: '', photo: null, favBand: '', favVenue: '',
  contacts: [], // socials/contacts, like [{ type: 'Instagram', handle: '@name' }]
  favColor: '#d4d4d4', // username banner color (light gray until picked)
  favColor2: '#ededed', // bio box color (an even lighter gray until picked)
}

// Accessibility settings (Settings > Accessibility, the gear on the Profile page; applied by hooks/useTheme.js).
// These stay on the device instead of the account.
const EMPTY_SETTINGS = {
  theme: 'light', // 'light', 'dark', or 'system' (match the device's setting)
  reduceMotion: false, // true turns off animations and the automatic photo slideshow
}
const SETTING_KEYS = Object.keys(EMPTY_SETTINGS)

// Copies only the fields listed in `keys` out of `obj`.
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]))
const PROFILE_FIELDS = Object.keys(EMPTY_PROFILE)

// Fetches the lists at once. It only RETURNS the data; DataProvider stores it.
async function fetchAll() {
  let [showsRes, bandsRes, venuesRes, ownersRes, countsRes, trendingRes] = await Promise.all([
    // 'bandId:band_id' renames the database column band_id to bandId,
    // the name the rest of the app already uses.
    supabase.from('shows').select('*, bandId:band_id').order('date'),
    supabase.from('bands').select('*').order('name'),
    supabase.from('venues').select('*').order('name'),
    // is_primary (the starred band / venue) comes from part 7 of supabase/pending_changes.sql.
    supabase.from('owners').select('user_id, band_id, venue_id, is_primary, created_at'),
    // How many accounts saved / RSVP'd to each show, band and venue (part 5 of
    // supabase/pending_changes.sql). Hidden counts come back empty.
    supabase.rpc('item_counts'),
    // Which shows / bands / venues are trending this week (part 6 of pending_changes.sql).
    supabase.rpc('trending_items'),
  ])
  // Before part 7 is run there's no is_primary column: load the owners without it.
  if (ownersRes.error) ownersRes = await supabase.from('owners').select('user_id, band_id, venue_id')
  const error = showsRes.error || bandsRes.error || venuesRes.error
  if (error) console.error('Could not load data from Supabase:', error.message)
  // (No owners table yet means supabase/user_accounts.sql hasn't been run: nobody owns anything.)
  if (ownersRes.error) console.error('Could not load band/venue owners:', ownersRes.error.message)
  return {
    // A show's saved date can carry its time ("2026-12-20T19:30"). Split it, so `date` is the day
    // everywhere (as before), `time` is "19:30" or null, and `dateTime` is what's saved.
    // A show whose new venue isn't approved yet has no venue name: it says "Venue unannounced".
    shows: (showsRes.data ?? []).map((s) => ({ ...s, venue: s.venue || NO_VENUE, dateTime: s.date, ...splitDateTime(s.date) })),
    bands: bandsRes.data ?? [],
    venues: venuesRes.data ?? [],
    owners: ownersRes.data ?? [],
    // { 'show:<id>': { saves, rsvps }, ... }, or null if the counts aren't set up yet (then no
    // counts are shown anywhere).
    // 'show:<id>' for every trending item (none until the SQL is run).
    trending: new Set(trendingRes.error ? [] : (trendingRes.data ?? []).map((r) => `${r.kind}:${r.item_id}`)),
    counts: countsRes.error ? null : Object.fromEntries((countsRes.data ?? [])
      .map((c) => [`${c.kind}:${c.item_id}`, { saves: c.saves, rsvps: c.rsvps }])),
  }
}

// Reads something saved as JSON in localStorage, or null if there's nothing.
// try/catch because some browsers (private mode) refuse to use localStorage.
function readLocal(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Not saved for next time (private mode, or storage full), but it works until the page is closed.
  }
}

// This browser's favorites: { band: [ids], venue: [ids], show: [ids] }, or null if none yet.
const loadFavorites = () => readLocal(FAVORITES_KEY)

// This device's Accessibility settings, filling in any missing ones with the defaults.
const loadSettings = () => ({ ...EMPTY_SETTINGS, ...pick(readLocal(PROFILE_KEY) ?? {}, SETTING_KEYS) })

// Loads a user's account: { userId, profile, emailVerified, privacy, favorites, claims }.
//   privacy - their Settings > Privacy choices (see updatePrivacy below)
//   claims - their account requests still waiting for an admin (asking to own a band / venue)
// The database makes the rows when someone signs up. A brand-new account starts with what this
// browser already had: its hearts, and any profile left over from before accounts existed
// (which is then cleared, so it only moves over once).
async function loadAccount(userId) {
  const [profileRes, privateRes, claimsRes] = await Promise.all([
    // '*' rather than naming the columns, so the page still loads before the `privacy` column
    // exists (it's added by supabase/pending_changes.sql).
    supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('account_private').select('favorites').eq('user_id', userId).maybeSingle(),
    supabase.from('requests').select('id, band_id, venue_id, created_at')
      .eq('kind', 'account').eq('requested_by', userId).eq('status', 'pending'),
  ])
  const error = profileRes.error || privateRes.error
  if (error || !profileRes.data) {
    console.error('Could not load the profile:', error?.message ?? 'no profile row')
    showToast('Couldn’t load your profile. Run supabase/user_accounts.sql in Supabase.', 'error')
    return { userId, profile: {}, emailVerified: false, privacy: {}, favorites: null, claims: [] }
  }

  const account = {
    userId,
    profile: profileRes.data.profile ?? {},
    emailVerified: profileRes.data.email_verified,
    privacy: profileRes.data.privacy ?? {},
    favorites: privateRes.data?.favorites ?? null,
    claims: claimsRes.data ?? [],
  }

  // A new account: bring over this browser's leftover profile and hearts.
  const leftover = pick(readLocal(PROFILE_KEY) ?? {}, PROFILE_FIELDS)
  if (Object.keys(account.profile).length === 0 && Object.keys(leftover).length > 0) {
    account.profile = leftover
    const { error: saveError } = await supabase.from('profiles').update({ profile: leftover }).eq('user_id', userId)
    if (!saveError) writeLocal(PROFILE_KEY, pick(readLocal(PROFILE_KEY) ?? {}, SETTING_KEYS))
  }
  if (account.favorites === null && loadFavorites()) {
    account.favorites = loadFavorites()
    await supabase.from('account_private').update({ favorites: account.favorites }).eq('user_id', userId)
  }
  return account
}

// Saves the profile, or the favorites, to the user's account.
async function saveToAccount(table, userId, changes) {
  const { error } = await supabase.from(table).update(changes).eq('user_id', userId)
  if (error) {
    console.error('Could not save to the account:', error.message)
    showToast('Couldn’t save to your account. Please try again.', 'error')
  }
}

function DataProvider({ children }) {
  const [rawShows, setShows] = useState([])
  const [rawBands, setBands] = useState([])
  const [rawVenues, setVenues] = useState([])
  const [owners, setOwners] = useState([])
  // Save / RSVP counts (see fetchAll), or null when they aren't available.
  const [counts, setCounts] = useState(null)
  const [trending, setTrending] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  // This browser's own hearts, used while logged out.
  // This device's Accessibility settings.
  const [settings, setSettings] = useState(loadSettings)
  // The login: undefined while checking, null when logged out, an object when logged in.
  const [session, setSession] = useState(undefined)
  // The logged-in user's saved data (see loadAccount), or null before it loads.
  const [account, setAccount] = useState(null)

  // Stores freshly loaded lists.
  const applyData = useCallback((data) => {
    setShows(data.shows)
    setBands(data.bands)
    setVenues(data.venues)
    setOwners(data.owners)
    setCounts(data.counts)
    setTrending(data.trending)
    setLoading(false)
  }, [])

  // Load once when the site opens. `ignore` stops a late reply from being stored
  // after this component has gone away.
  useEffect(() => {
    let ignore = false
    fetchAll().then((data) => {
      if (!ignore) applyData(data)
    })
    return () => {
      ignore = true
    }
  }, [applyData])

  // Follow logins and logouts.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession))
    return () => data.subscription.unsubscribe()
  }, [])

  // When someone logs in, load their account's profile and favorites.
  const userId = session?.user.id ?? null
  useEffect(() => {
    if (!userId) return undefined
    let ignore = false
    loadAccount(userId).then((loaded) => {
      if (!ignore) setAccount(loaded)
    })
    return () => {
      ignore = true
    }
  }, [userId])
  // True once the logged-in user's own data has arrived (never someone else's from before).
  const accountReady = Boolean(userId) && account?.userId === userId

  // refresh() reloads the lists (after a request is approved, for example). It also reloads
  // the account, so new ownerships and claims show up.
  const refresh = useCallback(async () => {
    const [data, loaded] = await Promise.all([fetchAll(), userId ? loadAccount(userId) : null])
    applyData(data)
    if (loaded) setAccount(loaded)
  }, [applyData, userId])
  // Requests approved on the spot (lib/requests.js) reload the lists through this.
  useEffect(() => {
    setDataRefresher(refresh)
    return () => setDataRefresher(null)
  }, [refresh])

  // The favorites in use: the account's. Saving is only for logged-in accounts, so logged out
  // there are none (and the hearts aren't shown at all; see FavoriteButton).
  const favorites = userId && accountReady ? account.favorites : null
  // ...or, for an account with none yet, the database flags.
  const favoriteIds = useMemo(
    () =>
      !userId ? { band: [], venue: [], show: [], rsvp: [] }
        : favorites
          // `rsvp` (the shows they RSVP'd to) is newer than the hearts, so older accounts lack it.
          ? { band: [], venue: [], show: [], ...favorites, rsvp: favorites.rsvp ?? [] }
          : {
            band: rawBands.filter((b) => b.liked).map((b) => b.id),
            venue: rawVenues.filter((v) => v.saved).map((v) => v.id),
            show: rawShows.filter((s) => s.saved).map((s) => s.id),
            rsvp: [],
          },
    [userId, favorites, rawBands, rawVenues, rawShows],
  )

  // Adds the item if it isn't a favorite yet, removes it if it is.
  // kind: 'show' | 'band' | 'venue' (the hearts) or 'rsvp' (a show's RSVP).
  const toggleFavorite = useCallback(
    (kind, id) => {
      const current = favoriteIds[kind] ?? []
      const adding = !current.includes(id)
      const next = {
        ...favoriteIds,
        [kind]: adding ? [...current, id] : current.filter((x) => x !== id),
      }
      // Only logged-in accounts can save (and only once their hearts have loaded).
      if (!userId || !accountReady) return
      setAccount((prev) => ({ ...prev, favorites: next }))
      saveToAccount('account_private', userId, { favorites: next })
      // Move the count by one straight away (the database adds it up again on the next load).
      setCounts((prev) => {
        if (!prev) return prev
        const key = kind === 'rsvp' ? `show:${id}` : `${kind}:${id}`
        const field = kind === 'rsvp' ? 'rsvps' : 'saves'
        const entry = prev[key] ?? { saves: 0, rsvps: 0 }
        if (entry[field] === null) return prev // hidden
        return { ...prev, [key]: { ...entry, [field]: Math.max(0, entry[field] + (adding ? 1 : -1)) } }
      })
    },
    [favoriteIds, userId, accountReady],
  )

  // updateProfile({ bio: 'Hi' }) keeps the old profile but overwrites the fields given.
  // Accessibility settings are saved on this device; everything else to the account.
  const updateProfile = useCallback(
    (changes) => {
      const settingChanges = pick(changes, SETTING_KEYS)
      if (Object.keys(settingChanges).length > 0) {
        setSettings((prev) => ({ ...prev, ...settingChanges }))
        writeLocal(PROFILE_KEY, { ...readLocal(PROFILE_KEY), ...settingChanges })
      }
      const profileChanges = pick(changes, PROFILE_FIELDS)
      if (Object.keys(profileChanges).length === 0 || !accountReady) return
      const nextProfile = { ...account.profile, ...profileChanges }
      setAccount((prev) => ({ ...prev, profile: nextProfile }))
      saveToAccount('profiles', userId, { profile: nextProfile, updated_at: new Date().toISOString() })
    },
    [account, accountReady, userId],
  )

  // Saves Settings > Privacy (the whole choices object) to the account. It shows the change
  // right away, and puts the old choices back if the save fails. Returns true if it saved.
  const updatePrivacy = useCallback(
    async (next) => {
      if (!accountReady) return false
      const before = account.privacy
      setAccount((prev) => ({ ...prev, privacy: next }))
      const { error } = await supabase.from('profiles').update({ privacy: next }).eq('user_id', userId)
      if (error) {
        console.error('Could not save privacy:', error.message)
        setAccount((prev) => ({ ...prev, privacy: before }))
        showToast(/privacy|column|schema cache/i.test(error.message)
          ? 'Privacy isn’t set up yet (run supabase/pending_changes.sql in Supabase).'
          : 'Couldn’t save your privacy settings. Please try again.', 'error')
        return false
      }
      return true
    },
    [account, accountReady, userId],
  )

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    showToast(error ? `Couldn’t log out: ${error.message}` : 'Logged out', error ? 'error' : '')
  }, [])

  // The profile pages show: the account's (blank until it loads) plus this device's settings.
  const profile = useMemo(
    () => ({ ...EMPTY_PROFILE, ...(accountReady ? account.profile : {}), ...settings }),
    [account, accountReady, settings],
  )

  // The bands and venues this account owns (ids), from the owners table: the starred (primary)
  // one first, then oldest first.
  const ownedBandIds = useMemo(() => ownedIdsOf(owners, userId, 'band_id'), [owners, userId])
  const ownedVenueIds = useMemo(() => ownedIdsOf(owners, userId, 'venue_id'), [owners, userId])
  // The starred band / venue's id, or null when none is starred.
  const primaryBandId = owners.find((o) => o.user_id === userId && o.band_id && o.is_primary)?.band_id ?? null
  const primaryVenueId = owners.find((o) => o.user_id === userId && o.venue_id && o.is_primary)?.venue_id ?? null

  // Copies of the lists with `liked` / `saved` set from the favorites.
  const bands = useMemo(
    () => rawBands.map((b) => ({ ...b, liked: favoriteIds.band.includes(b.id) })),
    [rawBands, favoriteIds],
  )
  const venues = useMemo(
    () => rawVenues.map((v) => ({ ...v, saved: favoriteIds.venue.includes(v.id) })),
    [rawVenues, favoriteIds],
  )
  const shows = useMemo(
    () => rawShows.map((s) => ({ ...s, saved: favoriteIds.show.includes(s.id), rsvp: favoriteIds.rsvp.includes(s.id) })),
    [rawShows, favoriteIds],
  )

  const value = useMemo(
    () => ({
      shows,
      bands,
      venues,
      profile,
      loading,
      refresh,
      toggleFavorite,
      isFavorite: (kind, id) => (favoriteIds[kind] ?? []).includes(id),
      // An item's counts: { saves, rsvps } (null = hidden by the show / band / venue), or null
      // when counts aren't available at all. `item` is the show / band / venue object.
      countsFor: (kind, item) => {
        if (!counts || !item) return null
        const entry = counts[`${kind}:${item.id}`] ?? { saves: 0, rsvps: 0 }
        return {
          saves: item.hide_saves ? null : entry.saves,
          rsvps: kind !== 'show' || item.hide_rsvps ? null : entry.rsvps,
        }
      },
      // True when the show / band / venue gets the gold "Trending" tag.
      isTrending: (kind, id) => trending.has(`${kind}:${id}`),
      updateProfile,
      // The logged-in user (has .email and .id), or null when logged out.
      user: session?.user ?? null,
      // True while we don't yet know who's logged in, or their account is still loading.
      authChecking: session === undefined || (Boolean(userId) && !accountReady),
      // false shows the gray "Unverified" tag (see supabase/user_accounts.sql).
      emailVerified: accountReady ? account.emailVerified : false,
      // Settings > Privacy choices, and the function that saves them.
      privacy: accountReady ? account.privacy ?? {} : {},
      updatePrivacy,
      // Their account requests still waiting for an admin.
      pendingClaims: accountReady ? account.claims : [],
      // Every ownership (public), and the logged-in account's own.
      owners,
      ownedBandIds,
      ownedVenueIds,
      primaryBandId,
      primaryVenueId,
      signOut,
    }),
    [shows, bands, venues, profile, loading, refresh, toggleFavorite, favoriteIds, counts, trending, updateProfile,
      session, userId, accountReady, account, owners, ownedBandIds, ownedVenueIds, primaryBandId, primaryVenueId, signOut, updatePrivacy],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider
