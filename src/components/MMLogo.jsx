// The placeholder "MM" (Madison Music) logo, drawn as sheet music.
// Each M is built like a pair of beamed notes: two stems with note heads at the bottom,
// joined at the top by a V-shaped beam, sitting on faint staff lines.
// It's drawn in `currentColor`, so set its color with CSS `color` on the parent.
// It fills whatever box it's placed in (the box's size comes from the CSS).

const STAFF_LINES = [8, 14, 20, 26, 32] // y-positions of the five staff lines

// One M, drawn starting at x = `offset`.
function NoteM({ offset }) {
  return (
    <g transform={`translate(${offset} 0)`}>
      <rect x="9" y="7" width="3.4" height="24" />
      <rect x="28.6" y="7" width="3.4" height="24" />
      <polygon points="9,4 20.5,16 32,4 32,11.5 20.5,23.5 9,11.5" />
      <ellipse cx="6.8" cy="31.5" rx="5.4" ry="3.9" transform="rotate(-22 6.8 31.5)" />
      <ellipse cx="26.4" cy="31.5" rx="5.4" ry="3.9" transform="rotate(-22 26.4 31.5)" />
    </g>
  )
}

function MMLogo() {
  return (
    <svg viewBox="0 0 76 40" width="100%" height="100%" aria-hidden="true" focusable="false">
      <g stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.8">
        {STAFF_LINES.map((y) => (
          <line key={y} x1="0" y1={y} x2="76" y2={y} />
        ))}
      </g>
      <g fill="currentColor">
        <NoteM offset={0} />
        <NoteM offset={34} />
      </g>
    </svg>
  )
}

export default MMLogo
