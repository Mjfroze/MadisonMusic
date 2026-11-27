// ==================================================
// useEditableItems: a CUSTOM HOOK used by the Update Info and Add Photos pages.
// Given a kind ('show', 'band' or 'venue') it returns:
//   label   - 'Show', 'Band' or 'Venue' (for headings)
//   items   - the list to choose from
//   nameOf  - turns one item into readable text for the dropdown (shows include their date)
// ==================================================

import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'
import { bandNamesOf } from '../utils/shows'

export function useEditableItems(kind) {
  const { shows, bands, venues } = useData()

  if (kind === 'show') {
    return {
      label: 'Show',
      items: shows, nameOf: (s) => `${bandNamesOf(s, bands)} @ ${s.venue} (${formatShortDate(s.date)})`,
    }
  }
  if (kind === 'band') return { label: 'Band', items: bands, nameOf: (b) => b.name }
  return { label: 'Venue', items: venues, nameOf: (v) => v.name }
}
