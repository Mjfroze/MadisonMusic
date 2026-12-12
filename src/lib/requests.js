import { supabase } from './supabase'
import { approveRequest } from './reviews'

// Photos are shrunk to at most this many pixels wide/tall before uploading. Phone photos are
// often 4000px+ and several MB, which is slow to load and can go over the storage bucket's
// size limit. 1600px still looks sharp in the full-width carousels.
const MAX_PHOTO_SIZE = 1600

// A random file name, so two uploads never overwrite each other. crypto.randomUUID only
// exists on https:// or localhost pages, so there is a fallback for testing on a phone over
// the local network
function randomName() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// Shrinks a big photo and turns it into a JPEG. Returns the original file when it is already
// small, is a GIF/SVG (shrinking would break animation/vector art), or the browser can't read
// it (for example an iPhone HEIC photo in Chrome).
async function shrinkPhoto(file) {
  if (/image\/(gif|svg)/.test(file.type)) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_PHOTO_SIZE / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size < 1_500_000) return file // already small enough
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    return blob ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}

// Uploads an image file to the 'photos' storage bucket and returns its public web address.
export async function uploadPhoto(original) {
  const file = await shrinkPhoto(original)
  const extension = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${randomName()}.${extension}`
  const { error } = await supabase.storage
    .from('photos')
    .upload(path, file, { contentType: file.type || 'image/jpeg' })
  if (error) throw error
  return supabase.storage.from('photos').getPublicUrl(path).data.publicUrl
}

// Takes the list from PhotoManager ({ url, file } objects), uploads the NEW photos
// (the ones with a file) and returns the final list of web addresses, in the same order.
// They go up one at a time so a slow connection isn't asked to send them all at once.
export async function uploadPhotos(photos) {
  const urls = []
  for (const p of photos) urls.push(p.file ? await uploadPhoto(p.file) : p.url)
  return urls
}

// DataProvider registers its refresh() here, so a request approved on the spot (below) shows
// up everywhere straight away.
let refreshData = null
export function setDataRefresher(fn) {
  refreshData = fn
}

// Saves a request for review.
//   kind     - 'show', 'band', 'venue', or 'account' (asking to own a band / venue)
//   action   - 'new', 'update', 'photo', 'delete', 'remove_band' (one band off a show) or 'claim'
//   targetId - the id of the existing item (leave out for 'new' and 'claim')
//   data     - the submitted fields, using the DATABASE column names
// The database fills in who sent it, and sets status to 'pending' (see supabase/user_accounts.sql).
//
// When the sender is allowed to approve it themselves (an admin, or the owner of that band /
// venue), it's approved right away, so the change happens now and the request goes to history.
// Returns { autoApproved: true / false }.
export async function submitRequest({ kind, action, targetId = null, data }) {
  const row = { kind, action, target_id: targetId, data }
  // Logged-out visitors can't read requests back (asking for the saved row would fail), and
  // can never approve one, so theirs is just saved.
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const { error } = await supabase.from('requests').insert(row)
    if (error) throw error
    return { autoApproved: false }
  }

  const { data: saved, error } = await supabase.from('requests').insert(row).select().single()
  if (error) throw error

  const { data: canReview } = await supabase.rpc('can_review_request_id', { request_id: `${saved.id}` })
  if (!canReview) return { autoApproved: false }
  await approveRequest(saved)
  await refreshData?.()
  return { autoApproved: true }
}

// The thank-you message after sending a form: says whether it went live or went for review.
//   what     - like 'update' or 'photo changes'
//   doneText - optional message for when it went live (default "Done! Your … is live.")
export function sentMessage({ autoApproved }, what, doneText) {
  const plural = what.endsWith('s')
  if (autoApproved) return doneText ?? `Done! Your ${what} ${plural ? 'are' : 'is'} live.`
  return `Thanks! Your ${what} ${plural ? 'were' : 'was'} sent to the team for review.`
}

// Turns an error from Supabase (or the browser) into a sentence for the "went wrong" alert,
// so people can tell WHY it failed instead of just "try again".
export function errorMessage(err) {
  const text = `${err?.message ?? err ?? ''}`
  if (/maximum allowed size|payload too large|413/i.test(text)) {
    return 'One of the photos is too big to upload.'
  }
  if (/mime type|invalid_mime|not supported/i.test(text)) {
    return 'That file type isn’t allowed. Try a JPG or PNG photo.'
  }
  if (/row-level security|violates|unauthorized|403/i.test(text)) {
    return `The database refused the upload (a Supabase permission/policy problem). Details: ${text}`
  }
  if (/failed to fetch|networkerror|load failed/i.test(text)) {
    return 'Couldn’t reach the server. Check your internet connection.'
  }
  return text || 'Unknown error.'
}
