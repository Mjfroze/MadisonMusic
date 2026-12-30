import { useId, useMemo } from 'react'
import { useData } from '../context/DataContext'
import { useSectionNav } from '../hooks/useSectionNav'

// ---------------------------------------------------------------------------
// SectionedForm: the inside of a long Add form, laid out like Settings: a skinny left column
// of section links, and the sections scrolling on the right. Clicking a link jumps to its
// section; the link of the section being read is highlighted. Section headings are black.
// Used by the Add Show, Add Band and Add Venue popups (inside FormShell, with className
// "settings add-show").
//
// Props:
//   ariaLabel  what the links are for screen readers, e.g. "Add Band sections"
//   sections   [{ id, label, content, single, navLabel }] in order. `single` hides the field's
//              own label, since the section heading already says it (e.g. "Price").
//              `navLabel` is the link's text when it differs from the heading.
// ---------------------------------------------------------------------------
function SectionedForm({ ariaLabel, sections }) {
  const titleId = useId()
  const { profile } = useData()
  const key = sections.map((s) => s.id).join(',')
  const ids = useMemo(() => key.split(','), [key])
  const { scrollRef, sectionId, current, goTo } = useSectionNav(ids, profile?.reduceMotion)

  return (
    <div className="settings__body">
      <nav className="settings__nav" aria-label={ariaLabel}>
        {sections.map(({ id, label, navLabel }) => (
          <button key={id} type="button" className="settings__link"
            aria-current={current === id ? 'true' : undefined} onClick={() => goTo(id)}>
            {navLabel ?? label}
          </button>
        ))}
      </nav>
      <div ref={scrollRef} className="settings__content">
        {sections.map(({ id, label, content, single }) => (
          <section key={id} id={sectionId(id)} className={`settings__section${single ? ' add-show__single' : ''}`}
            aria-labelledby={`${titleId}-${id}`}>
            <h3 id={`${titleId}-${id}`} className="settings__title">{label}</h3>
            {content}
          </section>
        ))}
      </div>
    </div>
  )
}

export default SectionedForm
