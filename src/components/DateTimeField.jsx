import { useId, useRef, useState } from 'react'

// Reads a typed time like "7", "7:30", "730" or "07:30" as { hour: 1-12, minute: 0-59 }.
// Returns null for anything that isn't a time on a 12-hour clock.
function parseTyped(text) {
  const digits = text.trim().replace(/\s/g, '')
  const match = /^(\d{1,2})(?::?(\d{2}))?$/.exec(digits)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2] ?? 0)
  if (hour < 1 || hour > 12 || minute > 59) return null
  return { hour, minute }
}

// The text the time box starts with for a saved "19:30": "7:30".
function typedFrom(time) {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')}`
}

// The show's date with an optional time beside it: the time is TYPED ("7:30") on a 12-hour
// clock, with an AM/PM toggle next to it. Leaving the time box empty means "no time".
// Props:
//   date      "2026-12-20" ('' when not picked)
//   time      "19:30" (24-hour, as saved) or null for no time
//   onChange  called with { date, time } after any change
function DateTimeField({ date, time, onChange }) {
  const ids = useId()
  const timeRef = useRef(null)
  // What's in the time box, as typed. It's kept separately so a half-typed time ("7:") isn't
  // thrown away while someone is still typing.
  const [typed, setTyped] = useState(() => typedFrom(time))
  // Shows are usually at night, so PM is picked until someone says otherwise.
  const [pm, setPm] = useState(() => (time ? Number(time.split(':')[0]) >= 12 : true))
  const [touched, setTouched] = useState(false)

  const parsed = parseTyped(typed)
  const invalid = typed.trim() !== '' && !parsed

  // Sends the 24-hour "HH:MM" (or null) for what's typed and the AM/PM choice.
  const send = (text, isPm) => {
    const t = parseTyped(text)
    const box = timeRef.current
    // An unreadable time stops the form from being sent, with the browser's own message.
    box?.setCustomValidity(text.trim() && !t ? 'Type a time like 7:30' : '')
    if (!t) return onChange({ date, time: null })
    const h = (t.hour % 12) + (isPm ? 12 : 0)
    onChange({ date, time: `${String(h).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}` })
  }

  return (
    <div className="field">
      <span className="field__label" id={`${ids}-label`}>Date &amp; time</span>
      <div className="datetime" role="group" aria-labelledby={`${ids}-label`}>
        <input type="date" aria-label="Date" value={date} required
          onChange={(e) => onChange({ date: e.target.value, time })} />
        <input ref={timeRef} type="text" inputMode="numeric" className="datetime__time"
          aria-label="Time (optional), like 7:30" placeholder="7:30" maxLength={5}
          value={typed} aria-invalid={invalid && touched ? 'true' : undefined}
          aria-describedby={invalid && touched ? `${ids}-time-error` : undefined}
          onChange={(e) => { setTyped(e.target.value); send(e.target.value, pm) }}
          // Tidy "730" into "7:30" once they're done typing.
          onBlur={() => { setTouched(true); if (parsed) setTyped(`${parsed.hour}:${String(parsed.minute).padStart(2, '0')}`) }} />
        <div className="datetime__ampm" role="group" aria-label="AM or PM">
          {['AM', 'PM'].map((label) => (
            <button key={label} type="button" aria-pressed={(label === 'PM') === pm}
              onClick={() => { setPm(label === 'PM'); send(typed, label === 'PM') }}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {invalid && touched
        ? <p className="field__hint field__hint--error" id={`${ids}-time-error`}>Type a time like 7:30, or leave it empty for no time.</p>
        : <p className="field__hint">Time is optional. Leave it empty if it isn’t known yet.</p>}
    </div>
  )
}

export default DateTimeField
