import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ItemSelect from './ItemSelect'
import { useData } from '../context/DataContext'
import { useOverlay } from '../hooks/useOverlay'
import { errorMessage, submitRequest } from '../lib/requests'
import { showToast } from '../utils/toast'

// The popup for adding a band or venue to your profile (opened from the Profile page).
// It sends an "account" request: an admin checks the contact given, and once they approve,
// this account runs that band / venue (it can edit it and its shows without requests).
// Props: `kind` ('band' or 'venue'), `onClose`.
function ClaimModal({ kind, onClose }) {
  const { bands, venues, ownedBandIds, ownedVenueIds, pendingClaims } = useData()
  const isBand = kind === 'band'
  const label = isBand ? 'Band' : 'Venue'
  // Not ones they already run, or already asked for.
  const taken = isBand
    ? [...ownedBandIds, ...pendingClaims.map((c) => c.band_id)]
    : [...ownedVenueIds, ...pendingClaims.map((c) => c.venue_id)]
  const items = (isBand ? bands : venues).filter((x) => !taken.includes(x.id))

  const [targetId, setTargetId] = useState('')
  const [contact, setContact] = useState('')
  const [keepPrivate, setKeepPrivate] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const titleId = useId()
  const ids = useId()
  const formRef = useRef(null)
  useOverlay(true, onClose, formRef)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!targetId) return setError(`Pick your ${kind}.`)
    if (!contact.trim()) return setError('Add a contact so we can verify it’s you.')
    setBusy(true)
    setError('')
    try {
      const name = items.find((x) => x.id === targetId)?.name
      const result = await submitRequest({
        kind: 'account',
        action: 'claim',
        data: { target_kind: kind, target_id: targetId, contact: contact.trim(), keep_private: keepPrivate },
      })
      // (submitRequest reloads the account when it was approved on the spot; otherwise the new
      // pending request shows on the next load. Reload either way, so the profile shows it.)
      showToast(result.autoApproved
        ? `${name} is now on your profile.`
        : `Sent! The team will verify it’s you, then ${name} will appear on your profile.`, 'success')
      onClose(true)
    } catch (err) {
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form ref={formRef} className={`modal form-card form-card--${kind}`} role="dialog" aria-modal="true"
        aria-labelledby={titleId} onSubmit={handleSubmit} noValidate>
        <div className="form-card__header">
          <h2 id={titleId}>Add your {kind}</h2>
          <button type="button" className="close-x" onClick={() => onClose()} aria-label="Close">×</button>
        </div>

        <ItemSelect label={label} items={items} nameOf={(x) => x.name} value={targetId}
          onChange={(e) => setTargetId(e.target.value)} />
        <p className="field__hint claim__missing">
          Not listed? <Link to={`/add-music/${kind}`} onClick={() => onClose()}>Add your {kind} to Madison Music</Link> first.
        </p>

        <div className="field">
          <label className="field__label claim__heading" htmlFor={`${ids}-contact`}>Contact to verify it’s you</label>
          <p id={`${ids}-why`} className="claim__why">
            This is private information only viewed by our admin team. When you add a {kind} to your
            profile you will be able to have admin controls over your {kind}. Please provide a contact
            so we can verify this is an authentic request.
          </p>
          <textarea id={`${ids}-contact`} className="claim__contact" value={contact} aria-describedby={`${ids}-why`}
            onChange={(e) => setContact(e.target.value)} placeholder="@yourband or (123)456-7890" />
        </div>

        {/* A real checkbox drawn as an on/off switch (role="switch" so screen readers say "on"/"off"). */}
        <label className="switch">
          <input type="checkbox" role="switch" checked={keepPrivate}
            onChange={(e) => setKeepPrivate(e.target.checked)} aria-describedby={`${ids}-private`} />
          <span className="switch__track" aria-hidden="true"><span className="switch__thumb" /></span>
          <span className="switch__text">
            Keep this private?
            <small id={`${ids}-private`}>Toggle on to keep this information off of your public profile</small>
          </span>
        </label>

        {error && <p className="form-card__error" role="alert">{error}</p>}
        <button type="submit" className="button button--primary form-card__submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </div>
  )
}

export default ClaimModal
