// ---------------------------------------------------------------------------
// photos.js: helpers for the photos of a show, band or venue.
//
// Each item keeps its photos in `images` (a list of web addresses, the first one is the
// "cover"). Older items only have the single `image` column, so photosOf() checks both.
// When an item has no photos at all, the carousels use the PLACEHOLDER_PHOTOS instead.
// ---------------------------------------------------------------------------

// Importing an image from src/assets gives back its final web address, including the
// GitLab Pages base path from vite.config.js, so the pictures work after deploying too.
import placeholder1 from '../assets/placeholder-1.jpg'
import placeholder2 from '../assets/placeholder-2.jpg'

export const PLACEHOLDER_PHOTOS = [placeholder1, placeholder2]

// photosOf: every photo of an item, cover first. Returns [] when there are none.
export function photosOf(item) {
  if (!item) return []
  if (Array.isArray(item.images) && item.images.length > 0) return item.images.filter(Boolean)
  return item.image ? [item.image] : []
}

// placeholderFor: picks one placeholder photo for an item. The same id always gets the same
// placeholder, so the band list doesn't show the identical picture on every row.
export function placeholderFor(id = '') {
  let total = 0
  for (const ch of String(id)) total += ch.charCodeAt(0)
  return PLACEHOLDER_PHOTOS[total % PLACEHOLDER_PHOTOS.length]
}

// coverOf: the first photo of an item, or its placeholder when it has none.
export function coverOf(item) {
  return photosOf(item)[0] ?? placeholderFor(item?.id)
}
