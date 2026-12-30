// ---------------------------------------------------------------------------
// usePublicProfile: someone else's profile, for viewing it (ProfilePage at /u/<id>).
//
// Usage:  const other = usePublicProfile(userId, version)   (null = not viewing anyone)
//   version - change it to load again (after following, which can reveal more)
//   other.loading      - true until it's loaded
//   other.notFound     - true when there's no such account
//   other.profile      - their username, bio, photo, colors, Big Two, socials
//   other.emailVerified
//   other.favorites    - their My Music ({ show, band, venue, rsvp } lists of ids), or null when
//                        their privacy settings hide it from you (visible_favorites() in
//                        supabase/pending_changes.sql decides, in the database)
// Which bands / venues they run comes from the owners list everyone loads (DataProvider); the
// database already leaves out the ones they keep private from you.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function usePublicProfile(userId, version = 0) {
  const [state, setState] = useState({ userId: null, version: 0 })

  useEffect(() => {
    if (!userId) return undefined
    let ignore = false
    Promise.all([
      supabase.from('profiles').select('user_id, profile, email_verified').eq('user_id', userId).maybeSingle(),
      supabase.rpc('visible_favorites', { account: userId }),
    ]).then(([profileRes, favoritesRes]) => {
      if (ignore) return
      const row = profileRes.data
      setState({
        userId,
        version,
        notFound: !row,
        profile: row?.profile ?? {},
        emailVerified: Boolean(row?.email_verified),
        // (Before pending_changes.sql is run there's no visible_favorites(): treat it as hidden.)
        favorites: favoritesRes.error ? null : favoritesRes.data ?? null,
      })
    })
    return () => {
      ignore = true
    }
  }, [userId, version])

  // (After a reload the old details stay showing until the new ones arrive.)
  const ready = state.userId === userId
  return {
    loading: Boolean(userId) && !ready,
    notFound: ready && state.notFound,
    profile: ready ? state.profile : {},
    emailVerified: ready && state.emailVerified,
    favorites: ready ? state.favorites : null,
  }
}
