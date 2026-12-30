// Helpers for the "new band / venue" fields (see src/components/NewItemFields.jsx).

import { EMPTY_CONTACT, cleanContacts, contactProblem } from './contact'
import { uploadPhotos } from '../lib/requests'

// A blank band / venue: nothing filled in, one empty contact row, no photos.
export const emptyItem = () => ({
  name: '', genre: '', tags: '', description: '',
  city: null, // picked from the city search (see utils/city.js)
  contacts: [EMPTY_CONTACT],
  photos: [], // { url (preview), file } for each; the first is the cover
  hide_saves: false, // "Hide Save Count"
})

// What's wrong with it before sending, or '' if nothing (each contact needs its type picked).
export const itemProblem = (item) => contactProblem(item.contacts)

// The typed-in fields (everything but photos and the hide switch), in DATABASE column names.
// Update Info compares these before and after to send only what changed.
export function itemFieldsData(kind, item) {
  const contacts = cleanContacts(item.contacts)
  return {
    name: item.name.trim(),
    // Bands have a genre; venues have tags, typed as "Cozy, Food available" -> ['Cozy', 'Food available'].
    ...(kind === 'band'
      ? { genre: item.genre.trim() }
      : { tags: item.tags.split(',').map((t) => t.trim()).filter(Boolean) }),
    description: item.description.trim(),
    city: item.city,
    contact: contacts.length ? contacts : null, // every filled-in contact, or null for none
  }
}

// Uploads the photos and returns the request's `data`, in DATABASE column names so approving
// can copy it straight into the bands / venues table.
export async function itemRequestData(kind, item) {
  const images = await uploadPhotos(item.photos)
  return {
    ...itemFieldsData(kind, item),
    images,
    image: images[0] ?? null, // the cover, for anything that still reads `image`
    ...(item.hide_saves && { hide_saves: true }), // only sent when switched on
  }
}
