import { useData } from '../context/DataContext'
import { SparkleIcon } from './Icons'

// The light gold "✦ Trending" tag, shown beside the price tag on shows, bands and venues that got
// far more new saves / RSVPs this week than nearly everything else (see trending_items() in
// supabase/pending_changes.sql). Nothing at all when the item isn't trending.
// Props: `kind` ('show' | 'band' | 'venue'), `id`, `className`.
function TrendingTag({ kind, id, className = '' }) {
  const { isTrending } = useData()
  if (!isTrending(kind, id)) return null
  return (
    <span className={`trending-tag ${className}`}>
      <SparkleIcon /> Trending
    </span>
  )
}

export default TrendingTag
