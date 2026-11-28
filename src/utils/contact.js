// Helpers for band and venue contacts (social media, website, email).
//
// A band or venue can have SEVERAL contacts. The database's `contact` column holds a list:
//   [{ type: 'Instagram', handle: '@yolk' }, { type: 'Website', handle: 'yolk.com' }]
// Older entries hold a single { type, handle } object; contactsOf() handles both.

// One blank contact row: no type picked yet ("Select social media"), no handle.
export const EMPTY_CONTACT = { type: '', handle: '' }

// Every contact of a band or venue as a list (empty list when there are none).
export function contactsOf(item) {
  const value = item?.contact
  const list = Array.isArray(value) ? value : value ? [value] : []
  return list.filter((c) => c && c.handle?.trim())
}

// The rows a form filled in, ready to save: spaces trimmed, empty rows dropped.
export function cleanContacts(rows) {
  return rows
    .map((c) => ({ type: c.type, handle: c.handle.trim() }))
    .filter((c) => c.handle)
}

// For a form's submit handler: a message to show if a handle was typed without picking its
// type, or null when every row is fine (empty rows are fine).
export function contactProblem(rows) {
  if (rows.some((c) => c.handle.trim() && !c.type)) {
    return 'Please pick which social media (or website/email) each contact is for.'
  }
  return null
}

// Where each social site keeps a user's page. `{user}` is replaced by the username.
const PROFILE_URLS = {
  Instagram: 'https://www.instagram.com/{user}/',
  TikTok: 'https://www.tiktok.com/@{user}',
  X: 'https://x.com/{user}',
  Facebook: 'https://www.facebook.com/{user}',
}

// contactUrl: the web address a contact opens, or null if there's nothing to open.
//   Instagram/TikTok/X/Facebook - the profile page for the handle ("@yolkband" -> .../yolkband).
//                                 If a full link was typed instead, that link is used as is.
//                                 A username that doesn't exist is left to the site to report.
//   Website                     - the link, with https:// added if it was left off
//   Email                       - a mailto: link, which opens a new email in the user's email app
export function contactUrl(contact) {
  const handle = contact?.handle?.trim()
  if (!handle || !contact.type) return null
  const isLink = /^https?:\/\//i.test(handle)

  if (contact.type === 'Email') return `mailto:${handle.replace(/^mailto:/i, '')}`
  if (contact.type === 'Website') return isLink ? handle : `https://${handle}`

  const pattern = PROFILE_URLS[contact.type]
  if (!pattern) return null
  if (isLink) return handle
  // "www.instagram.com/yolk" typed without https://
  if (/^(www\.)?[a-z0-9-]+\.(com|net)\//i.test(handle)) return `https://${handle}`
  const user = handle.replace(/^@/, '').split(/[/?#\s]/)[0]
  return user ? pattern.replace('{user}', encodeURIComponent(user)) : null
}
