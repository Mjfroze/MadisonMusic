// ---------------------------------------------------------------------------
// Link.jsx: components for links that move between our pages.
//
// Use these instead of writing <a href="..."> yourself. They are very small because
// our router uses the URL hash: a link to "#/shows" makes the browser change the hash
// by itself, which is the signal that switches the page (see hashRouter.js).
// ---------------------------------------------------------------------------

import { usePath } from './hashRouter'

// <Link to="/shows">Shows</Link> renders <a href="#/shows">Shows</a>.
//   `to` is the page to go to.
//   `...props` collects every OTHER attribute given (className, onClick, aria-label, and the
//   link text itself, called `children`) and passes them straight onto the <a> tag,
//   so we don't have to list each one.
export function Link({ to, ...props }) {
  return <a href={`#${to}`} {...props} />
}

// NavLink is a Link that knows when it points at the page you're currently on.
// In that case it adds the CSS class "active", which the stylesheet uses to make the
// sidebar's current page bold.
export function NavLink({ to, className = '', ...props }) {
  // Compare this link's target with the current page. (usePath() also makes this link redraw
  // whenever the page changes, so the highlight always stays correct.)
  const active = usePath() === to
  return (
    <a
      href={`#${to}`}
      // Build the class text: keep any className that was passed, add " active" when current.
      // .trim() removes a stray space at the start when there was no other class.
      className={`${className}${active ? ' active' : ''}`.trim()}
      // aria-current is invisible to sighted users; it tells screen readers "this is the current page".
      // `undefined` means "leave the attribute off".
      aria-current={active ? 'page' : undefined}
      {...props}
    />
  )
}