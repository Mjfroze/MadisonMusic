// ==================================================
// DataProvider: loads the app's shows, bands and venues from Supabase and shares
// them with every component. Components read them with useData().
// Forms don't change this data directly; they send requests (src/lib/requests.js)
// that an admin approves on the Admin page.
//
// ACCOUNTS: people can register and log in (LoginPage.jsx). A logged-in user's profile and
// My Music favorites are saved to their account, in the Supabase `profiles` table (see
// supabase/add_user_profiles.sql), so they follow them to any device.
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
import { showToast } from '../utils/toast'

const FAVORITES_KEY = 'madisonmusic-favorites'
// Holds the Accessibility settings. (Before accounts existed it held the whole profile; a new
// account starts with whatever profile is still left here, see loadAccount.)
// index.html reads the theme from here too, so dark mode doesn't flash white on load.
const PROFILE_KEY = 'madisonmusic-profile'

// The profile before anything is filled in.
//   band / venue      names of a band they're in / a venue they run (links when they match one)
//   favBand/favVenue  their "Big Two" favorites
//   photo             their picture (saved as a small data URL), or null for the default icon
const EMPTY_PROFILE = {
  username: '', bio: '', photo: null, band: '', venue: '', favBand: '', favVenue: '',
  contacts: [], // socials/contacts, like [{ type: 'Instagram', handle: '@name' }]
  favColor: '#d4d4d4', // username banner color (light gray until picked)
  favColor2: '#ededed', // bio box color (an even lighter gray until picked)
}

// Accessibility settings (Edit Profile > Accessibility; applied by hooks/useTheme.js).
// These stay on the device instead of the account.
const EMPTY_SETTINGS = {
  theme: 'light', // 'light', 'dark', or 'system' (match the device's setting)
  reduceMotion: false, // true turns off animations and the automatic photo slideshow
}
const SETTING_KEYS = Object.keys(EMPTY_SETTINGS)

// Copies only the fields listed in `keys` out of `obj`.
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]))
const PROFILE_FIELDS = Object.keys(EMPTY_PROFILE)

// Fetches all three lists at once. It only RETURNS the data; DataProvider stores it.
async function fetchAll() {
  const [showsRes, bandsRes, venuesRes] = await Promise.all([
    // 'bandId:band_id' renames the database column band_id to bandId,
    // the name the rest of the app already uses.
    supabase.from('shows').select('*, bandId:band_id').order('date'),
    supabase.from('bands').select('*').order('name'),
    supabase.from('venues').select('*').order('name'),
  ])
  const error = showsRes.error || bandsRes.error || venuesRes.error
  if (error) console.error('Could not load data from Supabase:', error.message)
  return {
    shows: showsRes.data ?? [],
    bands: bandsRes.data ?? [],
    venues: venuesRes.data ?? [],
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

// Loads a user's account row: { userId, profile, favorites }. A brand-new account has no row
// yet, so one is made, starting with what this browser already had: its hearts, and any profile
// left over from before accounts existed (which is then cleared, so it only moves over once).
async function loadAccount(userId) {
  const { data, error } = await supabase
    .from('profiles').select('profile, favorites').eq('user_id', userId).maybeSingle()
  if (error) {
    console.error('Could not load the profile:', error.message)
    showToast('Couldn’t load your profile. Run supabase/add_user_profiles.sql in Supabase.', 'error')
    return { userId, profile: {}, favorites: null }
  }
  if (data) return { userId, profile: data.profile ?? {}, favorites: data.favorites ?? null }

  const leftover = readLocal(PROFILE_KEY) ?? {}
  const account = { userId, profile: pick(leftover, PROFILE_FIELDS), favorites: loadFavorites() }
  const { error: insertError } = await supabase
    .from('profiles')
    // ignoreDuplicates: if the row was made meanwhile (another tab), leave that one alone.
    .upsert({ user_id: userId, profile: account.profile, favorites: account.favorites },
      { onConflict: 'user_id', ignoreDuplicates: true })
  if (insertError) console.error('Could not create the profile:', insertError.message)
  else writeLocal(PROFILE_KEY, pick(leftover, SETTING_KEYS))
  return account
}

// Saves changed columns ({ profile } and/or { favorites }) to the user's account row.
async function saveAccount(userId, changes) {
  const { error } = await supabase
    .from('profiles')
    .upsert({ user_id: userId, ...changes, updated_at: new Date().toISOString() })
  if (error) {
    console.error('Could not save to the account:', error.message)
    showToast('Couldn’t save to your account. Please try again.', 'error')
  }
}

function DataProvider({ children }) {
  const [rawShows, setShows] = useState([])
  const [rawBands, setBands] = useState([])
  const [rawVenues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  // This browser's own hearts, used while logged out.
  const [localFavorites, setLocalFavorites] = useState(loadFavorites)
  // This device's Accessibility settings.
  const [settings, setSettings] = useState(loadSettings)
  // The login: undefined while checking, null when logged out, an object when logged in.
  const [session, setSession] = useState(undefined)
  // The logged-in user's saved data: { userId, profile, favorites }, or null before it loads.
  const [account, setAccount] = useState(null)

  // Stores freshly loaded lists.
  const applyData = useCallback((data) => {
    setShows(data.shows)
    setBands(data.bands)
    setVenues(data.venues)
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

  // The Admin page calls refresh() after approving a request.
  const refresh = useCallback(() => fetchAll().then(applyData), [applyData])

  // The favorites in use: the account's when logged in, otherwise this browser's.
  const favorites = userId ? (accountReady ? account.favorites : null) : localFavorites
  // ...or, if there are none yet, the database flags.
  const favoriteIds = useMemo(
    () =>
      favorites ?? {
        band: rawBands.filter((b) => b.liked).map((b) => b.id),
        venue: rawVenues.filter((v) => v.saved).map((v) => v.id),
        show: rawShows.filter((s) => s.saved).map((s) => s.id),
      },
    [favorites, rawBands, rawVenues, rawShows],
  )

  // Adds the item if it isn't a favorite yet, removes it if it is.
  const toggleFavorite = useCallback(
    (kind, id) => {
      const current = favoriteIds[kind] ?? []
      const next = {
        ...favoriteIds,
        [kind]: current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
      }
      if (userId) {
        if (!accountReady) return // still loading the account's hearts
        setAccount((prev) => ({ ...prev, favorites: next }))
        saveAccount(userId, { favorites: next })
      } else {
        setLocalFavorites(next)
        writeLocal(FAVORITES_KEY, next)
      }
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
      saveAccount(userId, { profile: nextProfile })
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
    () => rawShows.map((s) => ({ ...s, saved: favoriteIds.show.includes(s.id) })),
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
      updateProfile,
      // The logged-in user (has .email and .id), or null when logged out.
      user: session?.user ?? null,
      // True while we don't yet know who's logged in, or their account is still loading.
      authChecking: session === undefined || (Boolean(userId) && !accountReady),
      signOut,
    }),
    [shows, bands, venues, profile, loading, refresh, toggleFavorite, favoriteIds, updateProfile,
      session, userId, accountReady, signOut],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider
