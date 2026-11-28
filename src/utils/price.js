// ---------------------------------------------------------------------------
// price.js: tidies the ticket price someone typed so a cost always has a "$".
//
//   '10'                 -> '$10'
//   '10.50'              -> '$10.50'
//   '$ 10'               -> '$10'
//   '10$' or '10 dollars' -> '$10'
//   '5-10'               -> '$5-10'
//   '0' or '$0'          -> 'Free'
//   'free'               -> 'Free'
//   'Donation'           -> 'Donation'   (no number at the start, so it's left as typed)
//   ''                   -> ''           (each form decides what an empty price means)
// ---------------------------------------------------------------------------

export function formatPrice(input) {
  const text = input.trim()

  // "free", "FREE", "0", "$0" and "0.00" all become "Free".
  if (/^free$/i.test(text) || /^\$?\s*0+(\.0+)?$/.test(text)) return 'Free'

  // Already starts with "$": just remove any space after it ("$ 10" -> "$10").
  if (text.startsWith('$')) return `$${text.slice(1).trim()}`

  // Starts with a number: drop a "$" or "dollars" typed after it, then put "$" in front.
  if (/^\d/.test(text)) return `$${text.replace(/\s*(\$|dollars?)$/i, '')}`

  // Anything else (like "Donation" or "Pay what you can") stays as typed.
  return text
}
