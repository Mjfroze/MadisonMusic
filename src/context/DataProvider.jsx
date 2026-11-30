// ==================================================
// DataProvider: loads the app's shows, bands and venues from Supabase and shares
// them with every component. Components read them with useData().
// Forms don't change this data directly; they send requests (src/lib/requests.js)
// that an admin approves on the Admin page.
//
// FAVORITES: there is no login for regular users yet, so each browser remembers its own
// favorites in localStorage. Until someone taps a heart for the first time, the
// favorites come from the `liked` (bands) and `saved` (venues, shows) columns in the
// database. The lists handed out below always have `liked` / `saved` filled in from the
// favorites, so the home page, calendar and My Music all follow the hearts.
//
// PROFILE: there is no login for regular users yet either, so the profile is kept the same way,
// in this browser's localStorage. It starts empty; the profile page shows "No username" etc.
// ==================================================

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DataContext } from './DataContext'
import { supabase } from '../lib/supabase'

const FAVORITES_KEY = 'madisonmusic-favorites'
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
  // Accessibility settings (Edit Profile > Accessibility; applied by hooks/useTheme.js)
  theme: 'light', // 'light', 'dark', or 'system' (match the device's setting)
  reduceMotion: false, // true turns off animations and the automatic photo slideshow
}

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

// Reads saved favorites: { band: [ids], venue: [ids], show: [ids] }, or null if none yet.
// try/catch because some browsers (private mode) refuse to use localStorage.
function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveFavorites(favorites) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  } catch {
    // Not saved for next time, but the hearts still work until the page is closed.
  }
}

// Reads the saved profile, filling in any missing fields with blanks.
function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    return raw ? { ...EMPTY_PROFILE, ...JSON.parse(raw) } : EMPTY_PROFILE
  } catch {
    return EMPTY_PROFILE
  }
}

function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // Not saved for next time (private mode, or storage full), but it works until the page is closed.
  }
}

function DataProvider({ children }) {
  const [rawShows, setShows] = useState([])
  const [rawBands, setBands] = useState([])
  const [rawVenues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [favorites, setFavorites] = useState(loadFavorites)
  // The profile saved in this browser (empty the first time).
  const [profile, setProfile] = useState(loadProfile)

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

  // The Admin page calls refresh() after approving a request.
  const refresh = useCallback(() => fetchAll().then(applyData), [applyData])

  // The favorite ids in use right now: this browser's own, or the database flags if none yet.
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
      setFavorites(next)
      saveFavorites(next)
    },
    [favoriteIds],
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
      // updateProfile({ bio: 'Hi' }) keeps the old profile but overwrites the fields given.
      // It's also saved to localStorage so it's still there after a refresh.
      updateProfile: (changes) =>
        setProfile((prev) => {
          const next = { ...prev, ...changes }
          saveProfile(next)
          return next
        }),
    }),
    [shows, bands, venues, profile, loading, refresh, toggleFavorite, favoriteIds],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider
