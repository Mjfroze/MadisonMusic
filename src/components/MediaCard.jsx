import { Link } from 'react-router-dom'
import ImageBox from './ImageBox'
import FavoriteButton from './FavoriteButton'
import FitText from './FitText'

// One tile in the Shows / Venues / My Music grids: an image, a bold title, and up to two lines of text.
// Props: `image`, `title`, `subtitle`, `meta` (the extra text lines).
// Pass `to` (a page path) to make the whole tile a link; leave it out for a plain tile.
// Pass `favorite={{ kind: 'show', id: show.id }}` to put a heart button on the image.
// Pass `oneLine` to keep each line of text on a single line (its font shrinks to fit).
// `alt` is the image description; it defaults to `title` (pass it when the title isn't plain text).
function MediaCard({ to, image, title, subtitle, meta, favorite, oneLine = false, alt }) {
  // Each text line, either shrink-to-fit (oneLine) or normal wrapping text.
  const line = (className, text) =>
    oneLine ? <FitText className={className}>{text}</FitText> : <span className={className}>{text}</span>

  // The inside of the tile, used whether or not it's a link.
  const content = (
    <>
      <ImageBox src={image} alt={alt ?? title} />
      {line('media-card__title', title)}
      {/* These only appear if a value was given. */}
      {subtitle && line('media-card__line', subtitle)}
      {meta && line('media-card__line', meta)}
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
        <FavoriteButton kind={favorite.kind} id={favorite.id} name={alt ?? title} className="media-card__fav" />
      )}
    </li>
  )
}

export default MediaCard
