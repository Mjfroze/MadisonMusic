import { addDays, toKey } from '../utils/dates'

// PLACEHOLDER DATA - replace with real data (API / database) later.
// Show dates are generated relative to today so the demo always has
// upcoming shows. To test the empty states, set SHOWS = [] and/or
// set every band's `liked` to false.

const today = new Date()

export const BANDS = [
  { id: 'b1', name: 'Oscar Cheng', genre: 'Hardcore', liked: false },
  { id: 'b2', name: 'Imagine Dragons', genre: 'Post Punk', liked: true },
  { id: 'b3', name: 'Lady Gaga', genre: 'Pop', liked: false },
  { id: 'b4', name: 'The Beatles', genre: 'British', liked: true },
  { id: 'b5', name: 'AJR', genre: 'Pop', liked: true },
  { id: 'b6', name: 'Cole Nelson', genre: 'Techno pop', liked: false },
  { id: 'b7', name: 'Yolk', genre: 'Punk', liked: true },
]

export const SHOWS = [
  { id: 's1', bandId: 'b1', venue: 'QQ', date: toKey(addDays(today, 1)), price: '$15' },
  { id: 's2', bandId: 'b2', venue: 'Backyard on Bassett', date: toKey(addDays(today, 2)), price: '$20' },
  { id: 's3', bandId: 'b3', venue: 'Leopolds', date: toKey(addDays(today, 3)), price: 'Free' },
  { id: 's4', bandId: 'b4', venue: 'Rigby', date: toKey(addDays(today, 5)), price: '$5' },
  { id: 's5', bandId: 'b6', venue: 'Mouse Trap', date: toKey(addDays(today, 9)), price: '$10' },
  { id: 's6', bandId: 'b5', venue: 'Rigby', date: toKey(addDays(today, 12)), price: 'Price unknown' },
]