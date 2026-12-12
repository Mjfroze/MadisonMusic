// ---------------------------------------------------------------------------
// dates.js: small helper functions for working with dates.
//
// Why "keys"? JavaScript Date objects are awkward to store and compare. So throughout the
// app a date is kept as plain text in the form "YYYY-MM-DD" (a "date key"), like "2026-11-05".
// This text format has a handy property: sorting the text alphabetically ALSO sorts the
// dates in time order, and comparing with < and > works. That is why other files can write
// things like `show.date >= todayKey`.
// ---------------------------------------------------------------------------

// toKey: Date object -> "YYYY-MM-DD".   Example: toKey(new Date()) -> "2026-11-05"
export function toKey(date) {
  const y = date.getFullYear()
  // JavaScript numbers months from 0 (January = 0, December = 11), so add 1 to get the usual number.
  // String(...) turns the number into text, and padStart(2, '0') pads on the left with "0"
  // until the text is 2 characters long: "5" becomes "05", "11" stays "11".
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0') // getDate() = day of the month (1-31)
  // Backticks with ${...} put the values into one piece of text.
  return `${y}-${m}-${d}`
}

// fromKey: "YYYY-MM-DD" -> Date object. This is the reverse of toKey.
export function fromKey(key) {
  // key.split('-') cuts "2026-11-05" into ["2026", "11", "05"].
  // .map(Number) turns each piece of text into a real number: [2026, 11, 5].
  // The [y, m, d] on the left unpacks those three numbers into three variables.
  const [y, m, d] = key.split('-').map(Number)
  // new Date(year, month, day). Subtract 1 from the month because JavaScript months start at 0.
  return new Date(y, m - 1, d)
}

// addDays: returns the date that is `days` later than `date`. Use a negative number to go back.
//   addDays(today, 1) is tomorrow; addDays(today, -7) is a week ago.
export function addDays(date, days) {
  // Make a copy first. setDate() would otherwise change the original date, surprising
  // whoever passed it in.
  const copy = new Date(date)
  // setDate understands overflow: day 32 of October becomes November 1, and so on.
  copy.setDate(copy.getDate() + days)
  return copy
}

// formatShortDate: "2026-11-05" -> "11/5/2026". The one date style used across the site:
// month/day/four-digit year, with no leading zeros ("11/5", not "11/05").
export function formatShortDate(key) {
  const d = fromKey(key)
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`
}

// formatDayDate: "2026-11-05" -> "Thursday, 11/5/2026", the same date style with the weekday
// in front, for a show's own page and the Shows page.
export function formatDayDate(key) {
  const weekday = fromKey(key).toLocaleDateString('en-US', { weekday: 'long' })
  return `${weekday}, ${formatShortDate(key)}`
}

// formatLongDate: "2026-11-05" -> "Thursday, November 5, 2026". Only used for screen readers
// (it reads more naturally aloud); what people see uses formatShortDate / formatDayDate.
// toLocaleDateString builds the text for us; the options say which parts to include.
export function formatLongDate(key) {
  return fromKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// ---------- Show times ----------
// A show's `date` can carry its time too: "2026-11-05T19:30" (24-hour clock), or just
// "2026-11-05" when no time is set. DataProvider splits it up, so every show has:
//   date      "2026-11-05"        (the day: compare and group by this, as before)
//   time      "19:30" or null
//   dateTime  "2026-11-05T19:30"  (what's saved)

// splitDateTime("2026-11-05T19:30") -> { date: "2026-11-05", time: "19:30" }
export function splitDateTime(value) {
  const [date = '', time = ''] = (value ?? '').split('T')
  return { date, time: time.slice(0, 5) || null }
}

// joinDateTime("2026-11-05", "19:30") -> "2026-11-05T19:30"; with no time, just the day.
export function joinDateTime(date, time) {
  return time ? `${date}T${time}` : date
}

// formatTime("19:30") -> "7:30 PM"; formatTime("09:05") -> "9:05 AM".
export function formatTime(time) {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

// The show's day with its time when it has one: "Thursday, 11/5/2026 · 7:30 PM".
export function formatDayDateTime(date, time) {
  return time ? `${formatDayDate(date)} · ${formatTime(time)}` : formatDayDate(date)
}
