import { useMemo, useState } from 'react'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Footer from './components/Footer'
import UpcomingShows from './components/UpcomingShows'
import SpotlightedBands from './components/SpotlightedBands'
import Calendar from './components/Calendar'
import { BANDS, SHOWS } from './data/placeholderData'
import { toKey } from './utils/dates'
import './App.css'
 
function App() {
  const [menuOpen, setMenuOpen] = useState(false)
 
  const { upcomingShows, spotlightedBands, showsByDate } = useMemo(() => {
    const todayKey = toKey(new Date())
    const bandById = Object.fromEntries(BANDS.map((b) => [b.id, b]))
 
    // Attach band name + liked flag to every show, sorted soonest first
    const allShows = SHOWS.map((s) => ({
      ...s,
      bandName: bandById[s.bandId]?.name ?? 'Unknown band',
      liked: Boolean(bandById[s.bandId]?.liked),
    })).sort((a, b) => a.date.localeCompare(b.date))
 
    const upcoming = allShows.filter((s) => s.date >= todayKey)
 
    // Liked bands, those with an upcoming show first (soonest first)
    const spotlight = BANDS.filter((b) => b.liked)
      .map((b) => ({ ...b, nextShow: upcoming.find((s) => s.bandId === b.id) ?? null }))
      .sort((a, b) => {
        if (a.nextShow && b.nextShow) return a.nextShow.date.localeCompare(b.nextShow.date)
        if (a.nextShow) return -1
        if (b.nextShow) return 1
        return 0
      })
 
    const byDate = {}
    allShows.forEach((s) => {
      ;(byDate[s.date] ||= []).push(s)
    })
 
    return {
      upcomingShows: upcoming.slice(0, 3),
      spotlightedBands: spotlight.slice(0, 3),
      showsByDate: byDate,
    }
  }, [])
 
  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <Header title="Madison Music" onMenuClick={() => setMenuOpen(true)} />
 
      <main className="home">
        <UpcomingShows shows={upcomingShows} />
        <SpotlightedBands bands={spotlightedBands} />
        <Calendar showsByDate={showsByDate} />
      </main>
 
      <Footer />
    </div>
  )
}
 
export default App