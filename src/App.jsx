// The top-level component. It decides WHICH PAGE to show based on the URL.
// Layout is the parent route: it draws the header, sidebar and footer, and its
// <Outlet /> shows whichever child page matches the URL.
// TO ADD A PAGE: create it in src/pages, import it below, and add a <Route>.

import { Route, Routes } from 'react-router-dom'
import DataProvider from './context/DataProvider'
import Layout from './components/Layout'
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
import UpdateInfoPage from './pages/UpdateInfoPage'
import AddPhotosPage from './pages/AddPhotosPage'
import RemoveRequestPage from './pages/RemoveRequestPage'
import AdminPage from './pages/AdminPage'
import NotFoundPage from './pages/NotFoundPage'
import './App.css'

function App() {
  return (
    // DataProvider shares the app's data (shows, bands, venues, profile) with every page.
    <DataProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="shows" element={<ShowsPage />} />
          <Route path="shows/:id" element={<ShowDetailPage />} />
          <Route path="bands" element={<BandsPage />} />
          <Route path="bands/:id" element={<DetailPage kind="band" />} />
          <Route path="venues" element={<VenuesPage />} />
          <Route path="venues/:id" element={<DetailPage kind="venue" />} />
          <Route path="my-music" element={<MyMusicPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="add-music" element={<AddMusicPage />} />
          <Route path="add-music/show" element={<AddShowPage />} />
          <Route path="add-music/band" element={<AddBandPage />} />
          <Route path="add-music/venue" element={<AddVenuePage />} />
          {/* The `key` makes React start a fresh form when you switch kinds. */}
          <Route path="add-music/show/update" element={<UpdateInfoPage key="show" kind="show" />} />
          <Route path="add-music/band/update" element={<UpdateInfoPage key="band" kind="band" />} />
          <Route path="add-music/venue/update"
            element={<UpdateInfoPage key="venue" kind="venue" />} />
          <Route path="add-music/show/photos" element={<AddPhotosPage key="show" kind="show" />} />
          <Route path="add-music/band/photos" element={<AddPhotosPage key="band" kind="band" />} />
          <Route path="add-music/venue/photos"
            element={<AddPhotosPage key="venue" kind="venue" />} />
          <Route path="add-music/show/remove" element={<RemoveRequestPage key="show" kind="show" />} />
          <Route path="add-music/band/remove" element={<RemoveRequestPage key="band" kind="band" />} />
          <Route path="add-music/venue/remove"
            element={<RemoveRequestPage key="venue" kind="venue" />} />
          <Route path="admin" element={<AdminPage />} />
          {/* "*" matches any URL not listed above. */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </DataProvider>
  )
}

export default App
