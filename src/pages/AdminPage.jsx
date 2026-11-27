// ==================================================
// AdminPage: where admins approve or deny requests. Reached at /#/admin.
// Logged out -> login form. Logged in but not an admin -> a message.
// Admin -> two tabs:
//   Pending - every pending request, oldest first, as color-coded cards in a grid
//             (show red, band orange, venue blue), with a summary bar and filters by kind
//             and by type. Updates show what the item has NOW next to what's requested.
//   History - requests approved or denied in the last 30 days, with who reviewed them.
//             Denied ones can be re-opened.
// The Filter button opens a small popup to narrow the list by Category and Request Type.
// Results appear as short messages at the bottom of the screen (utils/toast.js), and Deny /
// removals ask "are you sure?" inside the card instead of in a browser pop-up.
// ==================================================

import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAdmin } from '../hooks/useAdmin'
import { useData } from '../context/DataContext'
import { deleteItem } from '../lib/admin'
import { errorMessage } from '../lib/requests'
import { photosOf } from '../utils/photos'
import { NO_BAND, bandIdsOf, bandNamesOf } from '../utils/shows'
import { formatShortDate } from '../utils/dates'
import { showToast } from '../utils/toast'
import { nameForEmail } from '../utils/team'
import MMLogo from '../components/MMLogo'
import SocialLogo from '../components/SocialLogo'

const ACTION_LABELS = { new: 'New', update: 'Update', photo: 'Photo', delete: 'Remove' }

// The filter tabs. `test` says whether a request belongs in that tab.
const KIND_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'show', label: 'Shows', test: (r) => r.kind === 'show' },
  { key: 'band', label: 'Bands', test: (r) => r.kind === 'band' },
  { key: 'venue', label: 'Venues', test: (r) => r.kind === 'venue' },
]
const ACTION_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'new', label: 'New', test: (r) => r.action === 'new' },
  { key: 'update', label: 'Updates', test: (r) => r.action === 'update' },
  { key: 'photo', label: 'Photos', test: (r) => r.action === 'photo' },
  { key: 'delete', label: 'Removals', test: (r) => r.action === 'delete' },
]

// Readable names for the fields a request can carry.
const FIELD_LABELS = {
  name: 'Name', genre: 'Genre', description: 'Description', price: 'Price', date: 'Date',
  venue: 'Venue', tags: 'Tags', contact: 'Contacts', band_id: 'Headliner', band_ids: 'Bands',
  images: 'Photos', reason: 'Reason',
}
const labelFor = (field, req) => {
  if (field === 'images' && req.action === 'photo') return 'Requested photos'
  return FIELD_LABELS[field] ?? field.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

// How long ago a date was, in whole days ("today", "1 day", "3 days").
function daysAgo(iso) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return days <= 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`
}

// Turns one plain submitted value into readable text.
function formatValue(value) {
  if (Array.isArray(value)) return value.join(', ') || '(none)'
  return value || '(empty)'
}

// How long the history tab looks back.
const HISTORY_DAYS = 30

function AdminPage() {
  const { session, isAdmin, checking } = useAdmin()
  const { shows, bands, venues, refresh } = useData()
  const [requests, setRequests] = useState([])
  const [history, setHistory] = useState([])
  const [tab, setTab] = useState('pending') // 'pending' or 'history'
  const [kindFilter, setKindFilter] = useState('all')
  const [actionFilter, setActionFilter] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef(null)
  // The request whose card is asking "are you sure?" ({ id, what: 'deny' | 'remove' }), if any.
  const [confirming, setConfirming] = useState(null)
  // Requests that were just handled: their cards fade out before leaving the list.
  const [leaving, setLeaving] = useState([])
  // false once we learn the database has no reviewed_by column yet (see
  // supabase/add_request_reviewer.sql); then only the status is saved.
  const [canSaveReviewer, setCanSaveReviewer] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')

  // Load the pending requests, and the last 30 days of handled ones, once we know this is an admin.
  useEffect(() => {
    if (!isAdmin) return undefined
    let ignore = false
    supabase
      .from('requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (error) console.error(error.message)
        if (!ignore) setRequests(data ?? [])
      })
    const since = new Date(Date.now() - HISTORY_DAYS * 86400000).toISOString()
    supabase
      .from('requests')
      .select('*')
      .in('status', ['approved', 'denied'])
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error(error.message)
        // Most recently reviewed first (older rows without reviewed_at use when they were sent).
        const sorted = [...(data ?? [])].sort((a, b) =>
          (b.reviewed_at ?? b.created_at).localeCompare(a.reviewed_at ?? a.created_at))
        if (!ignore) setHistory(sorted)
      })
    return () => {
      ignore = true
    }
  }, [isAdmin])

  // While the filter popup is open, close it on Escape or a click outside it.
  useEffect(() => {
    if (!filterOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setFilterOpen(false)
    }
    const onPointerDown = (e) => {
      if (!filterRef.current?.contains(e.target)) setFilterOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [filterOpen])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setLoginError(error.message)
  }

  // A readable name for what a request is about.
  const bandName = (id) => bands.find((b) => b.id === id)?.name ?? NO_BAND
  const nameFor = (req) => {
    if (req.action === 'new') {
      return req.kind === 'show' ? `${bandNamesOf(req.data, bands)} @ ${req.data.venue}` : req.data.name
    }
    const item = targetOf(req)
    if (!item) return 'Unknown item'
    return req.kind === 'show' ? `${bandNamesOf(item, bands)} @ ${item.venue}` : item.name
  }

  // The existing show/band/venue a request is about (undefined for 'new' requests).
  const targetOf = (req) => {
    const list = { show: shows, band: bands, venue: venues }[req.kind]
    return list.find((x) => x.id === req.target_id)
  }

  // A row of small pictures (used for photo lists).
  const renderPhotos = (urls) =>
    urls.length === 0 ? '(no photos)' : (
      <div className="admin__images">
        {urls.map((url, i) => <img key={`${url}-${i}`} src={url} alt={`Photo ${i + 1}`} className="admin__image" />)}
      </div>
    )

  // Contacts as their logos + handles, like on band and venue pages.
  const renderContacts = (value) => {
    const list = (Array.isArray(value) ? value : value ? [value] : []).filter((c) => c?.handle)
    if (list.length === 0) return '(none)'
    return (
      <ul className="admin__contacts">
        {list.map((c, i) => (
          <li key={`${c.type}-${i}`}><SocialLogo type={c.type} size={16} /> {c.handle}</li>
        ))}
      </ul>
    )
  }

  // Shows one field's value readably: photos as pictures, band ids as names, dates as 12/1/2026,
  // contacts with their logos.
  const renderValue = (field, value) => {
    if (field === 'images' && Array.isArray(value)) return renderPhotos(value)
    if (field === 'image' && value) return <img src={value} alt="Submitted" className="admin__image" />
    if (field === 'band_id') return value ? bandName(value) : '(none)'
    if (field === 'band_ids' && Array.isArray(value)) return value.map(bandName).join(', ')
    if (field === 'contact') return renderContacts(value)
    if (field === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return formatShortDate(value)
    return formatValue(value)
  }

  // What the item has NOW for a field (for the before/after view of updates).
  const currentValue = (item, field) => {
    if (!item) return undefined
    if (field === 'band_ids') return bandIdsOf(item)
    return item[field]
  }

  // Takes a handled request off the list with a short fade, and adds it to History.
  const finish = (req, status, reviewer) => {
    setConfirming(null)
    setLeaving((ids) => [...ids, req.id])
    setTimeout(() => {
      setRequests((prev) => prev.filter((r) => r.id !== req.id))
      setLeaving((ids) => ids.filter((id) => id !== req.id))
    }, 250)
    setHistory((prev) => [{ ...req, status, ...reviewer }, ...prev])
  }

  // Marks a request approved / denied / pending, recording who did it and when (cleared again
  // when re-opened). Returns the saved reviewer fields, or null if it failed.
  const saveStatus = async (req, status) => {
    const reviewer = status === 'pending'
      ? { reviewed_by: null, reviewed_at: null }
      : { reviewed_by: session.user.email ?? null, reviewed_at: new Date().toISOString() }
    let { error } = await supabase.from('requests')
      .update(canSaveReviewer ? { status, ...reviewer } : { status }).eq('id', req.id)
    // The reviewer columns don't exist yet: save just the status, and stop trying.
    if (error && canSaveReviewer && /reviewed_(by|at)/.test(error.message)) {
      setCanSaveReviewer(false)
      ;({ error } = await supabase.from('requests').update({ status }).eq('id', req.id))
    }
    if (error) {
      showToast(`Couldn’t save that: ${error.message}`, 'error')
      return null
    }
    return reviewer
  }

  const deny = async (req) => {
    const reviewer = await saveStatus(req, 'denied')
    if (reviewer) {
      finish(req, 'denied', reviewer)
      showToast(`Denied: ${nameFor(req)}`)
    }
  }

  // Approving a removal deletes the item (lib/admin.js). Approving anything else copies the
  // request into the real table. Either way the request is then marked approved.
  const approve = async (req) => {
    const name = nameFor(req)
    if (req.action === 'delete') {
      if (targetOf(req)) {
        try {
          await deleteItem(req.kind, req.target_id)
        } catch (err) {
          showToast(errorMessage(err), 'error')
          return
        }
      }
    } else {
      const table = `${req.kind}s` // 'show' -> 'shows', 'band' -> 'bands', 'venue' -> 'venues'
      const { error } =
        req.action === 'new'
          ? await supabase.from(table).insert(req.data)
          : await supabase.from(table).update(req.data).eq('id', req.target_id)
      if (error) {
        showToast(`Couldn’t approve that: ${error.message}`, 'error')
        return
      }
    }
    const reviewer = await saveStatus(req, 'approved')
    if (reviewer) {
      finish(req, 'approved', reviewer)
      showToast(req.action === 'delete' ? `Removed: ${name}` : `Approved: ${name}`, 'success')
      refresh() // reload the public lists so the change shows everywhere
    }
  }

  // Puts a denied request back in the Pending list (History's "Re-open" button).
  const reopen = async (req) => {
    if (!(await saveStatus(req, 'pending'))) return
    setHistory((prev) => prev.filter((r) => r.id !== req.id))
    setRequests((prev) => [...prev, { ...req, status: 'pending' }]
      .sort((a, b) => a.created_at.localeCompare(b.created_at)))
    showToast(`Re-opened: ${nameFor(req)}`)
  }

  const logOut = () => supabase.auth.signOut()

  if (checking) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }

  // The login: the MM logo above a red-strip box, like the boxes on the rest of the site.
  if (!session) {
    return (
      <div className="page admin-login">
        <div className="mm-logo admin-login__logo" aria-hidden="true"><MMLogo /></div>
        <form className="panel panel--outline panel--red admin-login__box" onSubmit={handleLogin}>
          <h2 className="panel__title">Team Login</h2>
          <label className="field">
            <span className="field__label">Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="field">
            <span className="field__label">Password</span>
            <input type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {loginError && <p className="admin__error" role="alert">{loginError}</p>}
          <button type="submit" className="button button--primary form-card__submit">Log in</button>
        </form>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="page">
        <p className="empty-note">This account isn’t an admin.</p>
        <p className="empty-note">
          <button type="button" className="link-button" onClick={logOut}>Log out</button>
        </p>
      </div>
    )
  }

  // ---------- The summary and the filters ----------
  const countOf = (kind) => requests.filter((r) => r.kind === kind).length
  const kindTest = KIND_FILTERS.find((f) => f.key === kindFilter).test
  const actionTest = ACTION_FILTERS.find((f) => f.key === actionFilter).test
  const visible = requests.filter((r) => kindTest(r) && actionTest(r))

  // One section of the filter popup: a heading and its choices as pills, each with a count.
  // Counts follow the OTHER section's choice, so they match what you'd see after picking.
  const filterSection = (title, filters, value, setValue, otherTest) => (
    <fieldset className="admin-filter__section">
      <legend>{title}</legend>
      <div className="admin-filter__options">
        {filters.map((f) => (
          <button key={f.key} type="button" className="browser__filter admin-filter__option"
            aria-pressed={f.key === value} onClick={() => setValue(f.key)}>
            {f.label}{' '}
            <span className="browser__filter-count">{requests.filter((r) => f.test(r) && otherTest(r)).length}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
  // The filters in use, as words ("Bands · Updates"), and how many there are.
  const activeLabels = [
    kindFilter !== 'all' && KIND_FILTERS.find((f) => f.key === kindFilter).label,
    actionFilter !== 'all' && ACTION_FILTERS.find((f) => f.key === actionFilter).label,
  ].filter(Boolean)
  const clearFilters = () => {
    setKindFilter('all')
    setActionFilter('all')
  }

  return (
    <div className="page admin">
      <div className="admin__top">
        {/* Pending / History tabs. */}
        <div className="admin__tabs" role="group" aria-label="Which requests">
          <button type="button" className="admin__tab" aria-pressed={tab === 'pending'}
            onClick={() => setTab('pending')}>Pending ({requests.length})</button>
          <button type="button" className="admin__tab" aria-pressed={tab === 'history'}
            onClick={() => setTab('history')}>History</button>
        </div>
        <button type="button" className="button button--light" onClick={logOut}>Log out</button>
      </div>

      {tab === 'pending' ? (
        <>
          {/* The summary bar: what's waiting, at a glance. */}
          {requests.length > 0 && (
            <p className="admin__summary">
              <strong>{requests.length} pending</strong>
              <span className="admin__dot admin__dot--show">{countOf('show')} show{countOf('show') === 1 ? '' : 's'}</span>
              <span className="admin__dot admin__dot--band">{countOf('band')} band{countOf('band') === 1 ? '' : 's'}</span>
              <span className="admin__dot admin__dot--venue">{countOf('venue')} venue{countOf('venue') === 1 ? '' : 's'}</span>
              <span className="admin__oldest">Oldest: {daysAgo(requests[0].created_at)}</span>
            </p>
          )}

          {/* The Filter button, what's being filtered, and the filter popup. */}
          {requests.length > 0 && (
            <div className="admin-filter" ref={filterRef}>
              <button type="button" className="admin-filter__button" aria-expanded={filterOpen}
                aria-haspopup="dialog" onClick={() => setFilterOpen((o) => !o)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5Z" /></svg>
                Filter
                {activeLabels.length > 0 && <span className="admin-filter__badge">{activeLabels.length}</span>}
              </button>
              {activeLabels.length > 0 ? (
                <p className="admin-filter__showing">
                  Showing: <strong>{activeLabels.join(' · ')}</strong>
                  <button type="button" className="link-button" onClick={clearFilters}>Clear</button>
                </p>
              ) : (
                <p className="admin-filter__showing">Showing all requests</p>
              )}

              {filterOpen && (
                <div className="admin-filter__popup" role="dialog" aria-label="Filter requests">
                  {filterSection('Category', KIND_FILTERS, kindFilter, setKindFilter, actionTest)}
                  {filterSection('Request Type', ACTION_FILTERS, actionFilter, setActionFilter, kindTest)}
                  <div className="admin-filter__footer">
                    <button type="button" className="link-button" onClick={clearFilters}>Clear filters</button>
                    <button type="button" className="button button--primary"
                      onClick={() => setFilterOpen(false)}>Done</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {requests.length === 0 ? (
            <p className="empty-note">All caught up! No requests waiting.</p>
          ) : visible.length === 0 ? (
            <p className="empty-note">No requests match these filters.</p>
          ) : (
            <ul className="admin__list">
              {visible.map((req) => {
                const item = targetOf(req)
                const fields = Object.entries(req.data)
                  .filter(([field]) => !(field === 'image' && 'images' in req.data))
                const asking = confirming?.id === req.id ? confirming.what : null
                return (
                  // Color-coded by what the request is about: show red, band orange, venue blue.
                  <li key={req.id}
                    className={`admin__card admin__card--${req.kind} ${leaving.includes(req.id) ? 'admin__card--leaving' : ''}`}>
                    <p className="admin__meta">
                      <span className="admin__kind">{req.kind} · {ACTION_LABELS[req.action]}</span>
                      {formatShortDate(req.created_at.slice(0, 10))}
                    </p>
                    <h3 className="admin__title">{nameFor(req)}</h3>

                    {req.action === 'update' ? (
                      // Updates: what the item has now next to what's requested; changes highlighted.
                      <table className="admin__compare">
                        <thead>
                          <tr><th scope="col" /><th scope="col">Now</th><th scope="col">Requested</th></tr>
                        </thead>
                        <tbody>
                          {fields.map(([field, value]) => {
                            const now = currentValue(item, field)
                            const changed = JSON.stringify(now ?? null) !== JSON.stringify(value ?? null)
                            return (
                              <tr key={field}>
                                <th scope="row">{labelFor(field, req)}</th>
                                <td>{renderValue(field, now)}</td>
                                <td className={changed ? 'admin__changed' : ''}>{renderValue(field, value)}</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    ) : (
                      <dl className="admin__data">
                        {/* Photo requests: the photos it has NOW above the requested ones. */}
                        {req.action === 'photo' && (
                          <div>
                            <dt>Current photos</dt>
                            <dd>{renderPhotos(photosOf(item))}</dd>
                          </div>
                        )}
                        {fields.map(([field, value]) => (
                          <div key={field}>
                            <dt>{labelFor(field, req)}</dt>
                            <dd>{renderValue(field, value)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    {/* Deny and removals ask "are you sure?" right here in the card. */}
                    {asking ? (
                      <div className="admin__confirm" role="group" aria-label="Confirm">
                        <p>
                          {asking === 'deny'
                            ? 'Deny this request?'
                            : item ? `Remove “${nameFor(req)}” from the site? This can’t be undone.`
                              : 'That item is already gone. Mark this request as done?'}
                        </p>
                        <button type="button" className="button button--danger"
                          onClick={() => (asking === 'deny' ? deny(req) : approve(req))}>
                          {asking === 'deny' ? 'Yes, deny' : 'Yes, remove'}
                        </button>
                        <button type="button" className="button button--light"
                          onClick={() => setConfirming(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="admin__actions">
                        <button type="button" className="button button--primary"
                          onClick={() => (req.action === 'delete'
                            ? setConfirming({ id: req.id, what: 'remove' })
                            : approve(req))}>
                          {req.action === 'delete' ? 'Approve removal' : 'Approve'}
                        </button>
                        <button type="button" className="button button--light"
                          onClick={() => setConfirming({ id: req.id, what: 'deny' })}>Deny</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      ) : (
        // ---------- History: the last 30 days of approved and denied requests ----------
        history.length === 0 ? (
          <p className="empty-note">Nothing approved or denied in the last {HISTORY_DAYS} days.</p>
        ) : (
          <ul className="admin__history">
            {history.map((req) => (
              <li key={req.id} className={`admin__history-row admin__card--${req.kind}`}>
                <span className="admin__kind">{req.kind} · {ACTION_LABELS[req.action]}</span>
                <span className="admin__history-name">{nameFor(req)}</span>
                <span className={`admin__status admin__status--${req.status}`}>{req.status}</span>
                {/* Who approved/denied it, and when (needs supabase/add_request_reviewer.sql). */}
                <span className="admin__history-by">
                  {req.reviewed_by ? <>by <strong>{nameForEmail(req.reviewed_by)}</strong></> : 'by —'}
                </span>
                <span className="admin__history-date">
                  {formatShortDate((req.reviewed_at ?? req.created_at).slice(0, 10))}
                </span>
                {/* Only denied requests can be re-opened: an approved one has already changed the site. */}
                {req.status === 'denied' ? (
                  <button type="button" className="link-button" onClick={() => reopen(req)}>Re-open</button>
                ) : <span />}
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}

export default AdminPage
