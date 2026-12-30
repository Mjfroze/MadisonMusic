import { useCallback, useEffect, useRef, useState } from 'react'

// ---------------------------------------------------------------------------
// useSectionNav: the left-column links in the Settings and Edit Profile popups.
//
// The popup's right column scrolls on its own and holds several sections. This hook:
//   - goTo(id): scrolls that section to the top of the column (a link was clicked).
//               goTo(id, true) jumps there instantly instead of scrolling smoothly;
//   - current:  the section being looked at, so its link can be highlighted. It updates
//               as the person scrolls, not just when they click.
//
// Usage:
//   const { scrollRef, sectionId, current, goTo } = useSectionNav(['privacy', 'accessibility'], reduceMotion)
//   <div ref={scrollRef}> … <section id={sectionId('privacy')}> …
// ---------------------------------------------------------------------------

export function useSectionNav(ids, reduceMotion = false) {
  const scrollRef = useRef(null)
  const [current, setCurrent] = useState(ids[0])
  // A unique prefix, so two popups' section ids can't clash.
  const [prefix] = useState(() => `section-${Math.random().toString(36).slice(2, 8)}`)
  const sectionId = useCallback((id) => `${prefix}-${id}`, [prefix])

  // Where a section starts, measured from the top of the scrolling column.
  const topOf = useCallback((id) => {
    const box = scrollRef.current
    const section = document.getElementById(`${prefix}-${id}`)
    if (!box || !section) return 0
    return section.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
  }, [prefix])

  // While scrolling: the current section is the last one whose heading has come up into the
  // top third of the column (so it's the one being read). At the very bottom, it's the last
  // section, even if it's short.
  useEffect(() => {
    const box = scrollRef.current
    if (!box) return undefined
    const update = () => {
      const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 2
      if (atBottom) return setCurrent(ids[ids.length - 1])
      let found = ids[0]
      const line = box.scrollTop + box.clientHeight / 3
      for (const id of ids) if (topOf(id) <= line) found = id
      setCurrent(found)
    }
    box.addEventListener('scroll', update, { passive: true })
    return () => box.removeEventListener('scroll', update)
  }, [ids, topOf])

  const goTo = (id, instant = false) => {
    setCurrent(id)
    scrollRef.current?.scrollTo({ top: topOf(id), behavior: reduceMotion || instant ? 'auto' : 'smooth' })
  }

  return { scrollRef, sectionId, current, goTo }
}
