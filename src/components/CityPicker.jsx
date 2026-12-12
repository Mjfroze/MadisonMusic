import { useEffect, useId, useState } from 'react'
import { cityLong, searchCities } from '../utils/city'

// Search for a city and click it in the list (utils/city.js does the searching).
// Results read "City, State, Country". Once picked, the city shows with a "Change" button.
// Props: `value` (a city object, or null), `onChange` (called with the picked city, or null).
function CityPicker({ value, onChange }) {
  const ids = useId()
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // 'idle', 'loading', 'done', 'error'
  const [active, setActive] = useState(-1) // the result highlighted with the arrow keys

  // Search a moment after typing stops. A newer search cancels the older one.
  useEffect(() => {
    if (value || text.trim().length < 2) return undefined
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setStatus('loading')
      searchCities(text, controller.signal)
        .then((found) => {
          setResults(found)
          setActive(-1)
          setStatus('done')
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setStatus('error')
        })
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [text, value])

  const pick = (city) => {
    onChange(city)
    setText('')
    setResults([])
    setStatus('idle')
  }

  if (value) {
    return (
      <div className="field">
        <span className="field__label">City</span>
        <div className="city-picker__chosen">
          <span>{cityLong(value)}</span>
          <button type="button" className="link-button" onClick={() => onChange(null)}>Change</button>
        </div>
      </div>
    )
  }

  const open = text.trim().length >= 2 && status !== 'idle'
  const onKeyDown = (e) => {
    if (!open || results.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % results.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i <= 0 ? results.length - 1 : i - 1)) }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(results[active]) }
  }

  return (
    <div className="field city-picker">
      <label className="field__label" htmlFor={`${ids}-input`}>City</label>
      <input id={`${ids}-input`} value={text} placeholder="Search for your city…" autoComplete="off"
        role="combobox" aria-expanded={open} aria-controls={`${ids}-list`} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${ids}-opt-${active}` : undefined}
        onChange={(e) => {
          setText(e.target.value)
          if (e.target.value.trim().length < 2) setStatus('idle')
        }}
        onKeyDown={onKeyDown} />
      {open && (
        <ul id={`${ids}-list`} className="city-picker__list" role="listbox" aria-label="Cities">
          {status === 'loading' && results.length === 0 && <li className="city-picker__note">Searching…</li>}
          {status === 'error' && <li className="city-picker__note">City search isn’t working right now. Try again soon.</li>}
          {status === 'done' && results.length === 0 && <li className="city-picker__note">No cities found.</li>}
          {results.map((city, i) => (
            <li key={`${city.name}-${city.latitude}-${city.longitude}`} id={`${ids}-opt-${i}`} role="option"
              aria-selected={i === active} className="city-picker__option"
              // onMouseDown (not onClick) so picking happens before the box loses focus.
              onMouseDown={(e) => { e.preventDefault(); pick(city) }}>
              {cityLong(city)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default CityPicker
