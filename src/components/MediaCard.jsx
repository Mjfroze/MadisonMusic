import { Link } from 'react-router-dom'
import ImageBox from './ImageBox'
import FavoriteButton from './FavoriteButton'

// One tile in the Shows / Venues / My Music grids: an image, a bold title, and up to two lines of text.
// Props: `image`, `title`, `subtitle`, `meta` (the extra text lines).
// Pass `to` (a page path) to make the whole tile a link; leave it out for a plain tile.
// Pass `favorite={{ kind: 'show', id: show.id }}` to put a heart button on the image.
function MediaCard({ to, image, title, subtitle, meta, favorite }) {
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
    // The heart sits NEXT TO the link (not inside it) because a button inside a link is
    // invalid HTML; the CSS positions it over the top-right corner of the image.
    <li className="media-card-wrap">
      {to ? (
        <Link to={to} className="media-card">{content}</Link>
      ) : (
        <div className="media-card">{content}</div>
      )}
      {favorite && (
        <FavoriteButton kind={favorite.kind} id={favorite.id} name={title} className="media-card__fav" />
      )}
    </li>
  )
}

export default MediaCard
