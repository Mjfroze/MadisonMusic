// ==================================================
// reviews.js: approving, denying, re-opening and undoing requests. Used by the Admin page,
// the My Requests page (band / venue owners), and by submitRequest when the sender may
// approve their own request (lib/requests.js).
//
// The database decides who may review what (supabase/user_accounts.sql), and records who
// reviewed each request, in what role, and when. Approvals are saved in the one `requests`
// table, so an admin and an owner always see the same status.
// ==================================================

import { supabase } from './supabase'
import { deleteItem } from './admin'
import { bandIdsOf } from '../utils/shows'

// How long the history tabs look back.
export const HISTORY_DAYS = 30

// Loads the requests the logged-in user can see (the database only returns theirs):
// { pending: [oldest first], history: [newest first, last HISTORY_DAYS days] }.
export async function loadRequests() {
  const since = new Date(Date.now() - HISTORY_DAYS * 86400000).toISOString()
  const [pendingRes, historyRes] = await Promise.all([
    supabase.from('requests').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('requests').select('*').neq('status', 'pending')
      .gte('created_at', since).order('created_at', { ascending: false }),
  ])
  const error = pendingRes.error || historyRes.error
  if (error) throw error
  return { pending: pendingRes.data, history: historyRes.data }
}

// The people who sent / reviewed these requests: { [userId]: { username, verified, email } }.
// `email` only comes back for admins (the database hides it from everyone else).
export async function loadPeople(requests) {
  const ids = [...new Set(requests.flatMap((r) => [r.requested_by, r.reviewed_by_id, r.undone_by]).filter(Boolean))]
  if (ids.length === 0) return {}
  const [profilesRes, privateRes] = await Promise.all([
    supabase.from('profiles').select('user_id, profile, email_verified').in('user_id', ids),
    supabase.from('account_private').select('user_id, email').in('user_id', ids),
  ])
  const emails = Object.fromEntries((privateRes.data ?? []).map((p) => [p.user_id, p.email]))
  return Object.fromEntries((profilesRes.data ?? []).map((p) => [p.user_id, {
    username: p.profile?.username || '',
    verified: p.email_verified,
    email: emails[p.user_id] ?? null,
  }]))
}

// Approves a request: makes the change it asks for, then marks it approved.
// Returns the saved request (with who reviewed it). Throws when something goes wrong.
export async function approveRequest(req) {
  await ensurePending(req)
  // Account requests are done in one step by the database: the account becomes an owner.
  if (req.kind === 'account') {
    const { error } = await supabase.rpc('approve_account_request', { request_id: `${req.id}` })
    if (error) throw error
    return fetchRequest(req.id)
  }

  const table = `${req.kind}s` // 'show' -> 'shows', 'band' -> 'bands', 'venue' -> 'venues'
  if (req.action === 'delete') {
    // (Already gone? Then there's nothing to delete; just mark the request done.)
    const { data: exists } = await supabase.from(table).select('id').eq('id', req.target_id).maybeSingle()
    if (exists) await deleteItem(req.kind, req.target_id)
  } else if (req.action === 'remove_band') {
    await removeBandFromShow(req.target_id, req.data.band_id)
  } else if (req.action === 'new') {
    const { error } = await supabase.from(table).insert(req.data)
    if (error) throw error
  } else {
    // .select('id') returns the rows that changed. The database's rules may quietly change
    // nothing (no error!) when someone isn't allowed to, so check.
    // `reason` (an optional note on photo requests) is for the reviewer, not a column to change.
    const changes = { ...req.data }
    delete changes.reason
    const { data, error } = await supabase.from(table).update(changes).eq('id', req.target_id).select('id')
    if (error) throw error
    if (!data?.length) throw new Error(`That ${req.kind} couldn’t be changed. It may have been removed.`)
  }
  return setStatus(req, 'approved')
}

export async function denyRequest(req) {
  await ensurePending(req)
  return setStatus(req, 'denied')
}

// Admins and owners can both review the same request. If someone else already handled it
// while this page was open, stop (instead of doing it twice).
export class AlreadyHandledError extends Error {}
async function ensurePending(req) {
  const current = await fetchRequest(req.id)
  if (current.status !== 'pending') {
    throw new AlreadyHandledError(`Someone already ${current.status} this request.`)
  }
}

// Puts a denied request back in Pending (History's "Re-open" button).
export const reopenRequest = (req) => setStatus(req, 'pending')

// Puts a band back on the show it was removed from (History's "Undo removal" button).
// The database checks the user may (see undo_band_removal in supabase/user_accounts.sql).
export async function undoRemoval(req) {
  const { error } = await supabase.rpc('undo_band_removal', { request_id: `${req.id}` })
  if (error) throw error
  return fetchRequest(req.id)
}

// Takes one band off a show. The next band becomes the headliner if it was the headliner;
// a show with no bands left says "Band unavailable".
export async function removeBandFromShow(showId, bandId) {
  const { data: show, error } = await supabase.from('shows').select('id, band_id, band_ids').eq('id', showId).single()
  if (error) throw error
  const remaining = bandIdsOf(show).filter((id) => id !== bandId)
  const { data, error: updateError } = await supabase.from('shows')
    .update({ band_id: remaining[0] ?? null, band_ids: remaining.length > 1 ? remaining : null })
    .eq('id', showId).select('id')
  if (updateError) throw updateError
  if (!data?.length) throw new Error('You aren’t allowed to change this show.')
}

// Saves a request's status. The database fills in the reviewer and the time.
async function setStatus(req, status) {
  const { data, error } = await supabase.from('requests').update({ status }).eq('id', req.id).select()
  if (error) throw error
  if (!data?.length) throw new Error('You aren’t allowed to review this request.')
  return data[0]
}

async function fetchRequest(id) {
  const { data, error } = await supabase.from('requests').select('*').eq('id', id).single()
  if (error) throw error
  return data
}

// ---------- Which requests belong to whom (for the My Requests page) ----------
// These mirror the database's rules, so the page can sort what it was given.

// Is this request about one of my bands / venues (or their shows)?
export function relatesTo(req, { bandIds, venueIds }) {
  if (req.kind === 'account') return false
  if (venueIds.includes(req.venue_id)) return true
  if (req.kind === 'band') return bandIds.includes(req.band_id)
  if (req.kind === 'show') return (req.removes_band_ids ?? []).some((id) => bandIds.includes(id))
  return false
}

// Which side I'm on for a request about a show: 'venue', 'band', or null.
export function partyFor(req, { bandIds, venueIds }) {
  if (venueIds.includes(req.venue_id)) return 'venue'
  if (req.kind === 'band' && bandIds.includes(req.band_id)) return 'band'
  if ((req.removes_band_ids ?? []).some((id) => bandIds.includes(id))) return 'band'
  return null
}

// Can I undo this band removal? Admins always can. Owners only when it was approved by their
// side (they dropped out / removed the band, or approved it), or by an admin. Never twice, and
// not for a request that was only "matched" (its twin holds the real change).
export function canUndo(req, owned, isAdmin = false) {
  if (req.status !== 'approved' || req.undone_at || req.same_as || !(req.removes_band_ids ?? []).length) return false
  if (isAdmin) return true
  const party = partyFor(req, owned)
  return Boolean(party) && (req.reviewed_as === 'admin' || req.reviewed_as === party)
}

// Can I (a band / venue owner) approve or deny this request? Same rule as the database's
// can_review_request: update & photo requests about my band / venue, every request about a
// show at my venue, and requests that take my band off a show.
export function ownerCanReview(req, { bandIds, venueIds }) {
  if (req.kind === 'band') return ['update', 'photo'].includes(req.action) && bandIds.includes(req.band_id)
  if (req.kind === 'venue') return ['update', 'photo'].includes(req.action) && venueIds.includes(req.venue_id)
  if (req.kind === 'show') {
    return venueIds.includes(req.venue_id)
      || (['update', 'remove_band'].includes(req.action)
        && (req.removes_band_ids ?? []).some((id) => bandIds.includes(id)))
  }
  return false
}
