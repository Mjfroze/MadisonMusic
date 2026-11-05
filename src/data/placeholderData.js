// ---------------------------------------------------------------------------
// placeholderData.js: FAKE data so the app has something to display.
// When you build a real backend, this file goes away and the data comes from a server.
//
// Each export below is an ARRAY (a list written with [ ]) of OBJECTS (records written with { }).
// An object is a set of "field: value" pairs, for example { name: 'Yolk', genre: 'Punk' }.
//
// Things to know:
//  - `image: null` means "no image yet", so the app shows a gray "No image available" box.
//  - `id` values are unique labels. Shows point to bands using `bandId`, which must match a band's `id`.
//  - Show dates are built relative to today, so there are always upcoming shows when you test.
//  - To test the "empty" messages: set SHOWS = [] (no upcoming shows), or set every band's
//    `liked` to false (no spotlighted bands).
// ---------------------------------------------------------------------------

// addDays and toKey are helpers from utils/dates.js (explained in that file).
import { addDays, toKey } from '../utils/dates'

// A Date object for the current moment. Used below to make dates like "tomorrow".
const today = new Date()

// ---------------------------------------------------------------------------
// BANDS
//   id          unique label (b1, b2, ...)
//   name        shown everywhere
//   genre       shown under the name on the Bands page
//   liked       true = the user liked it. Liked bands appear in "Spotlighted Bands" on the
//               home screen and in "Saved Bands" on My Music.
//   image       URL of a picture, or null for the gray box
//   description longer text for the band's own page
//   contact     { type: 'Instagram', handle: '@name' }; an empty handle means "none given"
// ---------------------------------------------------------------------------
export const BANDS = [
  { id: 'b1', name: 'Oscar Cheng', genre: 'Hardcore', liked: false, image: null, description: 'Placeholder description for Oscar Cheng.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b2', name: 'Imagine Dragons', genre: 'Post Punk', liked: true, image: null, description: 'Placeholder description for Imagine Dragons.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b3', name: 'Lady Gaga', genre: 'Pop', liked: false, image: null, description: 'Placeholder description for Lady Gaga.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b4', name: 'The Beatles', genre: 'British', liked: true, image: null, description: 'Placeholder description for The Beatles.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b5', name: 'AJR', genre: 'Pop', liked: true, image: null, description: 'Placeholder description for AJR.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b6', name: 'Cole Nelson', genre: 'Techno pop', liked: false, image: null, description: 'Placeholder description for Cole Nelson.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b7', name: 'Yolk', genre: 'Punk', liked: true, image: null, description: 'Placeholder description for Yolk.', contact: { type: 'Instagram', handle: '' } },
  { id: 'b8', name: 'Radiohead', genre: 'Alt rock', liked: false, image: null, description: 'Placeholder description for Radiohead.', contact: { type: 'Instagram', handle: '' } },
]

// ---------------------------------------------------------------------------
// VENUES
//   tags   a list of short descriptions such as ['Cozy', 'Drinks'] (can be empty: [])
//   saved  true = the user saved it. Saved venues appear on My Music.
//   The other fields work the same as for bands.
// ---------------------------------------------------------------------------
export const VENUES = [
  { id: 'v1', name: 'QQ', tags: ['Cozy', 'Food available', 'Moshing'], saved: false, image: null, description: 'Placeholder description for QQ.', contact: { type: 'Instagram', handle: '' } },
  { id: 'v2', name: 'Senjoy', tags: ['Corporate', 'Food available'], saved: false, image: null, description: 'Placeholder description for Senjoy.', contact: { type: 'Instagram', handle: '' } },
  { id: 'v3', name: 'Leopolds', tags: ['Cozy', 'Drinks'], saved: false, image: null, description: 'Placeholder description for Leopolds.', contact: { type: 'Instagram', handle: '' } },
  { id: 'v4', name: 'The Rigby', tags: [], saved: false, image: null, description: 'Placeholder description for The Rigby.', contact: { type: 'Instagram', handle: '' } },
  { id: 'v5', name: 'Mouse Trap', tags: ['Church', 'Moshing'], saved: true, image: null, description: 'Placeholder description for Mouse Trap.', contact: { type: 'Instagram', handle: '' } },
  { id: 'v6', name: 'Backyard on Bassett', tags: ['Cozy'], saved: true, image: null, description: 'Semi-acoustic music coming from Bassett Street. Backyard on Bassett loves you!', contact: { type: 'Instagram', handle: '@BackyardBassett' } },
  { id: 'v7', name: 'The Aquarium', tags: [], saved: true, image: null, description: 'Placeholder description for The Aquarium.', contact: { type: 'Instagram', handle: '' } },
  { id: 'v8', name: 'The Sylvee', tags: [], saved: false, image: null, description: 'Placeholder description for The Sylvee.', contact: { type: 'Instagram', handle: '' } },
]

// ---------------------------------------------------------------------------
// SHOWS
//   bandId  the `id` of the band playing (look it up in BANDS to get the name)
//   venue   the venue's NAME (text), not its id
//   date    "YYYY-MM-DD". toKey(addDays(today, 1)) means "tomorrow", addDays(today, 5) is
//           five days from now, and so on.
//   price   text, such as '$15' or 'Free'
//   description  longer text for the show's own page
//   saved   true = the user saved it (shown on My Music)
// ---------------------------------------------------------------------------
export const SHOWS = [
  { id: 's1', bandId: 'b1', venue: 'QQ', date: toKey(addDays(today, 1)), price: '$15', description: 'Placeholder description for this show.', image: null, saved: true },
  { id: 's2', bandId: 'b2', venue: 'Backyard on Bassett', date: toKey(addDays(today, 2)), price: '$20', description: 'Placeholder description for this show.', image: null, saved: true },
  { id: 's3', bandId: 'b3', venue: 'Leopolds', date: toKey(addDays(today, 3)), price: 'Free', description: 'Placeholder description for this show.', image: null, saved: true },
  { id: 's4', bandId: 'b4', venue: 'The Rigby', date: toKey(addDays(today, 5)), price: '$5', description: 'Placeholder description for this show.', image: null, saved: false },
  { id: 's5', bandId: 'b6', venue: 'Mouse Trap', date: toKey(addDays(today, 9)), price: '$10', description: 'Placeholder description for this show.', image: null, saved: false },
  { id: 's6', bandId: 'b5', venue: 'The Rigby', date: toKey(addDays(today, 12)), price: 'Price unknown', description: 'Placeholder description for this show.', image: null, saved: false },
]

// ---------------------------------------------------------------------------
// PROFILE: the signed-in user. There is no login yet, so this is the only user.
//   band / venue      names of a band they're in / a venue they run. If the name matches an
//                     entry above, the profile shows it as a link to that page.
//   favBand/favVenue  their "Big Two" favorites
//   photo             URL of their picture, or null for the default icon
// ---------------------------------------------------------------------------
export const PROFILE = {
  username: 'Danny Liverson',
  bio: 'Frequent local music advocate in the 53703 Madison Area',
  photo: null,
  band: 'Radiohead',
  venue: 'The Sylvee',
  favBand: 'Yolk',
  favVenue: 'The Aquarium',
}