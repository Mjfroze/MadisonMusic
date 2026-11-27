// Small logos for the contact types (Instagram, TikTok, X, Facebook, Website, Email), drawn as
// simple SVGs in each brand's colors. Used in the Contacts dropdown (ContactField.jsx).
// Props: `type` (one of the names above) and `size` in pixels (default 20).
function SocialLogo({ type, size = 20 }) {
  const logo = LOGOS[type]
  if (!logo) return null
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="social-logo">
      {logo}
    </svg>
  )
}

const LOGOS = {
  Instagram: (
    <>
      <defs>
        <linearGradient id="social-logo-ig" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#feda75" />
          <stop offset="0.35" stopColor="#fa7e1e" />
          <stop offset="0.6" stopColor="#d62976" />
          <stop offset="1" stopColor="#4f5bd5" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="6" fill="url(#social-logo-ig)" />
      <rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16.3" cy="7.7" r="1.1" fill="#fff" />
    </>
  ),
  TikTok: (
    <>
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#000" />
      {/* The note, drawn three times: cyan and red offsets behind a white one. */}
      {[['#25f4ee', -0.8, -0.6], ['#fe2c55', 0.8, 0.6], ['#fff', 0, 0]].map(([color, dx, dy]) => (
        <g key={color} transform={`translate(${dx} ${dy})`} fill="none" stroke={color}
          strokeWidth="2.1" strokeLinecap="round">
          <path d="M12.6 5v9.3a3 3 0 1 1-3-3" />
          <path d="M12.6 5c.3 2 1.6 3.3 3.6 3.5" />
        </g>
      ))}
    </>
  ),
  X: (
    <>
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#000" />
      <path d="M7 6.5h2.8l7.2 11h-2.8z" fill="#fff" />
      <path d="M16.6 6.5 7.4 17.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  Facebook: (
    <>
      <circle cx="12" cy="12" r="11" fill="#1877f2" />
      <path d="M13.4 23v-8.2h2.6l.4-3.1h-3V9.8c0-.9.3-1.5 1.5-1.5h1.6V5.5a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4v2.3H7.7v3.1h2.6V23z"
        fill="#fff" />
    </>
  ),
  Website: (
    <g fill="none" stroke="#2f6fd6" strokeWidth="1.6">
      <circle cx="12" cy="12" r="10" />
      <ellipse cx="12" cy="12" rx="4.2" ry="10" />
      <path d="M2.5 9h19M2.5 15h19M12 2v20" />
    </g>
  ),
  Email: (
    <>
      <rect x="1.5" y="4.5" width="21" height="15" rx="2.5" fill="#c5050c" />
      <path d="M3 6.5 12 13l9-6.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
    </>
  ),
}

export default SocialLogo
