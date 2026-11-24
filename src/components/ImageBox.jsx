// Shows an image, or a gray box saying "No image available" when there isn't one.
// Props: `src` (image URL or null), `alt` (description for screen readers), `className` (extra CSS classes).
function ImageBox({ src, alt = '', className = '' }) {
  if (src) {
    return <img className={`image-box ${className}`} src={src} alt={alt} />
  }
  return (
    <div className={`image-box image-box--empty ${className}`} role="img" aria-label="No image available">
      No image available
    </div>
  )
}

export default ImageBox
