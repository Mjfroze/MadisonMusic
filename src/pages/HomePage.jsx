// ---------------------------------------------------------------------------
// HomePage: the home screen.
// It shows four things: today's shows, the Upcoming Shows list, the Spotlighted Bands list,
// and the calendar.
//
// This file does the "thinking": it takes ALL the shows and bands, and works out
//   (1) today's shows, and the next 5 upcoming shows after today,
//   (2) up to 5 liked bands (those with upcoming shows first), and
//   (3) a lookup of shows by date for the calendar.
// The three components it draws only display what they are given.
// ---------------------------------------------------------------------------

import { useMemo } from 'react'
import TodayShows from '../components/TodayShows'
import UpcomingShows from '../components/UpcomingShows'
import SpotlightedBands from '../components/SpotlightedBands'
import Calendar from '../components/Calendar'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { bandNamesOf, bandsOf, showHasBand } from '../utils/shows'

function HomePage() {
  // Read the shared data. `const { shows, bands } = ...` picks just those two items out of the
  // larger object that useData() returns.
  const { shows, bands, venues } = useData()

  // Today's date as "YYYY-MM-DD". This hook keeps it current: it changes at midnight (and when you
  // return to the tab), which re-runs the calculation below so shows that have passed drop off
  // the Upcoming list and the next ones move up.
  const todayKey = useTodayKey()

  // useMemo = "remember the result of this calculation". The code inside only reruns when
  // `shows`, `bands`, or `todayKey` change (see the list at the very bottom).
  // It returns ONE object holding three results, and the line below unpacks them into three variables.
  const { todayShows, upcomingShows, spotlightedBands, showsByDate } = useMemo(() => {
    // STEP 1: make an "enriched" copy of each show and sort them.
    //   .map(...)   builds a new list, one new object per show.
    //   ...s        copies all of the show's existing fields.
    //   bandName    the names of every band on the show, e.g. "A & B" (see src/utils/shows.js),
    //               or 'Band unavailable' if none of them can be found.
    //   favorite    whether the show, any of its bands (.some(...) = at least one), or its venue
    //               is saved.
    //   .sort(...)  puts the shows in date order. localeCompare compares two pieces of text; for
    //               "YYYY-MM-DD" text that is the same as comparing the dates.
    const savedVenueNames = new Set(
      venues.filter((v) => v.saved).map((v) => v.name.trim().toLowerCase()),
    )
    const allShows = shows
      .map((s) => ({
        ...s,
        bandName: bandNamesOf(s, bands),
        // "Favorite" = the show itself, any of its bands, or its venue is saved. The calendar
        // colors these orange. Shows store the venue's NAME, so venues are matched by name.
        favorite:
          s.saved
          || bandsOf(s, bands).some((b) => b.liked)
          || savedVenueNames.has(s.venue.trim().toLowerCase()),
        // `rsvp` (the show was RSVP'd to) comes from DataProvider; the calendar colors those
        // days in the second favorite color, over the saved color.
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    // STEP 2: keep only shows happening today or later. .filter(...) keeps the items for which
    // the test is true. Text dates can be compared with >= because of their YYYY-MM-DD shape.
    const upcoming = allShows.filter((s) => s.date >= todayKey)
    // Today's shows get their own "Today" box, so Upcoming Shows starts from tomorrow.
    const today = upcoming.filter((s) => s.date === todayKey)
    const afterToday = upcoming.filter((s) => s.date > todayKey)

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
      .map((b) => ({ ...b, nextShow: upcoming.find((s) => showHasBand(s, b.id)) ?? null }))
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

    // Hand back the three results. .slice(0, 5) keeps only the first five items:
    // change the 5 to show more or fewer on the home screen.
    return {
      todayShows: today,
      upcomingShows: afterToday.slice(0, 5),
      spotlightedBands: spotlight.slice(0, 5),
      showsByDate: byDate,
    }
  }, [shows, bands, venues, todayKey])

  // Draw the page. Each component receives the data it needs as "props" (like function arguments).
  return (
    <div className="page home">
      <TodayShows shows={todayShows} />
      <UpcomingShows shows={upcomingShows} />
      <SpotlightedBands bands={spotlightedBands} />
      <Calendar showsByDate={showsByDate} />
    </div>
  )
}

export default HomePage
