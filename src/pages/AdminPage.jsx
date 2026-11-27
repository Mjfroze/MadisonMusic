// ==================================================
// AdminPage: where admins approve or deny requests. Reached at /#/admin.
// Logged out -> login form. Logged in but not an admin -> a message.
// Admin -> every pending request, oldest first, with Approve and Deny buttons.
// ==================================================

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAdmin } from '../hooks/useAdmin'
import { useData } from '../context/DataContext'
import { deleteItem } from '../lib/admin'
import { errorMessage } from '../lib/requests'
import { photosOf } from '../utils/photos'
import { NO_BAND, bandNamesOf } from '../utils/shows'

const ACTION_LABELS = { new: 'New', update: 'Update', photo: 'Photo', delete: 'Remove' }

// Turns one submitted value into readable text.
function formatValue(value) {
  // A list of contacts: "Instagram: @yolk, Website: yolk.com"
  if (Array.isArray(value) && value.some((v) => v && typeof v === 'object')) {
    return value.map(formatValue).join(', ') || '(none)'
  }
  if (Array.isArray(value)) return value.join(', ') || '(none)'
  if (value && typeof value === 'object') return `${value.type}: ${value.handle || '(none)'}`
  return value || '(empty)'
}

function AdminPage() {
  const { session, isAdmin, checking } = useAdmin()
  const { shows, bands, venues, refresh } = useData()
  const [requests, setRequests] = useState([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')

  // Load the pending requests once we know this is an admin.
  useEffect(() => {
    if (!isAdmin) return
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
    return () => {
      ignore = true
    }
  }, [isAdmin])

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

  // Shows one submitted field: images as pictures, band ids as band names.
  const renderValue = (field, value) => {
    if (field === 'images' && Array.isArray(value)) return renderPhotos(value)
    if (field === 'image' && value) {
      return <img src={value} alt="Submitted" className="admin__image" />
    }
    if (field === 'band_id') return bandName(value)
    if (field === 'band_ids' && Array.isArray(value)) return value.map(bandName).join(', ')
    return formatValue(value)
  }

  // Marks a request approved or denied and removes it from the list on screen.
  const setStatus = async (req, status) => {
    const { error } = await supabase.from('requests').update({ status }).eq('id', req.id)
    if (error) {
      alert(error.message)
      return
    }
    setRequests((prev) => prev.filter((r) => r.id !== req.id))
  }

  // Approving a removal deletes the item (lib/admin.js). Approving anything else copies the
  // request into the real table. Either way the request is then marked approved.
  const approve = async (req) => {
    if (req.action === 'delete') {
      const item = targetOf(req)
      if (!item) {
        alert('That item is already gone. Marking the request as done.')
      } else {
        if (!window.confirm(`Remove “${nameFor(req)}” from the site? This can’t be undone.`)) return
        try {
          await deleteItem(req.kind, req.target_id)
        } catch (err) {
          alert(errorMessage(err))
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
        alert(error.message)
        return
      }
    }
    await setStatus(req, 'approved')
    refresh() // reload the public lists so the change shows everywhere
  }

  const logOut = () => supabase.auth.signOut()

  if (checking) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }

  if (!session) {
    return (
      <div className="page">
        <form className="form-card" onSubmit={handleLogin}>
          <div className="form-card__header"><h2>Admin Login</h2></div>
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

  return (
    <div className="page">
      <div className="admin__top">
        <h2 className="section-title">Pending requests ({requests.length})</h2>
        <button type="button" className="button button--light" onClick={logOut}>Log out</button>
      </div>
      {requests.length === 0 ? (
        <p className="empty-note">Nothing to review right now.</p>
      ) : (
        <ul className="admin__list">
          {requests.map((req) => (
            <li key={req.id} className="admin__card">
              <p className="admin__meta">
                {req.kind} · {ACTION_LABELS[req.action]} ·{' '}
                {new Date(req.created_at).toLocaleDateString()}
              </p>
              <h3 className="admin__title">{nameFor(req)}</h3>
              <dl className="admin__data">
                {/* For photo requests, show the photos it has NOW above the requested ones,
                    so the admin can compare. `image` is skipped since it's just the cover. */}
                {req.action === 'photo' && (
                  <div>
                    <dt>current</dt>
                    <dd>{renderPhotos(photosOf(targetOf(req)))}</dd>
                  </div>
                )}
                {Object.entries(req.data)
                  .filter(([field]) => !(field === 'image' && 'images' in req.data))
                  .map(([field, value]) => (
                  <div key={field}>
                    <dt>{{ band_id: 'band', band_ids: req.action === 'update' ? 'bands after update' : 'all bands', images: req.action === 'photo' ? 'requested' : 'photos' }[field] ?? field}</dt>
                    <dd>{renderValue(field, value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="admin__actions">
                <button type="button" className="button button--primary"
                  onClick={() => approve(req)}>
                  {req.action === 'delete' ? 'Approve removal' : 'Approve'}
                </button>
                <button type="button" className="button button--light"
                  onClick={() => setStatus(req, 'denied')}>Deny</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default AdminPage
