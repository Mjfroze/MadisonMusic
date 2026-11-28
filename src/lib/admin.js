import { supabase } from './supabase'

// Deletes a show, band or venue for good. Used by the admin Delete button and when an
// admin approves a removal request.
//   kind - 'show', 'band' or 'venue'
//   id   - the item's id
//
// Deleting a band KEEPS its shows: the band is taken off each show first (see
// removeBandFromShows). A show left with no bands says "Band unavailable". (Shows only store a
// venue's NAME, so deleting a venue leaves its shows in place, with the venue name as plain text.)
export async function deleteItem(kind, id) {
  if (kind === 'band') await removeBandFromShows(id)
  // .select('id') returns the rows that were actually deleted. If the database's security
  // rules don't allow deleting, Supabase reports NO error but deletes nothing, so check.
  const { data, error } = await supabase.from(`${kind}s`).delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) {
    throw new Error(
      'Nothing was deleted. The database may not allow admins to delete yet: run '
      + 'supabase/allow_removals.sql in the Supabase SQL Editor.',
    )
  }
}

// Takes a band off every show it plays. The database won't delete a band while a show's
// band_id still points at it, so this runs before the band is deleted.
//   band_ids - the band is removed from the list
//   band_id  - if it was the headliner, the next band on the show takes its place, or the
//              show is left with no band (needs supabase/keep_shows_when_band_deleted.sql)
async function removeBandFromShows(bandId) {
  const { data: shows, error } = await supabase.from('shows').select('id, band_id, band_ids')
  if (error) throw error
  const affected = shows.filter(
    (s) => s.band_id === bandId || (Array.isArray(s.band_ids) && s.band_ids.includes(bandId)),
  )
  for (const show of affected) {
    const remaining = (Array.isArray(show.band_ids) ? show.band_ids : [show.band_id])
      .filter((id) => id && id !== bandId)
    const changes = { band_ids: remaining.length > 1 ? remaining : null }
    if (show.band_id === bandId) changes.band_id = remaining[0] ?? null
    const { error: updateError } = await supabase.from('shows').update(changes).eq('id', show.id)
    if (updateError) {
      throw new Error(
        `Couldn’t take the band off its shows (${updateError.message}). If this mentions `
        + '"null value" or "not-null", run supabase/keep_shows_when_band_deleted.sql in the '
        + 'Supabase SQL Editor.',
      )
    }
  }
}
