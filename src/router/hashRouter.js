// ---------------------------------------------------------------------------
// hashRouter.js: our own tiny "router". A router decides WHICH PAGE to show based on the URL.
//
// A React app is really ONE web page. To fake having many pages we swap the content shown
// depending on the URL. We use the URL's "hash", the part after the # symbol:
//     https://mysite.com/#/shows      ->  the Shows page
//     https://mysite.com/#/bands/b2   ->  the page for the band with id "b2"
// Why the hash?
//   - Changing only the hash never reloads the page.
//   - The browser's Back/Forward buttons keep working automatically.
//   - It works when the site lives in a sub-folder (like your course folder), with no
//     special server setup.
// ---------------------------------------------------------------------------

// A hook that lets React watch for changes in something OUTSIDE of React (the browser's URL).
import { useSyncExternalStore } from 'react'

// Reads the current path out of the browser's address.
// Example: for ".../#/shows", window.location.hash is "#/shows".
function getPath() {
  // .replace(/^#/, '') removes a # at the very start of the text, leaving "/shows".
  const path = window.location.hash.replace(/^#/, '')
  // If the hash is empty (just the plain site address) treat it as the home page, "/".
  // `a || b` means "use a, unless it's empty, then use b".
  return path || '/'
}

// ---------------------------------------------------------------------------
// Remembering the PREVIOUS page.
// Detail pages (band, venue, show) use this so their "Back" link can return you to the page
// you actually came from, instead of always going to the same list.
//
// `currentPath` is the page we are on now; `previousPath` is the page we were on before it.
// They are module-level variables (they live as long as the site is open, and reset on refresh).
// This listener is registered as soon as this file loads, which is BEFORE React's own listeners,
// so previousPath is already up to date by the time any component redraws.
// ---------------------------------------------------------------------------
let currentPath = getPath()
let previousPath = null // null = "we don't know" (for example, the site was opened directly on this page)

function rememberPath() {
  const next = getPath()
  // Only count it as a page change if the path really is different.
  if (next !== currentPath) {
    previousPath = currentPath
    currentPath = next
  }
}
window.addEventListener('hashchange', rememberPath)

// getPreviousPath() returns the page we came from, like '/shows', or null if unknown.
export function getPreviousPath() {
  return previousPath
}

// Tells the browser: "call `callback` every time the hash changes".
// useSyncExternalStore (below) provides the callback; we just have to hook it up.
function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  // Return a cleanup function. React calls it when it no longer needs updates,
  // and it stops the listening so nothing is left running.
  return () => window.removeEventListener('hashchange', callback)
}

// usePath(): a hook that returns the current path, like "/shows".
// The important part: whenever the URL changes, the component that called usePath()
// is automatically redrawn with the new path. That is what makes pages switch.
//   - 1st argument: how to listen for changes
//   - 2nd argument: how to read the current value
//   - 3rd argument: the value to use if there's no browser (we never need it, but React asks)
export function usePath() {
  return useSyncExternalStore(subscribe, getPath, () => '/')
}

// navigate('/shows') jumps to another page from code, for example after a form is submitted.
// Setting the hash makes the browser fire "hashchange", which usePath() notices.
export function navigate(path) {
  window.location.hash = path
}

// ---------------------------------------------------------------------------
// VISIT HISTORY: remembering which pages the user has been on.
//
// The browser knows its own Back button history, but it will not tell JavaScript what the
// previous page was. We want a "Back to ..." link on the band, venue and show pages that
// says exactly where it will go ("Back to Home", "Back to My Music", ...). So we keep our
// own list of pages visited, called `visited`. The LAST item is the page being shown now,
// and the item before it is the previous page.
//
//   Example: Home -> My Music -> Imagine Dragons gives ['/', '/my-music', '/bands/b2'].
//   From the band page, getBackTarget() returns '/my-music'.
//
// If the person opens a page directly (a bookmark, a pasted link), the list has just one
// item, there is no previous page, and the caller falls back to a sensible default.
// ---------------------------------------------------------------------------

// The list itself. It starts with the page that was open when the site first loaded.
const visited = [getPath()]

// Set to true by goBack() so the next URL change is not mistaken for a brand new visit.
let goingBack = false

// Runs every time the URL hash changes and keeps `visited` up to date.
function recordVisit() {
  const path = getPath()

  // goBack() has already removed the page we left, so there is nothing more to record.
  if (goingBack) {
    goingBack = false
    return
  }
  // Same page as before (for example a duplicate event): ignore it.
  if (visited[visited.length - 1] === path) return
  // The new page is the one just BEFORE the current one, so the person used the browser's own
  // Back button (or went back to that page by a link). Drop the current page from the list
  // instead of adding to it, so the list matches where they really are.
  if (visited.length >= 2 && visited[visited.length - 2] === path) {
    visited.pop()
    return
  }
  // Otherwise it is a normal new visit: add it to the end.
  visited.push(path)
  // Keep the list from growing forever: forget the oldest entry once there are 50.
  if (visited.length > 50) visited.shift()
}

// Start listening as soon as this file loads. This is deliberately done at the top level
// (not inside a React component) so it is registered BEFORE React starts listening to
// the same event. That guarantees `visited` is already up to date by the time pages redraw.
window.addEventListener('hashchange', recordVisit)

// getBackTarget(): the previous page's path (like '/my-music'), or null if there isn't one.
export function getBackTarget() {
  return visited.length >= 2 ? visited[visited.length - 2] : null
}

// goBack(): go to the previous page and remove the current page from the history.
// Returns true if it went somewhere, false if there was no previous page.
// (A normal link to the previous page would ADD a new entry instead, and then pressing
// "Back" again would bounce you between two pages forever. This avoids that.)
export function goBack() {
  if (visited.length < 2) return false
  visited.pop() // forget the page we are leaving
  goingBack = true // tell recordVisit() not to record the jump we are about to make
  window.location.hash = visited[visited.length - 1] // go to the page now at the end of the list
  return true
}

// matchRoute(routes, path) finds which route fits the current path.
//   routes: the list from App.jsx, like [{ path: '/shows', ... }, { path: '/bands/:id', ... }]
//   path:   the current URL path, like "/bands/b2"
// It returns { route, params } for the first route that fits, or null if none do.
//   `params` holds the values of any ":name" parts. Example: '/bands/:id' matched against
//   '/bands/b2' gives params = { id: 'b2' }.
export function matchRoute(routes, path) {
  // Cut the path into pieces at each "/". "/bands/b2" becomes ['', 'bands', 'b2'].
  // .filter(Boolean) throws away empty pieces, leaving ['bands', 'b2'].
  const pathParts = path.split('/').filter(Boolean)

  // Try each route in order. (for...of walks through a list one item at a time.)
  for (const route of routes) {
    // Cut the route's pattern into pieces the same way: '/bands/:id' -> ['bands', ':id']
    const patternParts = route.path.split('/').filter(Boolean)

    // A different number of pieces can never match ('/bands' vs '/bands/b2'), so skip to
    // the next route. `continue` means "stop this round of the loop and start the next".
    if (patternParts.length !== pathParts.length) continue

    // This will collect values for ":name" parts, e.g. { id: 'b2' }.
    const params = {}

    // .every() checks each pattern piece in turn and stops early if one returns false.
    // `part` is the pattern piece and `i` is its position, so pathParts[i] is the matching
    // piece of the real URL.
    const isMatch = patternParts.every((part, i) => {
      if (part.startsWith(':')) {
        // A ":something" piece matches ANY text. Save the real text under that name.
        //   part.slice(1) removes the ":" ("id"); decodeURIComponent turns things like
        //   "%20" back into a space.
        params[part.slice(1)] = decodeURIComponent(pathParts[i])
        return true
      }
      // A normal piece must be exactly equal to the URL's piece.
      return part === pathParts[i]
    })

    // Every piece fit: this is our route. Hand back the route and its saved values.
    if (isMatch) return { route, params }
  }

  // We checked every route and none fit. The caller will show the "not found" page.
  return null
}