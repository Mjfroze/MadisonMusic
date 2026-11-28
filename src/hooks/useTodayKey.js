// ---------------------------------------------------------------------------
// useTodayKey: a CUSTOM HOOK that gives you today's date as a "YYYY-MM-DD" key
// (see utils/dates.js) and keeps it correct while the page stays open.
//
// Why it exists: the home screen decides which shows are "upcoming" by comparing each
// show's date with today's date. If we worked out "today" only once, then a browser tab
// left open overnight would keep showing yesterday's shows as upcoming. This hook fixes
// that: it changes its value at midnight, which makes any component using it redraw, so
// the "Upcoming Shows" list moves on to the next shows by itself.
//
// Usage:  const todayKey = useTodayKey()   // e.g. "2026-11-05"
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { toKey } from '../utils/dates'

export function useTodayKey() {
  // Remember today's key. Passing a FUNCTION to useState (the () => ... below) means it is
  // only run once, for the very first value, instead of on every redraw.
  const [todayKey, setTodayKey] = useState(() => toKey(new Date()))

  // useEffect runs after the first draw. Everything we start in here is stopped again by
  // the cleanup function returned at the bottom.
  useEffect(() => {
    // Re-read the clock. If the day has not changed, the new key equals the old one and React
    // skips the redraw, so calling this extra times is harmless.
    const refresh = () => setTodayKey(toKey(new Date()))

    // Holds the id of the pending timer so the cleanup can cancel it.
    let timer

    // Sets a timer that fires just after the next midnight.
    const scheduleMidnightRefresh = () => {
      const now = new Date()
      // "Tomorrow at 00:00:01" (new Date(year, month, day + 1, ...) handles month ends for us).
      // The extra second makes sure the clock has really moved past midnight when we look.
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
      // Subtracting two dates gives the difference in milliseconds, which is what setTimeout wants.
      timer = setTimeout(() => {
        refresh() // the date has changed, so update the key...
        scheduleMidnightRefresh() // ...and set up the timer for the following midnight
      }, nextMidnight - now)
    }
    scheduleMidnightRefresh()

    // Timers can be paused while a laptop sleeps or a tab is hidden, so they may fire late.
    // Re-check the date whenever the user comes back to this tab.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    // CLEANUP: runs when the component using this hook goes away. Stops the timer and the
    // listener so nothing keeps running in the background.
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, []) // the empty list [] means "set this up once, when the component first appears"

  return todayKey
}
