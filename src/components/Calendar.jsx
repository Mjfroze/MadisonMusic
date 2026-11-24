import { useState } from 'react'
import { toKey } from '../utils/dates'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

// A month calendar with previous/next buttons, plus Month and Year dropdowns to jump
// straight to any month (and a Today button to come back).
// Days with a show get a red box; days with a show by a liked band get an orange box.
// Prop: `showsByDate` is an object like { '2026-11-07': [show, show], ... }
// where each show also has `bandName` and `liked`.
function Calendar({ showsByDate }) {
  const today = new Date()
  // `viewDate` is the first day of the month currently being viewed. It starts on this month.
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1))

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth() // 0 = January
  const monthLabel = viewDate.toLocaleString('en-US', { month: 'long', year: 'numeric' }) // "November 2026"
  const isThisMonth = year === today.getFullYear() && month === today.getMonth()

  // --- Data for the Month / Year dropdowns ---
  // Count the shows in each month: { '2026-11': 4, '2026-12': 1, ... }. The first 7 characters
  // of a "YYYY-MM-DD" key are "YYYY-MM".
  const showsPerMonth = {}
  Object.entries(showsByDate).forEach(([key, list]) => {
    const monthKey = key.slice(0, 7)
    showsPerMonth[monthKey] = (showsPerMonth[monthKey] ?? 0) + list.length
  })
  // Years to offer: last year through two years ahead, stretched to cover every show
  // and whatever year is being viewed.
  const showYears = Object.keys(showsPerMonth).map((k) => Number(k.slice(0, 4)))
  const firstYear = Math.min(today.getFullYear() - 1, year, ...showYears)
  const lastYear = Math.max(today.getFullYear() + 2, year, ...showYears)
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
  // How many shows a month of the viewed year has, e.g. countFor(11) for December.
  const countFor = (m) => showsPerMonth[`${year}-${String(m + 1).padStart(2, '0')}`] ?? 0

  // --- Build the grid of days ---
  // A calendar shows whole weeks, so the first row usually starts with days from the previous month.
  const firstOfMonth = new Date(year, month, 1)
  // getDay() is the weekday of the 1st (0 = Sunday). Stepping back that many days lands on the
  // Sunday that starts the grid. (JavaScript handles "day 0 or negative" by going into last month.)
  const gridStart = new Date(year, month, 1 - firstOfMonth.getDay())
  // Make 42 cells (6 weeks x 7 days). Each cell knows its date, its text key, and whether it
  // belongs to the month we're viewing.
  const cells = Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
    return { date, key: toKey(date), inMonth: date.getMonth() === month }
  })

  // If the 6th week is entirely next month (cell 35 isn't in this month), hide it and show 5 weeks.
  const visibleCells = cells.slice(0, cells[35].inMonth ? 42 : 35)

  // Move to another month. delta is -1 (previous) or +1 (next).
  // JavaScript fixes overflow itself: month 12 becomes January of the next year.
  const changeMonth = (delta) => setViewDate(new Date(year, month + delta, 1))
  // Jump straight to a month and year (used by the dropdowns and the Today button).
  const jumpTo = (y, m) => setViewDate(new Date(y, m, 1))
  const todayKey = toKey(today)

  return (
    <section className="calendar" aria-label="Show calendar">
      <div className="calendar__nav">
        <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
        <div className="calendar__jump">
          {/* The heading is read out by screen readers when the month changes (aria-live);
              sighted users see the dropdowns instead. */}
          <h2 className="visually-hidden" aria-live="polite">{monthLabel}</h2>
          <select className="calendar__select" aria-label="Month" value={month}
            onChange={(e) => jumpTo(year, Number(e.target.value))}>
            {MONTHS.map((name, i) => (
              // Months with shows say how many, so you can spot busy months from the list.
              <option key={name} value={i}>
                {countFor(i) > 0 ? `${name} · ${countFor(i)} show${countFor(i) === 1 ? '' : 's'}` : name}
              </option>
            ))}
          </select>
          <select className="calendar__select" aria-label="Year" value={year}
            onChange={(e) => jumpTo(Number(e.target.value), month)}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {/* Only offered when you've moved away from the current month. */}
          {!isThisMonth && (
            <button type="button" className="calendar__today"
              onClick={() => jumpTo(today.getFullYear(), today.getMonth())}>
              Today
            </button>
          )}
        </div>
        <button type="button" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
      </div>

      <div className="calendar__grid" role="grid">
        {/* The Sun, Mon, Tue... labels across the top. */}
        {WEEKDAYS.map((d) => (
          <div key={d} className="calendar__weekday" role="columnheader">{d}</div>
        ))}

        {/* One box for each day. */}
        {visibleCells.map(({ date, key, inMonth }) => {
          const shows = showsByDate[key] || [] // shows on this day (empty list if none)
          const hasShow = shows.length > 0
          const hasLiked = shows.some((s) => s.liked) // is any show by a liked band?
          // Build the CSS class list. `condition && 'class'` gives the class only when the
          // condition is true; filter(Boolean) throws away the false/empty ones.
          const classes = [
            'calendar__day',
            !inMonth && 'calendar__day--outside', // grayed out (belongs to another month)
            key === todayKey && 'calendar__day--today', // bold (today)
            hasShow && (hasLiked ? 'calendar__day--liked' : 'calendar__day--show'), // orange or red box
          ].filter(Boolean).join(' ')

          return (
            <div
              key={key}
              className={classes}
              role="gridcell"
              // Hovering a highlighted day shows who's playing (a "tooltip").
              title={hasShow ? shows.map((s) => `${s.bandName} @ ${s.venue}`).join('\n') : undefined}
            >
              {date.getDate()}
            </div>
          )
        })}
      </div>

      {/* A small key explaining the colors. */}
      <p className="calendar__legend">
        <span className="legend-box legend-box--show" /> Show
        <span className="legend-box legend-box--liked" /> Show by a band you liked
      </p>
    </section>
  )
}

export default Calendar
