import { supabase } from './supabase'

// Uploads an image file to the 'photos' storage bucket and returns its public web address.
export async function uploadPhoto(file) {
  // A random file name, so two uploads never overwrite each other.
  const extension = file.name.split('.').pop()
  const path = `${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage.from('photos').upload(path, file)
  if (error) throw error
  return supabase.storage.from('photos').getPublicUrl(path).data.publicUrl
}

// Takes the list from PhotoManager ({ url, file } objects), uploads the NEW photos
// (the ones with a file) and returns the final list of web addresses, in the same order.
// Promise.all uploads them all at the same time instead of one after another.
export async function uploadPhotos(photos) {
  return Promise.all(photos.map((p) => (p.file ? uploadPhoto(p.file) : p.url)))
}

// Saves a request for an admin to review.
//   kind     - 'show', 'band' or 'venue'
//   action   - 'new', 'update' or 'photo'
//   targetId - the id of the existing item (leave out for 'new')
//   data     - the submitted fields, using the DATABASE column names
// The database sets status to 'pending' by itself.
export async function submitRequest({ kind, action, targetId = null, data }) {
  const { error } = await supabase
    .from('requests')
    .insert({ kind, action, target_id: targetId, data })
  if (error) throw error
}
