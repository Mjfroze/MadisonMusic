import { useId } from 'react'

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1) // 1-12
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0')) // 00, 05 ... 55

// The show's date with an optional time beside it, on a 12-hour clock with an AM/PM toggle.
// Props:
//   date      "2026-12-20" ('' when not picked)
//   time      "19:30" (24-hour, as saved) or null for no time
//   onChange  called with { date, time } after any change
function DateTimeField({ date, time, onChange }) {
  const ids = useId()
  // Break the saved 24-hour time into what the boxes show.
  const [h24, minute] = time ? time.split(':').map(Number) : [null, 0]
  const hour12 = h24 === null ? '' : h24 % 12 || 12
  const pm = h24 !== null && h24 >= 12

  // Builds the 24-hour "HH:MM" from the 12-hour pieces.
  const setTime = (hour, min, isPm) => {
    if (hour === '') return onChange({ date, time: null })
    const h = (Number(hour) % 12) + (isPm ? 12 : 0)
    onChange({ date, time: `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}` })
  }

  return (
    <div className="field">
      <span className="field__label" id={`${ids}-label`}>Date &amp; time</span>
      <div className="datetime" role="group" aria-labelledby={`${ids}-label`}>
        <input type="date" aria-label="Date" value={date} required
          onChange={(e) => onChange({ date: e.target.value, time })} />
        <select aria-label="Hour" value={hour12} onChange={(e) => setTime(e.target.value, minute, pm)}>
          <option value="">No time</option>
          {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
        <span aria-hidden="true">:</span>
        <select aria-label="Minutes" value={String(minute).padStart(2, '0')} disabled={hour12 === ''}
          onChange={(e) => setTime(hour12, e.target.value, pm)}>
          {/* A saved minute that isn't a multiple of 5 still shows. */}
          {[...new Set([...MINUTES, String(minute).padStart(2, '0')])].sort().map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <div className="datetime__ampm" role="group" aria-label="AM or PM">
          {['AM', 'PM'].map((label) => (
            <button key={label} type="button" aria-pressed={(label === 'PM') === pm && hour12 !== ''}
              disabled={hour12 === ''} onClick={() => setTime(hour12, minute, label === 'PM')}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default DateTimeField
