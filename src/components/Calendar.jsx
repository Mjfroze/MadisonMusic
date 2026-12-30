import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { UNPICKED_FAV_COLOR, UNPICKED_FAV_COLOR2, isReddish, patternImage, shadesFor } from '../utils/colors'
import { formatDayDate, formatLongDate, toKey } from '../utils/dates'
import { coverOf } from '../utils/photos'
import { venuePhotoFor } from '../utils/shows'
import PriceTag from './PriceTag'
import TrendingTag from './TrendingTag'
import { TicketIcon } from './Icons'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

// A month calendar with previous/next buttons, plus Month and Year dropdowns to jump
// straight to any month (and a Today button to come back).
// Days with a show get a red box; days with a saved show, band or venue get an orange box.
// Clicking a day with shows darkens it for a moment, then opens a speech-bubble popup under
// it listing that day's shows. Each show is a mini card with its photo (in the saved color if
// saved, red if not) that links to the show's page. Days with shows have a small count dot. Clicking outside, pressing Escape, or clicking the day again closes it.
// Prop: `showsByDate` is an object like { '2026-11-07': [show, show], ... }
// where each show also has `bandName` and `favorite`.

// How long (in milliseconds) a clicked day stays darkened before its popup opens.
const PRESS_MS = 150
function Calendar({ showsByDate }) {
  const { venues, profile } = useData() // venues: for each show's photo in the day popup
  // The page the calendar is on: the Add Show form opens over it (see "+ Add show?" below).
  const location = useLocation()

  // Days with a SAVED show/band/venue use the profile's favorite color (days with other
  // shows stay Madison red). If the favorite color is a shade of red it would blend in with
  // those, so the second favorite is used instead; if that's red too, red with the heart.
  // The color becomes a dark border + light fill (see shadesFor); text always stays black.
  // Before a favorite color is picked, saved days are red, like the heart.
  const savedHex = profile.favColor && profile.favColor !== UNPICKED_FAV_COLOR
    ? [profile.favColor, profile.favColor2].find((c) => c && c !== UNPICKED_FAV_COLOR2 && !isReddish(c))
    : null
  const savedColors = savedHex ? shadesFor(savedHex) : null
  // A favorite PATTERN is drawn on those days too, but faint (20% strength), so the
  // calendar doesn't get cluttered.
  // Days with a show they RSVP'd to use the SECOND favorite color (orange until it's picked),
  // and win over the saved color when a day has both.
  const rsvpHex = profile.favColor2 && profile.favColor2 !== UNPICKED_FAV_COLOR2 ? profile.favColor2 : null
  const rsvpColors = rsvpHex ? shadesFor(rsvpHex) : null
  const colorVars = {
    ...(savedColors && { '--cal-saved-border': savedColors.border, '--cal-saved-fill': savedColors.fill,
      '--cal-saved-pattern': patternImage(savedHex, 0.2) }),
    ...(rsvpColors && { '--cal-rsvp-border': rsvpColors.border, '--cal-rsvp-fill': rsvpColors.fill,
      '--cal-rsvp-pattern': patternImage(rsvpHex, 0.2) }),
  }

  const today = new Date()
  // `viewDate` is the first day of the month currently being viewed. It starts on this month.
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  // The day ("YYYY-MM-DD") whose popup is open, and the day showing its short "pressed" darkening.
  const [openKey, setOpenKey] = useState(null)
  const [pressedKey, setPressedKey] = useState(null)
  const gridRef = useRef(null)
  const pressTimer = useRef(null)

  // While a popup is open, close it on Escape or on a click anywhere outside the open day.
  useEffect(() => {
    if (!openKey) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        // Put keyboard focus back on the day's button, so it isn't lost when the popup closes.
        gridRef.current?.querySelector(`[data-day="${openKey}"] button`)?.focus()
        setOpenKey(null)
      }
    }
    const onPointerDown = (e) => {
      const cell = gridRef.current?.querySelector(`[data-day="${openKey}"]`)
      if (!cell?.contains(e.target)) setOpenKey(null)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [openKey])

  // Stop a pending "open the popup" timer if the calendar goes away first.
  useEffect(() => () => clearTimeout(pressTimer.current), [])

  // Clicking any day: darken it briefly, then open
  // its popup: the day's shows, and a "+ Add show?" button. Clicking the day whose
  // popup is already open closes it instead.
  const handleDayClick = (key) => {
    clearTimeout(pressTimer.current)
    if (openKey === key) {
      setOpenKey(null)
      return
    }
    setOpenKey(null)
    setPressedKey(key)
    pressTimer.current = setTimeout(() => {
      setPressedKey(null)
      setOpenKey(key)
    }, PRESS_MS)
  }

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
  // Any open popup closes, since its day may no longer be on screen.
  const jumpTo = (y, m) => {
    setOpenKey(null)
    setViewDate(new Date(y, m, 1))
  }
  const changeMonth = (delta) => jumpTo(year, month + delta)
  const todayKey = toKey(today)

  return (
    <section className="calendar" aria-label="Show calendar" style={colorVars}>
      <div className="calendar__nav">
        <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month">
          {/* A drawn chevron (instead of the ‹ character) so it sits exactly in the middle of the circle. */}
          <svg className="calendar__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5 L8 12 L15 19" /></svg>
        </button>
        <div className="calendar__jump">
          {/* The heading is read out by screen readers when the month changes (aria-live);
              sighted users see the dropdowns instead. */}
          <h2 className="visually-hidden" aria-live="polite">{monthLabel}</h2>
          {/* The month dropdown. A plain <select> can't bold only part of its text, so the
              visible box is a label ("November" in bold, "· 3 shows" not), and the real
              <select> sits invisibly on top of it: clicking or using the keyboard still opens
              the normal dropdown. */}
          <span className="calendar__select calendar__month-pick">
            <span aria-hidden="true">
              <strong>{MONTHS[month]}</strong>
              {countFor(month) > 0 && ` · ${countFor(month)} show${countFor(month) === 1 ? '' : 's'}`}
            </span>
            <svg viewBox="0 0 12 12" aria-hidden="true" className="calendar__month-arrow">
              <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <select aria-label="Month" value={month}
              onChange={(e) => jumpTo(year, Number(e.target.value))}>
              {MONTHS.map((name, i) => (
                // Months with shows say how many, so you can spot busy months from the list.
                <option key={name} value={i}>
                  {countFor(i) > 0 ? `${name} · ${countFor(i)} show${countFor(i) === 1 ? '' : 's'}` : name}
                </option>
              ))}
            </select>
          </span>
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
        <button type="button" onClick={() => changeMonth(1)} aria-label="Next month">
          <svg className="calendar__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5 L16 12 L9 19" /></svg>
        </button>
      </div>

      {/* Screen readers skip the weekday labels: each day button says its full date. */}
      <div className="calendar__grid" ref={gridRef}>
        {/* The Sun, Mon, Tue... labels across the top. */}
        {WEEKDAYS.map((d) => (
          <div key={d} className="calendar__weekday" aria-hidden="true">{d}</div>
        ))}

        {/* One box for each day. */}
        {visibleCells.map(({ date, key, inMonth }, index) => {
          // Shows on this day (empty list if none): earliest time first (shows with no time
          // last), then A to Z by band name.
          const shows = [...(showsByDate[key] || [])].sort((a, b) =>
            (a.time ?? '99:99').localeCompare(b.time ?? '99:99') || (a.bandName ?? '').localeCompare(b.bandName ?? ''))
          const hasShow = shows.length > 0
          const hasFavorite = shows.some((s) => s.favorite) // any saved show, band or venue?
          const hasRsvp = shows.some((s) => s.rsvp) // any show they RSVP'd to? (wins over saved)
          const isOpen = openKey === key
          // Which way the popup lines up, so it doesn't run off the side of the screen:
          // days in the first two columns open to the right, the last two to the left.
          const column = index % 7
          const align = column <= 1 ? 'start' : column >= 5 ? 'end' : 'center'
          // Build the CSS class list. `condition && 'class'` gives the class only when the
          // condition is true; filter(Boolean) throws away the false/empty ones.
          const classes = [
            'calendar__day',
            !inMonth && 'calendar__day--outside', // grayed out (belongs to another month)
            key === todayKey && 'calendar__day--today', // bold (today)
            // The day's box: RSVP color, saved color, or red.
            hasShow && (hasRsvp ? 'calendar__day--rsvp' : hasFavorite ? 'calendar__day--liked' : 'calendar__day--show'),
            !hasShow && 'calendar__day--empty', // no shows yet, but can be clicked to add one
            pressedKey === key && 'calendar__day--pressed', // briefly darkened after a click
            isOpen && 'calendar__day--open',
          ].filter(Boolean).join(' ')

          return (
            <div key={key} className="calendar__cell" data-day={key}>
              {/* Every day is a button (past days too): it opens the day's shows and
                  "+ Add show?". */}
                <button type="button" className={classes} onClick={() => handleDayClick(key)}
                  aria-expanded={isOpen}
                  aria-label={`${key === todayKey ? 'Today, ' : ''}${formatLongDate(key)}: ${hasShow ? `${shows.length} show${shows.length === 1 ? '' : 's'}` : 'no shows, add one'}${hasRsvp ? ', including a show you RSVP’d to' : ''}${hasFavorite ? ', including something you saved' : ''}`}>
                  {date.getDate()}
                  {/* Saved days get a small heart (in the saved color), RSVP days a small ticket,
                      so they differ by more than color. A day with both shows both icons, on
                      the RSVP color. */}
                  {(hasFavorite || hasRsvp) && (
                    <span className="calendar__icons" aria-hidden="true">
                      {hasFavorite && <span className="calendar__heart">♥</span>}
                      {hasRsvp && <TicketIcon className="calendar__ticket" />}
                    </span>
                  )}
                  {/* A small dot in the corner with how many shows are on this day. */}
                  {hasShow && <span className="calendar__count" aria-hidden="true">{shows.length}</span>}
                </button>

              {/* The speech-bubble popup. Its little point (CSS ::before) aims up at the day. */}
              {isOpen && (
                <div className={`day-popup day-popup--${align}`} role="dialog"
                  aria-label={hasShow ? `Shows on ${formatLongDate(key)}` : `Add a show on ${formatLongDate(key)}`}>
                  <p className="day-popup__date">{formatDayDate(key)}</p>
                  {/* The list scrolls when a day has more shows than fit. */}
                  {hasShow && <ul className="day-popup__list">
                    {/* Each show is a mini card: its photo, the band(s), the venue and a price tag. */}
                    {shows.map((s) => (
                      <li key={s.id}>
                        <Link to={`/shows/${s.id}`}
                          className={`show-bubble ${s.rsvp ? 'show-bubble--rsvp' : s.favorite ? 'show-bubble--saved' : ''}`}>
                          <img className="show-bubble__image" src={venuePhotoFor(s, venues) ?? coverOf(s)} alt="" />
                          <span className="show-bubble__text">
                            <span className="show-bubble__title">{s.bandName}</span>
                            <span className="show-bubble__meta">@ {s.venue}</span>
                            <span className="tag-row show-bubble__price"><PriceTag price={s.price} /><TrendingTag kind="show" id={s.id} /></span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>}
                  {/* Opens the Add Show form over this page, with the date filled in. */}
                  <Link to="/add-music/show" state={{ background: location, date: key }} className="day-popup__add">
                    <span aria-hidden="true">+</span> Add show?
                  </Link>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* A small key explaining the colors. Saved and RSVP are just the color and its icon;
          hovering (or focusing) one shows what it means. */}
      <p className="calendar__legend">
        <span className="legend-box legend-box--show" /> Show
        <span className="legend-key" tabIndex={0} data-tip="Saved show, band or venue">
          <span className="legend-box legend-box--liked" />
          <span className="legend-heart" aria-hidden="true">♥</span>
          <span className="visually-hidden">Saved show, band or venue</span>
        </span>
        <span className="legend-key" tabIndex={0} data-tip="RSVP’d show">
          <span className="legend-box legend-box--rsvp" />
          <TicketIcon className="legend-ticket" />
          <span className="visually-hidden">RSVP’d show</span>
        </span>
        <span className="legend-box legend-box--today" /> Today
      </p>
    </section>
  )
}

export default Calendar
