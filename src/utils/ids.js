// ---------------------------------------------------------------------------
// ids.js: makes unique ids for things created in the browser (new shows, bands, venues).
// Every item needs an id so other code can tell items apart and look them up.
//
// A real backend (server) would normally assign ids itself. This is a stand-in.
// ---------------------------------------------------------------------------

// makeId('b') returns text like "blq3x9a7f2". Parts of the result:
//   prefix                                    - a letter saying what kind of item it is
//                                               ('s' show, 'b' band, 'v' venue)
//   Date.now().toString(36)                   - the current time in milliseconds, written in
//                                               base 36 (digits and letters) to keep it short
//   Math.random().toString(36).slice(2, 6)    - 4 random base-36 characters (slice(2, 6) skips
//                                               the leading "0." and keeps the next four)
// Using both the time and random characters makes it extremely unlikely that two items
// ever get the same id.
export function makeId(prefix) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}