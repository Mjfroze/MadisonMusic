// ==================================================
// DataProvider: loads the app's shows, bands and venues from Supabase and shares
// them with every component. Components read them with useData().
// Forms don't change this data directly; they send requests (src/lib/requests.js)
// that an admin approves on the Admin page.
// ==================================================

import { useCallback, useEffect, useMemo, useState } from 'react'
import { DataContext } from './DataContext'
import { PROFILE } from '../data/placeholderData'
import { supabase } from '../lib/supabase'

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

function DataProvider({ children }) {
  const [shows, setShows] = useState([])
  const [bands, setBands] = useState([])
  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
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

  const value = useMemo(
    () => ({
      shows,
      bands,
      venues,
      profile,
      loading,
      refresh,
      // updateProfile({ bio: 'Hi' }) keeps the old profile but overwrites the fields given.
      updateProfile: (changes) => setProfile((prev) => ({ ...prev, ...changes })),
    }),
    [shows, bands, venues, profile, loading, refresh],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider
