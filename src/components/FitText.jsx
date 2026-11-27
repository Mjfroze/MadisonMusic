import { useLayoutEffect, useRef } from 'react'

// One line of text that always fits on a single line: if it's too wide for its space, its font
// shrinks just enough to fit (down to `min` × the normal size; past that it ends in "…").
// It re-checks whenever its width changes (window resized, card got narrower, etc.).
// Props: `children` (the text), `className`, `min` (smallest scale, default 0.55).
function FitText({ children, className = '', min = 0.55 }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined

    // The text's exact width in pixels (with fractions; scrollWidth rounds, which can leave
    // text a fraction of a pixel too wide and cut off with "…").
    const textWidth = () => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return range.getBoundingClientRect().width
    }
    const tooWide = () => textWidth() > el.clientWidth

    const fit = () => {
      el.style.fontSize = '' // back to the normal size from the CSS
      if (!tooWide()) return // already fits
      const normal = parseFloat(getComputedStyle(el).fontSize)
      const smallest = normal * min
      // Text width grows with font size, so first shrink by how much too wide it is...
      let size = Math.max(smallest, normal * (el.clientWidth / textWidth()) * 0.98)
      el.style.fontSize = `${size}px`
      // ...then, since it doesn't shrink exactly in step, nudge it down half a pixel at a time
      // until it truly fits (never below the smallest size; past that the CSS adds "…").
      while (tooWide() && size > smallest) {
        size = Math.max(smallest, size - 0.5)
        el.style.fontSize = `${size}px`
      }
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
