// A small price tag: a green "FREE" tag for free shows, otherwise a dark tag with the price
// ("$10"). Nothing at all when a show has no price.
// Props: `price` (text like "$10" or "Free"), `className`.
function PriceTag({ price, className = '' }) {
  const text = price?.trim()
  if (!text) return null
  // "Free", "$0", "0" and "$0.00" all count as free.
  const isFree = /^free$/i.test(text) || /^\$?0+(\.0+)?$/.test(text)
  return (
    <span className={`price-tag ${isFree ? 'price-tag--free' : ''} ${className}`}>
      {isFree ? 'FREE' : text}
    </span>
  )
}

export default PriceTag
