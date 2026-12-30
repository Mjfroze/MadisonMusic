import { Link } from 'react-router-dom'
import ImageBox from './ImageBox'
import FavoriteButton from './FavoriteButton'
import RsvpButton from './RsvpButton'
import FitText from './FitText'
import PriceTag from './PriceTag'
import TrendingTag from './TrendingTag'
import { useData } from '../context/DataContext'

// One tile in the Shows / Venues / My Music grids: an image, a bold title, and up to two lines of text.
// Props: `image`, `title`, `subtitle`, `meta` (the extra text lines).
// Pass `to` (a page path) to make the whole tile a link; leave it out for a plain tile.
// Pass `favorite={{ kind: 'show', id: show.id }}` to put a heart button on the image's top-right
// corner (shows also get the RSVP ticket beside it). If the item isn't saved yet, the heart only appears while hovering over the card
// (on devices with a mouse); a saved item's filled heart always shows.
// Pass `oneLine` to keep each line of text on a single line (its font shrinks to fit).
// `alt` names the item for the heart button's label; it defaults to `title` (pass it when the title
// isn't plain text). The picture itself is decorative (alt="") because the title sits right below it.
// Pass `price` (shows) to put a price tag ("FREE" / "$10") on the image's top-left corner.
// Trending shows / bands / venues (see TrendingTag.jsx) get the gold tag there too, under the price.
function MediaCard({ to, image, title, subtitle, meta, favorite, oneLine = false, alt, price }) {
  const { isFavorite } = useData()
  // Each text line, either shrink-to-fit (oneLine) or normal wrapping text.
  const line = (className, text) =>
    oneLine ? <FitText className={className}>{text}</FitText> : <span className={className}>{text}</span>

  // The inside of the tile, used whether or not it's a link.
  const content = (
    <>
      <span className="media-card__image">
        {/* alt="": the title is right under the picture, so screen readers would say it twice. */}
        <ImageBox src={image} alt="" />
        <span className="media-card__tags">
          <PriceTag price={price} />
          {favorite && <TrendingTag kind={favorite.kind} id={favorite.id} />}
        </span>
      </span>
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
      {favorite?.kind === 'show' ? (
        // --ticket-only: RSVP'd but not saved, so (with a mouse) the ticket waits in the corner
        // until you hover over the card (see App.css).
        <div className={`media-card__buttons ${isFavorite('rsvp', favorite.id) && !isFavorite('show', favorite.id) ? 'media-card__buttons--ticket-only' : ''}`}>
          <RsvpButton id={favorite.id} name={alt ?? title} className="media-card__fav" />
          <FavoriteButton kind="show" id={favorite.id} name={alt ?? title} className="media-card__fav" />
        </div>
      ) : favorite && (
        <FavoriteButton kind={favorite.kind} id={favorite.id} name={alt ?? title} className="media-card__fav" />
      )}
    </li>
  )
}

export default MediaCard
