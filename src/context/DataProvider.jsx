// ==================================================
// DataProvider: the "storage room" for the whole app's data.
//
// It keeps the lists of shows, bands, and venues, plus the user's profile, and shares
// them (and the functions that change them) with every component inside it.
// Any component can read them by calling useData() (see DataContext.js).
//
// IMPORTANT: the data only lives in the browser's memory. Refreshing the page resets
// everything back to the placeholder data. A real app would save to a server instead.
// ==================================================

// useState = "remember a value between redraws". useMemo = "remember a calculated result".
import { useMemo, useState } from 'react'
// The shared "channel" that this file puts data into (created in DataContext.js).
import { DataContext } from './DataContext'
// The fake starting data.
import { BANDS, PROFILE, SHOWS, VENUES } from '../data/placeholderData'
// A helper that creates unique ids for new items.
import { makeId } from '../utils/ids'

// TODO: replace the useState starting values and the add* functions with real API calls.
//
// `children` is whatever is placed between <DataProvider> and </DataProvider>
// (in App.jsx that's the entire app).
// Returns a function that copies a list, applying `changes` to the item whose id matches.
// .map builds a NEW list, so we never change the shared data directly.
const replaceById = (id, changes) => (list) =>
  list.map((item) => (item.id === id ? { ...item, ...changes } : item))

function DataProvider({ children }) {
  // Each line below creates one piece of remembered data.
  //   const [thing, setThing] = useState(startingValue)
  //   - `thing`    : the current value (read it anywhere)
  //   - `setThing` : the function to replace it (this also makes React redraw the screen)
  // Never change `thing` directly (like thing.push(...)); always call setThing with a NEW value.
  const [shows, setShows] = useState(SHOWS)
  const [bands, setBands] = useState(BANDS)
  const [venues, setVenues] = useState(VENUES)
  const [profile, setProfile] = useState(PROFILE)

  // Bundle everything we want to share into one object called `value`.
  // useMemo makes React reuse the same object until one of the items in the list at the
  // bottom ([shows, bands, venues, profile]) changes. Without it, a new object would be
  // created on every redraw and every component using the data would redraw needlessly.
  const value = useMemo(
    () => ({
      // ----- The data itself (read-only for components) -----
      shows,
      bands,
      venues,
      profile,

      // ----- Functions components call to change the data -----

      // addShow(show): `prev` is the current list of shows.
      //   [...prev, newItem] builds a NEW list: everything in `prev`, then the new item at the end.
      //   { ...show, id: ..., saved: false } builds a NEW object: all fields of `show`, plus a
      //   freshly made id and saved set to false. makeId('s') gives ids like "s" + random text.
      addShow: (show) => setShows((prev) => [...prev, { ...show, id: makeId('s'), saved: false }]),

      // Same idea for bands. New bands start as not liked.
      addBand: (band) => setBands((prev) => [...prev, { ...band, id: makeId('b'), liked: false }]),

      // Same idea for venues. New venues start as not saved.
      addVenue: (venue) => setVenues((prev) => [...prev, { ...venue, id: makeId('v'), saved: false }]),
      // updateBand('b2', { description: 'New text' }) changes only the fields given.
      // TODO: send as a request for review instead of changing straight away
      updateShow: (id, changes) => setShows(replaceById(id, changes)),
      updateBand: (id, changes) => setBands(replaceById(id, changes)),
      updateVenue: (id, changes) => setVenues(replaceById(id, changes)),

      // updateProfile({ bio: 'Hi' }) keeps the old profile but overwrites only the fields given.
      // In { ...prev, ...changes } the later spread (changes) wins when both have the same field.
      updateProfile: (changes) => setProfile((prev) => ({ ...prev, ...changes })),
    }),
    // The "dependency list": only rebuild `value` when one of these changes.
    [shows, bands, venues, profile],
  )

  // Provide `value` to everything inside. Any component below this point can now call
  // useData() and receive it.
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider
