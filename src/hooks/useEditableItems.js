// ==================================================
// useEditableItems: a CUSTOM HOOK used by the Update Info and Add Photos pages.
// Given a kind ('show', 'band' or 'venue') it returns:
//   label   - 'Show', 'Band' or 'Venue' (for headings)
//   items   - the list to choose from
//   nameOf  - turns one item into readable text for the dropdown
//   update  - saves changes: update(id, { field: value })
// ==================================================

import { useData } from '../context/DataContext'

export function useEditableItems(kind) {
  const { shows, bands, venues, updateShow, updateBand, updateVenue } = useData()

  if (kind === 'show') {
    // Shows only store a band id, so look up the band's name to describe the show.
    const bandName = (id) => bands.find((b) => b.id === id)?.name ?? 'Unknown band'
    return {
      label: 'Show',
      items: shows,
      nameOf: (s) => `${bandName(s.bandId)} @ ${s.venue}`,
      update: updateShow,
    }
  }
  if (kind === 'band') {
    return { label: 'Band', items: bands, nameOf: (b) => b.name, update: updateBand }
  }
  return { label: 'Venue', items: venues, nameOf: (v) => v.name, update: updateVenue }
}
