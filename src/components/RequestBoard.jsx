// ==================================================
// RequestBoard: the list of requests to approve or deny, and their history.
// Used by two pages:
//   AdminPage      (mode="admin") - every request. Tabs: Pending, History, Band request history
//                  (requests bands made themselves), Venue request history (same, venues).
//   MyRequestsPage (mode="owner") - for band / venue owners: requests about their band, venue
//                  and its shows. Tabs: Pending, History.
// Both read and write the same `requests` table, so an approval by an admin shows up for the
// owner too, and the other way round.
//
// Pending: color-coded cards (show red, band orange, venue blue, account gray) with a summary
// bar and filters. Updates show what the item has NOW next to what's requested. Each card says
// who sent it (with a gray "Unverified" tag for accounts whose email isn't verified).
// History: the last 30 days, with who sent and who reviewed each one. Denied requests can be
// re-opened; a band's removal from a show can be undone (by an admin, or by the side that made
// it). When a request is approved, pending ones asking for the same thing are approved with it
// by the database (marked "Matched"), without making the change twice.
// ==================================================

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { useData } from '../context/DataContext'
import {
  AlreadyHandledError, HISTORY_DAYS, approveRequest, canUndo, denyRequest, loadPeople, loadRequests,
  ownerCanReview, relatesTo, reopenRequest, undoRemoval,
} from '../lib/reviews'
import { errorMessage } from '../lib/requests'
import { photosOf } from '../utils/photos'
import { NO_BAND, NO_VENUE, bandIdsOf, bandNamesOf } from '../utils/shows'
import { formatShortDate, formatTime, splitDateTime } from '../utils/dates'
import { cityLong } from '../utils/city'
import { showToast } from '../utils/toast'
import { nameForEmail } from '../utils/team'
import SocialLogo from './SocialLogo'
import ConfirmDialog from './ConfirmDialog'
import UnverifiedTag from './UnverifiedTag'

const ACTION_LABELS = {
  new: 'New', update: 'Update', photo: 'Photo', delete: 'Remove', remove_band: 'Band removal', claim: 'Ownership',
}

// The filter tabs. `test` says whether a request belongs in that tab.
const KIND_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'show', label: 'Shows', test: (r) => r.kind === 'show' },
  { key: 'band', label: 'Bands', test: (r) => r.kind === 'band' },
  { key: 'venue', label: 'Venues', test: (r) => r.kind === 'venue' },
  { key: 'account', label: 'Account', test: (r) => r.kind === 'account' },
]
const ACTION_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'new', label: 'New', test: (r) => r.action === 'new' },
  { key: 'update', label: 'Updates', test: (r) => r.action === 'update' },
  { key: 'photo', label: 'Photos', test: (r) => r.action === 'photo' },
  { key: 'delete', label: 'Removals', test: (r) => r.action === 'delete' || r.action === 'remove_band' },
]

// Readable names for the fields a request can carry.
const FIELD_LABELS = {
  name: 'Name', genre: 'Genre', description: 'Description', price: 'Price', date: 'Date',
  venue: 'Venue', tags: 'Tags', contact: 'Contacts', band_id: 'Headliner', band_ids: 'Bands',
  images: 'Photos', reason: 'Reason', city: 'City',
  hide_saves: 'Hide save count', hide_rsvps: 'Hide RSVP count',
}
const labelFor = (field, req) => {
  if (field === 'images' && req.action === 'photo') return 'Requested photos'
  if (field === 'band_id' && req.action === 'remove_band') return 'Remove band'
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
  if (value === true) return 'Yes'
  if (value === false) return 'No'
  return value || '(empty)'
}

function RequestBoard({ mode }) {
  const isAdminMode = mode === 'admin'
  const { shows, bands, venues, refresh, ownedBandIds, ownedVenueIds } = useData()
  const owned = { bandIds: ownedBandIds, venueIds: ownedVenueIds }

  const [requests, setRequests] = useState([])
  const [history, setHistory] = useState([])
  const [people, setPeople] = useState({})
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState('pending')
  const [kindFilter, setKindFilter] = useState('all')
  const [actionFilter, setActionFilter] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef(null)
  // The request whose card is asking "are you sure?" ({ id, what: 'deny' | 'remove' }), if any.
  const [confirming, setConfirming] = useState(null)
  // The account request waiting on the "Are you sure this is a verified band?" popup.
  const [verifying, setVerifying] = useState(null)
  // Requests that were just handled: their cards fade out before leaving the list.
  const [leaving, setLeaving] = useState([])

  // Loads the requests (the database only returns the ones this account may see), keeps the
  // ones for this page, and looks up who sent / reviewed them.
  const reload = useCallback(async () => {
    const ownedNow = { bandIds: ownedBandIds, venueIds: ownedVenueIds }
    try {
      const { pending, history: handled } = await loadRequests()
      const mine = (list) => (isAdminMode ? list : list.filter((r) => relatesTo(r, ownedNow)))
      const pendingHere = isAdminMode ? pending : pending.filter((r) => ownerCanReview(r, ownedNow))
      setRequests(pendingHere)
      setHistory(mine(handled))
      setPeople(await loadPeople([...pendingHere, ...handled]))
      setLoadError('')
    } catch (err) {
      setLoadError(errorMessage(err))
    }
    setLoaded(true)
  }, [isAdminMode, ownedBandIds, ownedVenueIds])

  useEffect(() => {
    let ignore = false
    // Load now, and again whenever the tab comes back into view, so approvals made by someone
    // else (another admin, or the band / venue) show up.
    const load = () => !ignore && reload()
    load()
    window.addEventListener('focus', load)
    return () => {
      ignore = true
      window.removeEventListener('focus', load)
    }
  }, [reload])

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

  // ---------- Names ----------
  const bandName = (id) => bands.find((b) => b.id === id)?.name ?? NO_BAND
  // The existing show/band/venue a request is about (undefined for 'new' requests).
  const targetOf = (req) => {
    const list = { show: shows, band: bands, venue: venues }[req.kind]
    return list?.find((x) => x.id === req.target_id)
  }
  // A readable name for what a request is about.
  // (Deleted items fall back to the name saved with the request: target_name.)
  const nameFor = (req) => {
    if (req.kind === 'account') {
      const owned = req.band_id ? bands.find((b) => b.id === req.band_id) : venues.find((v) => v.id === req.venue_id)
      return owned?.name ?? req.target_name ?? 'Unknown item'
    }
    if (req.action === 'new') {
      if (req.kind !== 'show') return req.data.name
      // A show added with new bands / a new venue lists them too, marked "(new)".
      const waiting = req.data.waiting
      const names = waiting
        ? waiting.lineup.map((e) => (e.id ? bandName(e.id) : `${e.name} (new)`)).join(', ')
        : bandNamesOf(req.data, bands)
      const venue = req.data.venue || (waiting?.venue ? `${waiting.venue.name} (new)` : NO_VENUE)
      return `${names} @ ${venue}`
    }
    const item = targetOf(req)
    if (!item) return req.target_name ?? req.data?.name ?? 'Unknown item'
    return req.kind === 'show' ? `${bandNamesOf(item, bands)} @ ${item.venue}` : item.name
  }
  // Who someone is: their username, or (admins only) their email, or a stand-in.
  const personName = (id) => {
    const person = people[id]
    return person?.username || person?.email || 'An account'
  }
  const roleNote = (role) => (role === 'band' ? ' (band)' : role === 'venue' ? ' (venue)' : role === 'admin' ? ' (admin)' : '')
  // "Requested by Sam [Unverified] (band)", or "a guest" for logged-out visitors.
  const renderRequester = (req) => (
    req.requested_by ? (
      <>
        <strong>{personName(req.requested_by)}</strong>
        {people[req.requested_by] && !people[req.requested_by].verified && <> <UnverifiedTag /></>}
        {roleNote(req.requested_as)}
        {isAdminMode && people[req.requested_by]?.email && people[req.requested_by]?.username
          && <span className="admin__email"> · {people[req.requested_by].email}</span>}
      </>
    ) : <strong>a guest</strong>
  )
  // Who approved/denied it: admins by their team name, everyone else by username.
  const reviewerName = (req) => {
    if (req.reviewed_as === 'admin' && req.reviewed_by) return nameForEmail(req.reviewed_by)
    if (req.reviewed_by_id) return `${personName(req.reviewed_by_id)}${roleNote(req.reviewed_as)}`
    return req.reviewed_by ? nameForEmail(req.reviewed_by) : '—'
  }

  // ---------- How values look on a card ----------
  const renderPhotos = (urls) =>
    urls.length === 0 ? '(no photos)' : (
      <div className="admin__images">
        {urls.map((url, i) => <img key={`${url}-${i}`} src={url} alt={`Photo ${i + 1}`} className="admin__image" />)}
      </div>
    )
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
  const renderValue = (field, value) => {
    if (field === 'images' && Array.isArray(value)) return renderPhotos(value)
    if (field === 'image' && value) return <img src={value} alt="Submitted" className="admin__image" />
    if (field === 'band_id') return value ? bandName(value) : '(none)'
    if (field === 'band_ids' && Array.isArray(value)) return value.map(bandName).join(', ')
    if (field === 'contact') return renderContacts(value)
    if (field === 'city') return value?.name ? cityLong(value) : '(none)'
    if (field === 'date' && /^\d{4}-\d{2}-\d{2}/.test(value ?? '')) {
      // Shows can carry a time in the date: "2026-12-20T19:30" -> "12/20/2026 7:30 PM".
      const { date, time } = splitDateTime(value)
      return [formatShortDate(date), formatTime(time)].filter(Boolean).join(' ')
    }
    return formatValue(value)
  }
  // A new show sent together with new bands / a new venue (AddShowPage.jsx): the bands in
  // order and the venue, with the new ones marked. They're separate requests, approved on
  // their own; the show fills them in once they are.
  const renderWaiting = (data) => {
    const { lineup = [], venue } = data.waiting ?? {}
    const newTag = (kind) => <span className="admin__new-tag">New {kind}: approve its own request</span>
    return (
      <Fragment key="waiting">
        <div>
          <dt>{lineup.length > 1 ? 'Bands' : 'Band'}</dt>
          <dd>
            <ol className="admin__lineup">
              {lineup.map((e, i) => (
                <li key={e.id ?? e.link ?? i}>{e.id ? bandName(e.id) : <>{e.name} {newTag('band')}</>}</li>
              ))}
            </ol>
          </dd>
        </div>
        <div>
          <dt>Venue</dt>
          <dd>{venue ? <>{venue.name} {newTag('venue')}</> : (data.venue || '(none)')}</dd>
        </div>
      </Fragment>
    )
  }
  const currentValue = (item, field) => {
    if (!item) return undefined
    if (field === 'band_ids') return bandIdsOf(item)
    if (field === 'date' && item.dateTime) return item.dateTime // the date as saved, time included
    return item[field]
  }

  // ---------- Approve / deny / re-open / undo ----------
  // Takes a handled request off the list with a short fade, and adds it to History.
  const finish = (req, saved) => {
    setConfirming(null)
    setLeaving((ids) => [...ids, req.id])
    setTimeout(() => {
      setRequests((prev) => prev.filter((r) => r.id !== req.id))
      setLeaving((ids) => ids.filter((id) => id !== req.id))
    }, 250)
    setHistory((prev) => [saved, ...prev.filter((r) => r.id !== req.id)])
  }
  // Runs one review action, with the error (or "someone already did this") as a message.
  const run = async (action, req, doneMessage) => {
    try {
      const saved = await action(req)
      showToast(doneMessage, 'success')
      return saved
    } catch (err) {
      showToast(err instanceof AlreadyHandledError ? err.message : `Couldn’t do that: ${errorMessage(err)}`, 'error')
      if (err instanceof AlreadyHandledError) reload()
      return null
    }
  }

  const approve = async (req) => {
    const name = nameFor(req)
    const message = req.action === 'delete' ? `Removed: ${name}` : `Approved: ${name}`
    const saved = await run(approveRequest, req, message)
    if (saved) {
      finish(req, saved)
      await refresh() // reload the public lists so the change shows everywhere
      // Matching requests the database approved along with this one leave Pending too.
      setTimeout(reload, 300)
    }
  }
  const deny = async (req) => {
    const saved = await run(denyRequest, req, `Denied: ${nameFor(req)}`)
    if (saved) finish(req, saved)
  }
  const reopen = async (req) => {
    const saved = await run(reopenRequest, req, `Re-opened: ${nameFor(req)}`)
    if (!saved) return
    setHistory((prev) => prev.filter((r) => r.id !== req.id))
    setRequests((prev) => [...prev, saved].sort((a, b) => a.created_at.localeCompare(b.created_at)))
  }
  const undo = async (req) => {
    const saved = await run(undoRemoval, req, `${bandName(req.removes_band_ids[0])} is back on the show`)
    if (!saved) return
    setHistory((prev) => prev.map((r) => (r.id === req.id ? saved : r)))
    refresh()
  }
  // Approve: account requests first ask "Are you sure this is a verified band?", removals ask
  // inside the card, everything else goes straight through.
  const startApprove = (req) => {
    if (req.kind === 'account') setVerifying(req)
    else if (req.action === 'delete' || req.action === 'remove_band') setConfirming({ id: req.id, what: 'remove' })
    else approve(req)
  }

  if (!loaded) return <p className="empty-note">Loading…</p>
  if (loadError) return <p className="empty-note admin__error" role="alert">Couldn’t load requests: {loadError}</p>

  // ---------- The summary and the filters ----------
  const countOf = (kind) => requests.filter((r) => r.kind === kind).length
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  const kindTest = KIND_FILTERS.find((f) => f.key === kindFilter).test
  const actionTest = ACTION_FILTERS.find((f) => f.key === actionFilter).test
  const visible = requests.filter((r) => kindTest(r) && actionTest(r))
  // Owners never get account requests, so they don't need that filter.
  const kindFilters = isAdminMode ? KIND_FILTERS : KIND_FILTERS.filter((f) => f.key !== 'account')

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
  const activeLabels = [
    kindFilter !== 'all' && KIND_FILTERS.find((f) => f.key === kindFilter).label,
    actionFilter !== 'all' && ACTION_FILTERS.find((f) => f.key === actionFilter).label,
  ].filter(Boolean)
  const clearFilters = () => {
    setKindFilter('all')
    setActionFilter('all')
  }

  const TABS = [
    { key: 'pending', label: `Pending (${requests.length})` },
    { key: 'history', label: 'History' },
    ...(isAdminMode ? [
      { key: 'band-history', label: 'Band request history' },
      { key: 'venue-history', label: 'Venue request history' },
    ] : []),
  ]
  // Which handled requests each history tab lists.
  const historyFor = {
    history: history,
    'band-history': history.filter((r) => r.requested_as === 'band'),
    'venue-history': history.filter((r) => r.requested_as === 'venue'),
  }

  return (
    <>
      <div className="admin__tabs" role="group" aria-label="Which requests">
        {TABS.map((t) => (
          <button key={t.key} type="button" className="admin__tab" aria-pressed={tab === t.key}
            onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {tab === 'pending' ? (
        <>
          {requests.length > 0 && (
            <p className="admin__summary">
              <strong>{requests.length} pending</strong>
              <span className="admin__dot admin__dot--show">{plural(countOf('show'), 'show')}</span>
              <span className="admin__dot admin__dot--band">{plural(countOf('band'), 'band')}</span>
              <span className="admin__dot admin__dot--venue">{plural(countOf('venue'), 'venue')}</span>
              {isAdminMode && <span className="admin__dot admin__dot--account">{plural(countOf('account'), 'account')}</span>}
              <span className="admin__oldest">Oldest: {daysAgo(requests[0].created_at)}</span>
            </p>
          )}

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
                  {filterSection('Category', kindFilters, kindFilter, setKindFilter, actionTest)}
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
                const asking = confirming?.id === req.id ? confirming.what : null
                return (
                  <li key={req.id}
                    className={`admin__card admin__card--${req.kind} ${leaving.includes(req.id) ? 'admin__card--leaving' : ''}`}>
                    <p className="admin__meta">
                      <span className="admin__kind">{req.kind} · {ACTION_LABELS[req.action]}</span>
                      {formatShortDate(req.created_at.slice(0, 10))}
                    </p>
                    <h3 className="admin__title">{nameFor(req)}</h3>
                    <p className="admin__from">Requested by {renderRequester(req)}</p>

                    {req.kind === 'account' ? (
                      <dl className="admin__data">
                        <div><dt>Wants to own</dt><dd>{req.band_id ? 'Band' : 'Venue'}: {nameFor(req)}</dd></div>
                        <div><dt>Contact to verify</dt><dd>{req.data.contact || '(none)'}</dd></div>
                        <div>
                          <dt>Keep private?</dt>
                          <dd>{req.data.keep_private ? 'Yes, keep it off their profile' : 'No, show it on their profile'}</dd>
                        </div>
                      </dl>
                    ) : req.action === 'update' ? (
                      <CompareTable req={req} item={item} labelFor={labelFor}
                        renderValue={renderValue} currentValue={currentValue} />
                    ) : (
                      <dl className="admin__data">
                        {req.action === 'photo' && (
                          <div><dt>Current photos</dt><dd>{renderPhotos(photosOf(item))}</dd></div>
                        )}
                        {Object.entries(req.data ?? {})
                          .filter(([field]) => !(field === 'image' && 'images' in req.data))
                          // The code tying a new band / venue to its show is for the database only.
                          .filter(([field]) => field !== 'request_link')
                          // A show with new bands / a new venue: its "waiting" list shows the full
                          // lineup and venue instead (see renderWaiting).
                          .filter(([field]) => !(req.data.waiting && ['band_id', 'band_ids', 'venue'].includes(field)))
                          .map(([field, value]) => (field === 'waiting' ? renderWaiting(req.data) : (
                            <div key={field}><dt>{labelFor(field, req)}</dt><dd>{renderValue(field, value)}</dd></div>
                          )))}
                      </dl>
                    )}

                    {asking ? (
                      <div className="admin__confirm" role="group" aria-label="Confirm">
                        <p>
                          {asking === 'deny' ? 'Deny this request?'
                            : req.action === 'remove_band' ? `Take ${bandName(req.data.band_id)} off this show?`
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
                        <button type="button" className="button button--primary" onClick={() => startApprove(req)}>
                          {req.action === 'delete' || req.action === 'remove_band' ? 'Approve removal' : 'Approve'}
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
        <HistoryList list={historyFor[tab]} days={HISTORY_DAYS}
          renderRow={(req) => (
            <li key={req.id} className={`admin__history-row admin__card--${req.kind}`}>
              <span className="admin__kind">{req.kind} · {ACTION_LABELS[req.action]}</span>
              <span className="admin__history-name">
                {nameFor(req)}
                {req.action === 'remove_band' && <> — {bandName(req.data.band_id)}</>}
                <span className="admin__history-from">from {renderRequester(req)}</span>
              </span>
              <span className={`admin__status admin__status--${req.status}`}
                title={req.same_as ? 'Approved automatically: another request asking for the same thing was approved' : undefined}>
                {req.same_as ? 'Matched' : req.status}
              </span>
              <span className="admin__history-by">by <strong>{reviewerName(req)}</strong></span>
              <span className="admin__history-date">
                {formatShortDate((req.reviewed_at ?? req.created_at).slice(0, 10))}
              </span>
              {req.undone_at ? (
                <span className="admin__status admin__status--undone">Undone</span>
              ) : canUndo(req, owned, isAdminMode) ? (
                <button type="button" className="link-button" onClick={() => undo(req)}>Undo removal</button>
              ) : req.status === 'denied' && (isAdminMode || ownerCanReview(req, owned)) ? (
                // Only denied requests can be re-opened: an approved one has already changed the site.
                <button type="button" className="link-button" onClick={() => reopen(req)}>Re-open</button>
              ) : <span />}
            </li>
          )} />
      )}

      {verifying && (
        <ConfirmDialog
          message={`Are you sure this is a verified ${verifying.band_id ? 'band' : 'venue'}?`}
          onCancel={() => setVerifying(null)}
          onConfirm={async () => {
            await approve(verifying)
            setVerifying(null)
          }} />
      )}
    </>
  )
}

// An update request: what the item has now next to what's requested, changes highlighted.
function CompareTable({ req, item, labelFor: label, renderValue, currentValue }) {
  const fields = Object.entries(req.data).filter(([field]) => !(field === 'image' && 'images' in req.data))
  return (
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
              <th scope="row">{label(field, req)}</th>
              <td>{renderValue(field, now)}</td>
              <td className={changed ? 'admin__changed' : ''}>{renderValue(field, value)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function HistoryList({ list, days, renderRow }) {
  if (list.length === 0) return <p className="empty-note">Nothing here from the last {days} days.</p>
  return <ul className="admin__history">{list.map(renderRow)}</ul>
}

export default RequestBoard
