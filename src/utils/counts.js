// Shortens a save / RSVP count to fit in its bubble, with at most one decimal:
//   999 -> "999", 1000 -> "1k", 1150 -> "1.1k", 999999 -> "999.9k",
//   1000000 -> "1MM", 1250000 -> "1.2MM".
// It rounds DOWN, so a count never shows as more than it is (999,999 isn't "1000k").
export function formatCount(n) {
  // Whole-number maths (tenths of a thousand / million), so rounding errors can't creep in.
  const short = (size, unit) => `${Math.floor(n / (size / 10)) / 10}${unit}`
  if (n >= 1_000_000) return short(1_000_000, 'MM')
  if (n >= 1_000) return short(1_000, 'k')
  return String(n)
}
