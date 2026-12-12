// ---------------------------------------------------------------------------
// useFollows: who an account follows and who follows it, from the `follows` table
// (supabase/user_accounts.sql). There's no Follow button yet; this already reads the lists.
//
// Usage:  const { following, followers, loading } = useFollows(userId)
//   following / followers - lists of { id, username, photo }
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// The accounts for a list of ids: [{ id, username, photo }], in the same order.
async function accountsFor(ids) {
  if (ids.length === 0) return []
  const { data } = await supabase.from('profiles').select('user_id, profile').in('user_id', ids)
  const byId = Object.fromEntries((data ?? []).map((p) => [p.user_id, p.profile ?? {}]))
  return ids.map((id) => ({ id, username: byId[id]?.username || 'Unnamed account', photo: byId[id]?.photo ?? null }))
}

export function useFollows(userId) {
  const [lists, setLists] = useState({ userId: null, following: [], followers: [] })

  useEffect(() => {
    if (!userId) return undefined
    let ignore = false
    Promise.all([
      supabase.from('follows').select('followee_id').eq('follower_id', userId).order('created_at', { ascending: false }),
      supabase.from('follows').select('follower_id').eq('followee_id', userId).order('created_at', { ascending: false }),
    ]).then(async ([followingRes, followersRes]) => {
      // (No follows table yet means supabase/user_accounts.sql hasn't been run: show 0 and 0.)
      const [following, followers] = await Promise.all([
        accountsFor((followingRes.data ?? []).map((f) => f.followee_id)),
        accountsFor((followersRes.data ?? []).map((f) => f.follower_id)),
      ])
      if (!ignore) setLists({ userId, following, followers })
    })
    return () => {
      ignore = true
    }
  }, [userId])

  const ready = lists.userId === userId
  return {
    following: ready ? lists.following : [],
    followers: ready ? lists.followers : [],
    loading: !ready,
  }
}
