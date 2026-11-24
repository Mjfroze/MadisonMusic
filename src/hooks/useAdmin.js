// ==================================================
// useAdmin: a CUSTOM HOOK that reports who is logged in and whether they are an admin.
//   session  - undefined while checking, null when logged out, an object when logged in
//   isAdmin  - true only for accounts listed in the Supabase `admins` table
//   checking - true until both answers are known
// ==================================================

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useAdmin() {
  const [session, setSession] = useState(undefined)
  // Remembers which user we checked, so a different login is never mistaken for an admin.
  const [adminCheck, setAdminCheck] = useState({ userId: null, isAdmin: false })

  // Follow logins and logouts.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // When someone logs in, ask the database whether they are an admin.
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let ignore = false
    supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!ignore) setAdminCheck({ userId, isAdmin: Boolean(data) })
      })
    return () => {
      ignore = true
    }
  }, [userId])

  const checked = adminCheck.userId === userId
  return {
    session,
    isAdmin: Boolean(userId) && checked && adminCheck.isAdmin,
    checking: session === undefined || (Boolean(userId) && !checked),
  }
}
