// The top-level component. It decides WHICH PAGE to show based on the URL.
// Layout is the parent route: it draws the header, sidebar and footer, and its
// <Outlet /> shows whichever child page matches the URL.
// TO ADD A PAGE: create it in src/pages, import it below, and add a <Route>.

import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import DataProvider from './context/DataProvider'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ShowsPage from './pages/ShowsPage'
import BandsPage from './pages/BandsPage'
import VenuesPage from './pages/VenuesPage'
import DetailPage from './pages/DetailPage'
import ShowDetailPage from './pages/ShowDetailPage'
import ProfilePage from './pages/ProfilePage'
import CommunityPage from './pages/CommunityPage'
import AddMusicPage from './pages/AddMusicPage'
import AddShowPage from './pages/AddShowPage'
import AddBandPage from './pages/AddBandPage'
import AddVenuePage from './pages/AddVenuePage'
import UpdateInfoPage from './pages/UpdateInfoPage'
import AddPhotosPage from './pages/AddPhotosPage'
import RemoveRequestPage from './pages/RemoveRequestPage'
import AdminPage from './pages/AdminPage'
import LoginPage from './pages/LoginPage'
import MyRequestsPage from './pages/MyRequestsPage'
import NotFoundPage from './pages/NotFoundPage'
import './App.css'

// The Add Music forms: [address under /add-music, the form]. The `key` makes React start a
// fresh form when you switch kinds.
const FORM_ROUTES = [
  ['show', <AddShowPage />],
  ['band', <AddBandPage />],
  ['venue', <AddVenuePage />],
  ['show/update', <UpdateInfoPage key="show" kind="show" />],
  ['band/update', <UpdateInfoPage key="band" kind="band" />],
  ['venue/update', <UpdateInfoPage key="venue" kind="venue" />],
  ['show/photos', <AddPhotosPage key="show" kind="show" />],
  ['band/photos', <AddPhotosPage key="band" kind="band" />],
  ['venue/photos', <AddPhotosPage key="venue" kind="venue" />],
  ['show/remove', <RemoveRequestPage key="show" kind="show" />],
  ['band/remove', <RemoveRequestPage key="band" kind="band" />],
  ['venue/remove', <RemoveRequestPage key="venue" kind="venue" />],
]

function App() {
  // A form opened from another page (like the + next to the search on Bands) carries that
  // page along as `background`. The app keeps drawing the background page, and draws the
  // form's popup on top of it, so you never leave the page you were on. Opened any other
  // way (from Add Music, or a pasted link), the form shows over the Add Music page instead.
  const location = useLocation()
  const background = location.state?.background

  return (
    // DataProvider shares the app's data (shows, bands, venues, profile) with every page.
    <DataProvider>
      <Routes location={background ?? location}>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="shows" element={<ShowsPage />} />
          <Route path="shows/:id" element={<ShowDetailPage />} />
          <Route path="bands" element={<BandsPage />} />
          <Route path="bands/:id" element={<DetailPage kind="band" />} />
          <Route path="venues" element={<VenuesPage />} />
          <Route path="venues/:id" element={<DetailPage kind="venue" />} />
          {/* My Music is now part of the Profile page: the old address scrolls down to it. */}
          <Route path="my-music" element={<Navigate to="/profile" replace state={{ scrollTo: 'my-music' }} />} />
          <Route path="profile" element={<ProfilePage />} />
          {/* Someone else's profile (read-only), from Community or a follower list. */}
          <Route path="u/:userId" element={<ProfilePage />} />
          <Route path="community" element={<CommunityPage />} />
          {/* The Add Music page. The forms below are "child" routes: they open as a popup on
              top of it (AddMusicPage draws them where its <Outlet /> is). */}
          {/* The Add Music page. The forms are "child" routes: they open as a popup on top of
              it (AddMusicPage draws them where its <Outlet /> is). */}
          <Route path="add-music" element={<AddMusicPage />}>
            {FORM_ROUTES.map(([path, element]) => <Route key={path} path={path} element={element} />)}
          </Route>
          <Route path="admin" element={<AdminPage />} />
          <Route path="my-requests" element={<MyRequestsPage />} />
          <Route path="login" element={<LoginPage key="login" mode="login" />} />
          <Route path="create-account" element={<LoginPage key="create" mode="create" />} />
          {/* "*" matches any URL not listed above. */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>

      {/* The form popup over the background page (only when a form was opened from one). */}
      {background && (
        <Routes>
          {FORM_ROUTES.map(([path, element]) => (
            <Route key={path} path={`/add-music/${path}`} element={element} />
          ))}
        </Routes>
      )}
    </DataProvider>
  )
}

export default App
