// ---------------------------------------------------------------------------
// useTheme: applies the profile's Accessibility settings to the whole site.
//   theme        'light', 'dark', or 'system' (follow the device's light/dark setting)
//   reduceMotion true turns off animations and the automatic photo slideshow
//
// It works by putting two attributes on the <html> element:
//   <html data-theme="dark" data-motion="reduce">
// index.css then swaps its color variables for the dark ones and switches animations off.
// (index.html runs a tiny copy of this before the page loads, so dark mode doesn't flash white.)
//
// Usage (in Layout.jsx):  useTheme(profile)
// ---------------------------------------------------------------------------

import { useEffect } from 'react'

const DARK_QUERY = '(prefers-color-scheme: dark)'

export function useTheme({ theme = 'light', reduceMotion = false }) {
  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia(DARK_QUERY)
    // 'system' asks the device; the other two are used as they are.
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      root.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    // With 'system', switch live when the device changes (e.g. it goes dark at sunset).
    if (theme !== 'system') return undefined
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => {
    if (reduceMotion) document.documentElement.dataset.motion = 'reduce'
    else delete document.documentElement.dataset.motion
  }, [reduceMotion])
}

// True when animations should be skipped: the device asks for less motion, OR the user turned
// on "Reduce motion" in their profile. Used by the photo slideshow (Carousel.jsx).
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.dataset.motion === 'reduce'
}
