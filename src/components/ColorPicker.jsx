import { useEffect, useId, useRef, useState } from 'react'
import { fillStyle } from '../utils/colors'

// The colors offered in the grid: 4 rows of 8. Each has a name for screen readers.
const COLOR_CHOICES = [
  ['#ffffff', 'White'], ['#ededed', 'Lightest gray'], ['#d4d4d4', 'Light gray'], ['#a3a3a3', 'Gray'],
  ['#737373', 'Dark gray'], ['#404040', 'Charcoal'], ['#1f1f1f', 'Near black'], ['#000000', 'Black'],
  ['#fde2e2', 'Blush'], ['#f4a5a5', 'Pink'], ['#e53935', 'Red'], ['#9b0000', 'Madison red'],
  ['#ffe0b2', 'Peach'], ['#f8a54b', 'Orange'], ['#c46a00', 'Dark orange'], ['#fff3a3', 'Pale yellow'],
  ['#f5d90a', 'Yellow'], ['#d8f3dc', 'Mint'], ['#74c69d', 'Green'], ['#2d6a4f', 'Forest green'],
  ['#c3f0ee', 'Pale teal'], ['#2ec4b6', 'Teal'], ['#0f766e', 'Dark teal'], ['#bde0fe', 'Sky blue'],
  ['#60a5fa', 'Blue'], ['#1e3a8a', 'Deep blue'], ['#1e1b4b', 'Navy'], ['#e9d5ff', 'Lavender'],
  ['#a855f7', 'Purple'], ['#6b21a8', 'Deep purple'], ['#fbcfe8', 'Light pink'], ['#ec4899', 'Hot pink'],
]

// Then 2 rows of patterns, made from the colors above: plaid, polka dots, stars and stripes,
// four of each. Saved as 'pattern:<style>:<base color>:<pattern color>' (see utils/colors.js).
const pattern = (style, base, ink) => `pattern:${style}:${base}:${ink}`
const PATTERN_CHOICES = [
  [pattern('plaid', '#9b0000', '#1f1f1f'), 'Red and black plaid'],
  [pattern('plaid', '#2d6a4f', '#1e1b4b'), 'Green and navy plaid'],
  [pattern('plaid', '#bde0fe', '#ffffff'), 'Sky blue plaid'],
  [pattern('plaid', '#f8a54b', '#ffe0b2'), 'Orange plaid'],
  [pattern('dots', '#ffffff', '#e53935'), 'Red polka dots on white'],
  [pattern('dots', '#1e3a8a', '#ffffff'), 'White polka dots on blue'],
  [pattern('dots', '#fbcfe8', '#ec4899'), 'Pink polka dots'],
  [pattern('dots', '#f5d90a', '#000000'), 'Black polka dots on yellow'],
  [pattern('stars', '#1e1b4b', '#f5d90a'), 'Yellow stars on navy'],
  [pattern('stars', '#9b0000', '#ffffff'), 'White stars on red'],
  [pattern('stars', '#e9d5ff', '#6b21a8'), 'Purple stars on lavender'],
  [pattern('stars', '#000000', '#ffffff'), 'White stars on black'],
  [pattern('stripes', '#ffffff', '#9b0000'), 'Red and white stripes'],
  [pattern('stripes', '#c3f0ee', '#0f766e'), 'Teal stripes'],
  [pattern('stripes', '#404040', '#d4d4d4'), 'Gray stripes'],
  [pattern('stripes', '#d8f3dc', '#2d6a4f'), 'Green stripes'],
]
const ALL_CHOICES = [...COLOR_CHOICES, ...PATTERN_CHOICES]

// The name of a color or pattern from the grid (or the code itself if it isn't one of them).
function colorName(value) {
  return ALL_CHOICES.find(([v]) => v === value?.toLowerCase())?.[1] ?? value
}

// A color field for a form: a swatch button showing the current color. Clicking it opens a
// grid of colors; picking one closes it. Escape or a click outside also closes it.
// Props: `label`, `value` (a color like '#d4d4d4', or a pattern), `onChange(newValue)`.
function ColorPicker({ label, value, onChange }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)
  const gridId = useId()
  const labelId = useId()

  // While open: close on Escape or a click outside, and move focus to the selected color.
  useEffect(() => {
    if (!open) return undefined
    wrapRef.current?.querySelector('[aria-pressed="true"], .color-grid__swatch')?.focus()
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation() // close just the grid, not the whole Edit popup
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointerDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const choose = (hex) => {
    onChange(hex)
    setOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <div className="field color-picker" ref={wrapRef}>
      <span className="field__label" id={labelId}>{label}</span>
      <button
        ref={buttonRef}
        type="button"
        className="color-picker__button"
        aria-expanded={open}
        aria-controls={gridId}
        aria-labelledby={labelId}
        aria-describedby={`${gridId}-current`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="color-picker__swatch" style={fillStyle(value)} aria-hidden="true" />
        <span id={`${gridId}-current`}>{colorName(value)}</span>
        <svg viewBox="0 0 12 12" aria-hidden="true" className="social-select__arrow">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>

      {open && (
        <div id={gridId} className="color-grid" role="group" aria-label={`${label} choices`}>
          {ALL_CHOICES.map(([choice, name]) => (
            <button
              key={choice}
              type="button"
              className="color-grid__swatch"
              style={fillStyle(choice)}
              aria-label={name}
              aria-pressed={choice === value?.toLowerCase()}
              title={name}
              onClick={() => choose(choice)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default ColorPicker
