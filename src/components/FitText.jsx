import { useLayoutEffect, useRef } from 'react'

// One line of text that always fits on a single line: if it's too wide for its space, its font
// shrinks just enough to fit (down to `min` × the normal size; past that it ends in "…").
// It re-checks whenever its width changes (window resized, card got narrower, etc.).
// Props: `children` (the text), `className`, `min` (smallest scale, default 0.6).
function FitText({ children, className = '', min = 0.6 }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined

    const fit = () => {
      el.style.fontSize = '' // back to the normal size from the CSS
      const normal = parseFloat(getComputedStyle(el).fontSize)
      if (el.scrollWidth <= el.clientWidth) return // already fits
      // Text width grows with font size, so shrink by how much too wide it is (a hair extra
      // so rounding never leaves it 1px over).
      const scale = Math.max(min, (el.clientWidth / el.scrollWidth) * 0.98)
      el.style.fontSize = `${normal * scale}px`
    }
    fit()

    // Re-fit only when the WIDTH changes (shrinking the font changes the height, which
    // shouldn't trigger another fit).
    let lastWidth = el.clientWidth
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === lastWidth) return
      lastWidth = el.clientWidth
      fit()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [children, min])

  return <span ref={ref} className={`fit-text ${className}`}>{children}</span>
}

export default FitText
