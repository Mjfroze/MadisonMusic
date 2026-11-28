import { useEffect, useId, useRef, useState } from 'react'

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

// The name of a color from the grid (or the code itself if it isn't one of them).
function colorName(hex) {
  return COLOR_CHOICES.find(([value]) => value === hex?.toLowerCase())?.[1] ?? hex
}

// A color field for a form: a swatch button showing the current color. Clicking it opens a
// grid of colors; picking one closes it. Escape or a click outside also closes it.
// Props: `label`, `value` (a color like '#d4d4d4'), `onChange(newColor)`.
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
        <span className="color-picker__swatch" style={{ background: value }} aria-hidden="true" />
        <span id={`${gridId}-current`}>{colorName(value)}</span>
        <svg viewBox="0 0 12 12" aria-hidden="true" className="social-select__arrow">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>

      {open && (
        <div id={gridId} className="color-grid" role="group" aria-label={`${label} choices`}>
          {COLOR_CHOICES.map(([hex, name]) => (
            <button
              key={hex}
              type="button"
              className="color-grid__swatch"
              style={{ background: hex }}
              aria-label={name}
              aria-pressed={hex === value?.toLowerCase()}
              title={name}
              onClick={() => choose(hex)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default ColorPicker
