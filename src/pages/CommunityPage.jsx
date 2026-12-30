// ---------------------------------------------------------------------------
// CommunityPage: find people, bands, venues and shows.
// A search box at the top suggests matches as you type, grouped by kind, with a small picture
// for each. Matching is forgiving (see utils/search.js): "club" finds "Bug Club", several words
// match in any order, and * / ? work as wildcards. Choosing a suggestion (click, or the arrow
// keys and Enter) opens its page; people open their profile (/u/<id>).
// Under it, a placeholder for the feed to come: reviews and posts from the bands, shows and
// venues you've saved or RSVP'd to, and the people you follow.
// ---------------------------------------------------------------------------

import { useEffect, useId, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useData } from '../context/DataContext'
import Avatar from '../components/Avatar'
import { makeMatcher } from '../utils/search'
import { coverOf } from '../utils/photos'
import { formatShortDate } from '../utils/dates'
import { bandNamesOf, venuePhotoFor } from '../utils/shows'

// The most suggestions of each kind.
const PER_KIND = 5
const KIND_LABELS = { person: 'People', band: 'Bands', venue: 'Venues', show: 'Shows' }

function CommunityPage() {
  const { shows, bands, venues } = useData()
  const navigate = useNavigate()
  const ids = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0) // the highlighted suggestion (arrow keys)

  // Everyone with a username: [{ id, username, photo }] (profiles anyone can read).
  const [people, setPeople] = useState([])
  useEffect(() => {
    let ignore = false
    supabase.from('profiles').select('user_id, profile').then(({ data }) => {
      if (ignore) return
      setPeople((data ?? [])
        .filter((p) => p.profile?.username)
        .map((p) => ({ id: p.user_id, username: p.profile.username, photo: p.profile.photo ?? null })))
    })
    return () => {
      ignore = true
    }
  }, [])

  // Everything searchable, as { kind, id, title, subtitle, image, to, text }.
  const everything = useMemo(() => [
    ...people.map((p) => ({ kind: 'person', id: p.id, title: p.username, photo: p.photo, to: `/u/${p.id}`, text: p.username })),
    ...bands.map((b) => ({ kind: 'band', id: b.id, title: b.name, subtitle: b.genre, image: coverOf(b), to: `/bands/${b.id}`, text: `${b.name} ${b.genre ?? ''}` })),
    ...venues.map((v) => ({ kind: 'venue', id: v.id, title: v.name, subtitle: (v.tags ?? []).join(', '), image: coverOf(v), to: `/venues/${v.id}`, text: `${v.name} ${(v.tags ?? []).join(' ')}` })),
    ...shows.map((s) => {
      const title = `${bandNamesOf(s, bands)} @ ${s.venue}`
      return { kind: 'show', id: s.id, title, subtitle: formatShortDate(s.date), image: venuePhotoFor(s, venues) ?? coverOf(s), to: `/shows/${s.id}`, text: `${title} ${formatShortDate(s.date)}` }
    }),
  ], [people, bands, venues, shows])

  // The suggestions: best matches first within each kind, a few of each.
  const suggestions = useMemo(() => {
    const score = makeMatcher(query)
    if (!score) return []
    const found = everything
      .map((item) => ({ item, s: Math.min(score(item.title) ?? 9, (score(item.text) ?? 9) + 0.5) }))
      .filter((x) => x.s < 9)
      .sort((a, b) => a.s - b.s || a.item.title.localeCompare(b.item.title))
    return Object.keys(KIND_LABELS).flatMap((kind) => found.filter((x) => x.item.kind === kind).slice(0, PER_KIND).map((x) => x.item))
  }, [everything, query])

  const current = Math.min(active, suggestions.length - 1)
  const open = (item) => navigate(item.to)

  const onKeyDown = (e) => {
    if (!suggestions.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((current + 1) % suggestions.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((current - 1 + suggestions.length) % suggestions.length) }
    if (e.key === 'Enter') { e.preventDefault(); open(suggestions[current]) }
    if (e.key === 'Escape') setQuery('')
  }

  return (
    <div className="page community">
      <div className="community__search" role="search">
        <label htmlFor={`${ids}-q`} className="visually-hidden">Search people, bands, venues and shows</label>
        <input id={`${ids}-q`} type="search" value={query} autoComplete="off" autoFocus
          placeholder="Search people, bands, venues and shows…"
          role="combobox" aria-expanded={suggestions.length > 0} aria-controls={`${ids}-list`}
          aria-activedescendant={suggestions.length ? `${ids}-opt-${current}` : undefined}
          onChange={(e) => { setQuery(e.target.value); setActive(0) }} onKeyDown={onKeyDown} />

        {query.trim() && (
          <ul id={`${ids}-list`} className="community__suggestions" role="listbox" aria-label="Suggestions">
            {suggestions.length === 0 && <li className="community__none">No matches for “{query.trim()}”</li>}
            {suggestions.map((item, i) => (
              <li key={`${item.kind}-${item.id}`} role="presentation">
                {/* A small kind heading before the first suggestion of each kind. */}
                {(i === 0 || suggestions[i - 1].kind !== item.kind) && (
                  <span className="community__group" aria-hidden="true">{KIND_LABELS[item.kind]}</span>
                )}
                <button type="button" id={`${ids}-opt-${i}`} role="option" aria-selected={i === current}
                  className="community__option" tabIndex={-1}
                  onMouseEnter={() => setActive(i)} onClick={() => open(item)}>
                  {item.kind === 'person' ? (
                    <Avatar src={item.photo} size={36} />
                  ) : (
                    <img className="community__thumb" src={item.image} alt="" />
                  )}
                  <span className="community__text">
                    <span className="community__title">{item.title}</span>
                    <span className="community__sub">
                      {item.kind === 'person' ? 'Profile' : [KIND_LABELS[item.kind].slice(0, -1), item.subtitle].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* The feed to come. */}
      <section className="panel panel--outline community__feed" aria-labelledby={`${ids}-feed`}>
        <h2 id={`${ids}-feed`} className="panel__title">Your feed</h2>
        <p className="empty-note">
          Coming soon: reviews and posts from the bands, shows and venues you’ve saved or RSVP’d to,
          and from the people you follow.
        </p>
      </section>
    </div>
  )
}

export default CommunityPage
