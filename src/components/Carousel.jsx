import { useEffect, useState } from 'react'
import { PLACEHOLDER_PHOTOS } from '../utils/photos'
import { prefersReducedMotion } from '../hooks/useTheme'

// A photo slideshow. It moves to the next photo every few seconds, and also has
// previous/next arrows, dots to jump to a photo, and works with the Left/Right arrow keys.
// It pauses while the mouse is over it or a button inside it is focused, and the pause button
// in the corner stops it for good (moving content must have a way to stop it, for people who
// find it distracting or need more time). With reduced motion on, it starts stopped.
// When `photos` is empty it shows `fallbackPhoto` if one is given (for a show: its venue's cover
// photo), otherwise the placeholder photos. Either way a small badge says there are no photos yet.
//
// Props:
//   photos    - list of image addresses (cover first)
//   alt       - what the photos are of, e.g. the band name (for screen readers)
//   className - extra CSS classes that set the size (carousel--hero, carousel--stage)
//   interval  - milliseconds between automatic slides
//   fallbackPhoto - optional photo to show when `photos` is empty (a show's venue photo)
//
// To start again from the first photo when the item changes, give it a `key`:
//   <Carousel key={band.id} photos={...} />
function Carousel({ photos, alt, className = '', interval = 5000, fallbackPhoto = null }) {
  const noPhotos = photos.length === 0
  const usingVenuePhoto = noPhotos && Boolean(fallbackPhoto)
  const usingPlaceholders = noPhotos && !usingVenuePhoto
  const slides = usingVenuePhoto ? [fallbackPhoto] : usingPlaceholders ? PLACEHOLDER_PHOTOS : photos
  const count = slides.length

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false) // hovering / focused: a short break
  // Stopped with the pause button (or from the start, when the user asked for reduced motion).
  const [stopped, setStopped] = useState(prefersReducedMotion)
  // `% count` keeps the position valid even if the list of photos gets shorter.
  const current = index % count

  // Step forward (+1) or back (-1), wrapping around at both ends.
  const go = (delta) => setIndex((i) => ((i % count) + delta + count) % count)

  // Automatic sliding. Skipped when paused, stopped, or when there is only one photo.
  // The cleanup stops the timer.
  useEffect(() => {
    if (paused || stopped || count < 2) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), interval)
    return () => clearInterval(timer)
  }, [paused, stopped, count, interval])

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key === 'ArrowRight') go(1)
  }

  return (
    <section
      className={`carousel ${className}`}
      aria-roledescription="carousel"
      aria-label={`Photos of ${alt}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      // Only un-pause when focus leaves the whole carousel, not when it moves between its buttons.
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      onKeyDown={onKeyDown}
    >
      {/* All slides sit side by side in one long row; sliding the row left shows the next one. */}
      <div className="carousel__track" style={{ transform: `translateX(-${current * 100}%)` }}>
        {slides.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="carousel__slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== current}
          >
            {/* A blurred, darkened copy of the photo fills any empty space around it,
                so the whole width is used without cropping the real photo. */}
            <div className="carousel__backdrop" style={{ backgroundImage: `url("${src}")` }} />
            <img
              className="carousel__img"
              src={src}
              alt={usingPlaceholders ? 'Placeholder photo'
                : usingVenuePhoto ? `Photo of the venue for ${alt}` : `${alt}, photo ${i + 1}`}
            />
          </div>
        ))}
      </div>

      {usingPlaceholders && <span className="carousel__badge">No photos yet · placeholder</span>}
      {usingVenuePhoto && (
        <span className="carousel__badge">No photos yet · photo from venue being shown</span>
      )}

      {count > 1 && (
        <>
          {/* Announced to screen readers only when the user moves the photos themselves;
              while it slides on its own, announcing every few seconds would be noise. */}
          <span className="carousel__count" aria-live={stopped ? 'polite' : 'off'}>{current + 1} / {count}</span>
          <button type="button" className="carousel__pause" onClick={() => setStopped((s) => !s)}
            aria-label={stopped ? 'Play slideshow' : 'Pause slideshow'}>
            {stopped ? (
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" /></svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" /></svg>
            )}
          </button>
          <button type="button" className="carousel__arrow carousel__arrow--prev"
            onClick={() => go(-1)} aria-label="Previous photo">‹</button>
          <button type="button" className="carousel__arrow carousel__arrow--next"
            onClick={() => go(1)} aria-label="Next photo">›</button>
          <div className="carousel__dots">
            {slides.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                className="carousel__dot"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === current}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default Carousel
