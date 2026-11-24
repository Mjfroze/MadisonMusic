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
// ==================================================

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DataContext } from './DataContext'
import { PROFILE } from '../data/placeholderData'
import { supabase } from '../lib/supabase'

const FAVORITES_KEY = 'madisonmusic-favorites'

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

function DataProvider({ children }) {
  const [rawShows, setShows] = useState([])
  const [rawBands, setBands] = useState([])
  const [rawVenues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [favorites, setFavorites] = useState(loadFavorites)
  // There is no login for regular users yet, so the profile is still placeholder data.
  const [profile, setProfile] = useState(PROFILE)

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
      updateProfile: (changes) => setProfile((prev) => ({ ...prev, ...changes })),
    }),
    [shows, bands, venues, profile, loading, refresh, toggleFavorite, favoriteIds],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider
