// The top-level component. It decides WHICH PAGE to show based on the URL,
// and wraps every page in the shared layout (header, sidebar, footer).

import DataProvider from './context/DataProvider'
import Layout from './components/Layout'
import { matchRoute, usePath } from './router/hashRouter'
import HomePage from './pages/HomePage'
import ShowsPage from './pages/ShowsPage'
import BandsPage from './pages/BandsPage'
import VenuesPage from './pages/VenuesPage'
import DetailPage from './pages/DetailPage'
import ShowDetailPage from './pages/ShowDetailPage'
import MyMusicPage from './pages/MyMusicPage'
import ProfilePage from './pages/ProfilePage'
import AddMusicPage from './pages/AddMusicPage'
import AddShowPage from './pages/AddShowPage'
import AddBandPage from './pages/AddBandPage'
import AddVenuePage from './pages/AddVenuePage'
import NotFoundPage from './pages/NotFoundPage'
import './App.css' // The main stylesheet for the whole app

// The list of pages. Each entry says "when the URL is `path`, draw this page".
// A part starting with ':' (like ':id') is a placeholder: the URL /bands/b2
// matches '/bands/:id' and passes id = 'b2' into the page function.
// TO ADD A PAGE: add a line here (and see the how-to in DOCUMENTATION.md).
const ROUTES = [
  { path: '/', page: () => <HomePage /> },
  { path: '/shows', page: () => <ShowsPage /> },
  { path: '/shows/:id', page: ({ id }) => <ShowDetailPage id={id} /> },
  { path: '/bands', page: () => <BandsPage /> },
  { path: '/bands/:id', page: ({ id }) => <DetailPage kind="band" id={id} /> },
  { path: '/venues', page: () => <VenuesPage /> },
  { path: '/venues/:id', page: ({ id }) => <DetailPage kind="venue" id={id} /> },
  { path: '/my-music', page: () => <MyMusicPage /> },
  { path: '/profile', page: () => <ProfilePage /> },
  { path: '/add-music', page: () => <AddMusicPage /> },
  { path: '/add-music/show', page: () => <AddShowPage /> },
  { path: '/add-music/band', page: () => <AddBandPage /> },
  { path: '/add-music/venue', page: () => <AddVenuePage /> },
]

function App() {
  // usePath() gives the current URL (like '/shows') and re-draws this component whenever it changes.
  const path = usePath()
  // Look for a route in the list that fits the URL. `match` is null if none does.
  const match = matchRoute(ROUTES, path)

  return (
    // DataProvider shares the app's data (shows, bands, venues, profile) with everything inside it.
    <DataProvider>
      {/* Layout draws the header, sidebar and footer around the page. */}
      <Layout path={path}>
        {/* If a route matched, draw its page (passing along any :id values). Otherwise show "not found". */}
        {match ? match.route.page(match.params) : <NotFoundPage />}
      </Layout>
    </DataProvider>
  )
}

export default App