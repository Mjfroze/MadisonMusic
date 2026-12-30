// Search matching for the Community page's search box.
//
// makeMatcher('club') returns a function that scores a piece of text, or null for no match.
// Lower scores are better matches:
//   0  the text starts with what was typed          ("Bug" -> "Bug Club")
//   1  a word in the text starts with it            ("Club" -> "Bug Club")
//   2  it appears anywhere in the text              ("lub" -> "Bug Club")
// Typing several words finds text with every word, in any order ("club bug" -> "Bug Club").
// "*" matches any run of letters and "?" any one letter ("b*b" finds "Bob" and "Bug Club").
// Capitals and accents are ignored.

const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const escape = (text) => text.replace(/[.+^${}()|[\]\\]/g, '\\$&')

export function makeMatcher(query) {
  const words = fold(query).trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return null
  // Each word as a pattern; "*" and "?" become wildcards.
  const patterns = words.map((w) => new RegExp(escape(w).replace(/\*/g, '.*').replace(/\?/g, '.')))
  const whole = new RegExp(`^${escape(words.join(' ')).replace(/\*/g, '.*').replace(/\?/g, '.')}`)
  const wordStart = new RegExp(`(^|[^a-z0-9])${escape(words[0]).replace(/\*/g, '.*').replace(/\?/g, '.')}`)

  return (text) => {
    const t = fold(text ?? '')
    if (!patterns.every((p) => p.test(t))) return null
    if (whole.test(t)) return 0
    if (wordStart.test(t)) return 1
    return 2
  }
}
