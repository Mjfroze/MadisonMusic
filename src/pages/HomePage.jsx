// ---------------------------------------------------------------------------
// HomePage: the home screen.
// It shows three things: the Upcoming Shows list, the Spotlighted Bands list, and the calendar.
//
// This file does the "thinking": it takes ALL the shows and bands, and works out
//   (1) the next 3 upcoming shows,
//   (2) up to 3 liked bands (those with upcoming shows first), and
//   (3) a lookup of shows by date for the calendar.
// The three components it draws only display what they are given.
// ---------------------------------------------------------------------------

import { useMemo } from 'react'
import UpcomingShows from '../components/UpcomingShows'
import SpotlightedBands from '../components/SpotlightedBands'
import Calendar from '../components/Calendar'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'

function HomePage() {
  // Read the shared data. `const { shows, bands } = ...` picks just those two items out of the
  // larger object that useData() returns.
  const { shows, bands } = useData()

  // Today's date as "YYYY-MM-DD". This hook keeps it current: it changes at midnight (and when you
  // return to the tab), which re-runs the calculation below so shows that have passed drop off
  // the Upcoming list and the next ones move up.
  const todayKey = useTodayKey()

  // useMemo = "remember the result of this calculation". The code inside only reruns when
  // `shows`, `bands`, or `todayKey` change (see the list at the very bottom).
  // It returns ONE object holding three results, and the line below unpacks them into three variables.
  const { upcomingShows, spotlightedBands, showsByDate } = useMemo(() => {
    // Build a LOOKUP TABLE so we can find a band by its id instantly.
    //   bands.map(b => [b.id, b])  makes pairs like ['b2', {the band}]
    //   Object.fromEntries(...)    turns the pairs into an object, so bandById['b2'] is that band.
    const bandById = Object.fromEntries(bands.map((b) => [b.id, b]))

    // STEP 1: make an "enriched" copy of each show and sort them.
    //   .map(...)   builds a new list, one new object per show.
    //   ...s        copies all of the show's existing fields.
    //   bandName    the band's name, found through the lookup table. The `?.` means "if the band
    //               was found, take its name; if not, give up quietly instead of crashing".
    //               `?? 'Unknown band'` supplies a fallback when that result is empty.
    //   liked       whether that band is liked (Boolean(...) forces a true/false answer).
    //   .sort(...)  puts the shows in date order. localeCompare compares two pieces of text; for
    //               "YYYY-MM-DD" text that is the same as comparing the dates.
    const allShows = shows
      .map((s) => ({
        ...s,
        bandName: bandById[s.bandId]?.name ?? 'Unknown band',
        liked: Boolean(bandById[s.bandId]?.liked),
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    // STEP 2: keep only shows happening today or later. .filter(...) keeps the items for which
    // the test is true. Text dates can be compared with >= because of their YYYY-MM-DD shape.
    const upcoming = allShows.filter((s) => s.date >= todayKey)

    // STEP 3: build the Spotlighted Bands list.
    //   .filter(b => b.liked)       only liked bands
    //   .map(...)                   add `nextShow` = that band's soonest upcoming show. .find(...)
    //                               returns the FIRST show that matches (the list is already in
    //                               date order, so that's the soonest), or undefined, which `?? null`
    //                               turns into null.
    //   .sort(...)                  bands WITH an upcoming show go first, earliest show first;
    //                               bands without one go last. A sort function returns a negative
    //                               number to put `a` first, positive to put `b` first, 0 for "no change".
    const spotlight = bands
      .filter((b) => b.liked)
      .map((b) => ({ ...b, nextShow: upcoming.find((s) => s.bandId === b.id) ?? null }))
      .sort((a, b) => {
        if (a.nextShow && b.nextShow) return a.nextShow.date.localeCompare(b.nextShow.date) // both have shows: earlier first
        if (a.nextShow) return -1 // only a has a show: a goes first
        if (b.nextShow) return 1 // only b has a show: b goes first
        return 0 // neither has a show: leave as is
      })

    // STEP 4: group the shows by date for the calendar. The result looks like:
    //   { '2026-11-07': [show, show], '2026-11-09': [show] }
    const byDate = {}
    allShows.forEach((s) => {
      // `byDate[s.date] ||= []` means "if this date has no list yet, create an empty one".
      // Then .push(s) adds the show to that date's list. (The leading ";" is a safety habit
      // that stops JavaScript from joining this line to the previous one.)
      ;(byDate[s.date] ||= []).push(s)
    })

    // Hand back the three results. .slice(0, 3) keeps only the first three items:
    // change the 3 to show more or fewer on the home screen.
    return {
      upcomingShows: upcoming.slice(0, 3),
      spotlightedBands: spotlight.slice(0, 3),
      showsByDate: byDate,
    }
  }, [shows, bands, todayKey])

  // Draw the page. Each component receives the data it needs as "props" (like function arguments).
  return (
    <div className="page home">
      <UpcomingShows shows={upcomingShows} />
      <SpotlightedBands bands={spotlightedBands} />
      <Calendar showsByDate={showsByDate} />
    </div>
  )
}

export default HomePage
