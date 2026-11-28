// "Context" lets many components share data without passing it down through every level.
// This file creates the shared channel and a small hook for reading from it.

import { createContext, useContext } from 'react'

// The channel itself. DataProvider.jsx puts data into it.
export const DataContext = createContext(null)

// Components call this to read the shared data:
//   const { shows, bands, venues, profile } = useData()
export function useData() {
  const value = useContext(DataContext)
  // If this is null, the component is being used outside <DataProvider>, which is a mistake.
  if (!value) throw new Error('useData must be used inside <DataProvider>')
  return value
}
