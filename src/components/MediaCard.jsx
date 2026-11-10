import { Link } from 'react-router-dom'
import ImageBox from './ImageBox'

// One tile in the Shows / Bands / Venues / My Music grids: an image, a bold title, and up to two lines of text.
// Props: `image`, `title`, `subtitle`, `meta` (the extra text lines).
// Pass `to` (a page path) to make the whole tile a link; leave it out for a plain tile.
function MediaCard({ to, image, title, subtitle, meta }) {
  // The inside of the tile, used whether or not it's a link.
  const content = (
    <>
      <ImageBox src={image} alt={title} />
      <span className="media-card__title">{title}</span>
      {/* These only appear if a value was given. */}
      {subtitle && <span className="media-card__line">{subtitle}</span>}
      {meta && <span className="media-card__line">{meta}</span>}
    </>
  )

  return (
    <li>
      {to ? (
        <Link to={to} className="media-card">{content}</Link>
      ) : (
        <div className="media-card">{content}</div>
      )}
    </li>
  )
}

export default MediaCard