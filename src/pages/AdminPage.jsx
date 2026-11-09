// ==================================================
// AdminPage: where admins approve or deny requests. Reached at /#/admin.
// Logged out -> login form. Logged in but not an admin -> a message.
// Admin -> every pending request, oldest first, with Approve and Deny buttons.
// ==================================================

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAdmin } from '../hooks/useAdmin'
import { useData } from '../context/DataContext'

const ACTION_LABELS = { new: 'New', update: 'Update', photo: 'Photo' }

// Turns one submitted value into readable text.
function formatValue(value) {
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
  const bandName = (id) => bands.find((b) => b.id === id)?.name ?? 'Unknown band'
  const nameFor = (req) => {
    if (req.action === 'new') {
      return req.kind === 'show' ? `${bandName(req.data.band_id)} @ ${req.data.venue}` : req.data.name
    }
    const list = { show: shows, band: bands, venue: venues }[req.kind]
    const item = list.find((x) => x.id === req.target_id)
    if (!item) return 'Unknown item'
    return req.kind === 'show' ? `${bandName(item.bandId)} @ ${item.venue}` : item.name
  }

  // Shows one submitted field: images as pictures, band ids as band names.
  const renderValue = (field, value) => {
    if (field === 'image' && value) {
      return <img src={value} alt="Submitted" className="admin__image" />
    }
    if (field === 'band_id') return bandName(value)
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

  // Approving copies the request into the real table, then marks it approved.
  const approve = async (req) => {
    const table = `${req.kind}s` // 'show' -> 'shows', 'band' -> 'bands', 'venue' -> 'venues'
    const { error } =
      req.action === 'new'
        ? await supabase.from(table).insert(req.data)
        : await supabase.from(table).update(req.data).eq('id', req.target_id)
    if (error) {
      alert(error.message)
      return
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
                {Object.entries(req.data).map(([field, value]) => (
                  <div key={field}>
                    <dt>{field === 'band_id' ? 'band' : field}</dt>
                    <dd>{renderValue(field, value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="admin__actions">
                <button type="button" className="button button--primary"
                  onClick={() => approve(req)}>Approve</button>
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
