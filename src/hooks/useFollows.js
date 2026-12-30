// ---------------------------------------------------------------------------
// useFollows: who an account follows and who follows it, from the `follows` table
// (supabase/user_accounts.sql), plus follow() / unfollow() for the logged-in account.
//
// Usage:  const { following, followers, loading, reload } = useFollows(userId)
//   following / followers - lists of { id, username, photo }
//   reload()              - loads the lists again (after following / unfollowing)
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
  // Bumped by reload() to load the lists again.
  const [version, setVersion] = useState(0)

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
  }, [userId, version])

  const ready = lists.userId === userId
  return {
    following: ready ? lists.following : [],
    followers: ready ? lists.followers : [],
    loading: !ready,
    reload: () => setVersion((v) => v + 1),
  }
}

// The logged-in account (`me`) follows / stops following `otherId`. Throws on failure.
export async function follow(me, otherId) {
  const { error } = await supabase.from('follows').insert({ follower_id: me, followee_id: otherId })
  // Already following (the row exists): nothing to do.
  if (error && error.code !== '23505') throw error
}
export async function unfollow(me, otherId) {
  const { error } = await supabase.from('follows').delete().eq('follower_id', me).eq('followee_id', otherId)
  if (error) throw error
}
