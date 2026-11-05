import { useState } from 'react'
import { toKey } from '../utils/dates'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// showsByDate: { 'YYYY-MM-DD': [{ ...show, liked: boolean }] }
function Calendar({ showsByDate }) {
  const today = new Date()
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1))

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const monthLabel = viewDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  // Build 6 weeks (42 cells) starting on the Sunday on/before the 1st.
  const firstOfMonth = new Date(year, month, 1)
  const gridStart = new Date(year, month, 1 - firstOfMonth.getDay())
  const cells = Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
    return { date, key: toKey(date), inMonth: date.getMonth() === month }
  })

  // Don't render a trailing week that is entirely next month.
  const visibleCells = cells.slice(0, cells[35].inMonth ? 42 : 35)

  const changeMonth = (delta) => setViewDate(new Date(year, month + delta, 1))
  const todayKey = toKey(today)

  return (
    <section className="calendar" aria-label="Show calendar">
      <div className="calendar__nav">
        <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
        <h2 className="calendar__month">{monthLabel}</h2>
        <button type="button" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
      </div>

      <div className="calendar__grid" role="grid">
        {WEEKDAYS.map((d) => (
          <div key={d} className="calendar__weekday" role="columnheader">{d}</div>
        ))}

        {visibleCells.map(({ date, key, inMonth }) => {
          const shows = showsByDate[key] || []
          const hasShow = shows.length > 0
          const hasLiked = shows.some((s) => s.liked)
          const classes = [
            'calendar__day',
            !inMonth && 'calendar__day--outside',
            key === todayKey && 'calendar__day--today',
            hasShow && (hasLiked ? 'calendar__day--liked' : 'calendar__day--show'),
          ].filter(Boolean).join(' ')

          return (
            <div
              key={key}
              className={classes}
              role="gridcell"
              title={hasShow ? shows.map((s) => `${s.bandName} @ ${s.venue}`).join('\n') : undefined}
            >
              {date.getDate()}
            </div>
          )
        })}
      </div>

      <p className="calendar__legend">
        <span className="legend-box legend-box--show" /> Show
        <span className="legend-box legend-box--liked" /> Show by a band you liked
      </p>
    </section>
  )
}

export default Calendar