import { supabase } from './supabase'

// Deletes a show, band or venue for good. Used by the admin Delete button and when an
// admin approves a removal request.
//   kind - 'show', 'band' or 'venue'
//   id   - the item's id
//
// A band's shows point at the band (band_id), so the database won't delete a band that
// still has shows. Its shows are deleted first. (Shows only store a venue's NAME, so deleting
// a venue leaves its shows in place, with the venue name as plain text.)
export async function deleteItem(kind, id) {
  if (kind === 'band') {
    const { error } = await supabase.from('shows').delete().eq('band_id', id)
    if (error) throw error
  }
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
