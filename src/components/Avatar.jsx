// A circular profile picture. With no photo it shows a gray circle with a person icon.
// Props: `src` (image URL or null) and `size` (width/height in pixels).
function Avatar({ src, size = 140 }) {
  return (
    // We pass the size to the CSS as a custom variable (--size); the CSS uses it for width and height.
    <div className="avatar" style={{ '--size': `${size}px` }}>
      {src ? (
        <img src={src} alt="Profile" />
      ) : (
        // The default person icon, drawn as an SVG (a shape described by a path).
        <svg viewBox="0 0 24 24" role="img" aria-label="Default profile picture" fill="currentColor">
          <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5Z" />
        </svg>
      )}
    </div>
  )
}

export default Avatar
