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
