import { useState } from 'react'

// One card at a time, with small previous / next arrows on either side and a dot per card
// underneath (used for the profile's bands and venues when there's more than one). It doesn't
// move by itself. The first card is shown first, so put the "cover" first.
// Props: `cards` (a list of elements, each with a key), `label` (what they are, e.g. "Your bands",
// for screen readers).
function CardCarousel({ cards, label }) {
  const [index, setIndex] = useState(0)
  const count = cards.length
  // `% count` keeps the position valid if the list gets shorter.
  const current = index % count
  const go = (delta) => setIndex((current + delta + count) % count)

  return (
    <div className="card-carousel" role="group" aria-roledescription="carousel" aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}>
      <div className="card-carousel__row">
        <button type="button" className="card-carousel__arrow" onClick={() => go(-1)} aria-label="Previous">‹</button>
        <div className="card-carousel__card" aria-live="polite">
          {cards[current]}
        </div>
        <button type="button" className="card-carousel__arrow" onClick={() => go(1)} aria-label="Next">›</button>
      </div>
      <div className="card-carousel__dots">
        {cards.map((card, i) => (
          <button key={card.key} type="button" className="card-carousel__dot"
            aria-label={`${i + 1} of ${count}`} aria-current={i === current ? 'true' : undefined}
            onClick={() => setIndex(i)} />
        ))}
      </div>
    </div>
  )
}

export default CardCarousel
