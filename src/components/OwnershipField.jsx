import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useData } from '../context/DataContext'
import { errorMessage, submitRequest } from '../lib/requests'
import { showToast } from '../utils/toast'
import AddBubble from './AddBubble'

// The "Your band" or "Your venue" part of the Edit Profile popup. Under that heading:
//   - each band / venue this account runs, with a Remove button (asks "are you sure?" first) and,
//     when there's more than one, a star to make it the primary one (first in the profile's
//     carousel; only one can be starred);
//   - each one it asked for, while the team checks it's really them;
//   - an "Add your band" (or "Add another band") dropdown, always there, with no limit. Picking
//     one opens the rest underneath: a contact to verify it's you, the "Keep this private?"
//     switch, and a Send request button.
// "Keep this private?" hides the fact that they run it: once approved, the database turns on
// Hide My Band / Hide My Venue in Settings > Privacy (part 3 of supabase/pending_changes.sql).
// The contact they give is only ever seen by admins.
// Sending makes an "account" request (gray on the Admin page). Once an admin approves it, this
// account can edit that band / venue and its shows without sending requests.
// These act right away with their own buttons; the popup's Save button doesn't change them.
// Props: `kind` ('band' or 'venue'), `onLeave` (closes the Edit Profile popup when following the
// "Not listed?" link, which opens the Add Band / Add Venue form as a popup over the Profile page).
function OwnershipField({ kind, onLeave }) {
  const { user, bands, venues, ownedBandIds, ownedVenueIds, primaryBandId, primaryVenueId, pendingClaims, refresh } = useData()
  const isBand = kind === 'band'
  const location = useLocation() // the page behind: the Add form opens as a popup over it
  const all = isBand ? bands : venues
  const ownedIds = isBand ? ownedBandIds : ownedVenueIds
  const pendingIds = pendingClaims.map((c) => (isBand ? c.band_id : c.venue_id)).filter(Boolean)

  // In the order the profile shows them: the starred one first.
  const owned = ownedIds.map((id) => all.find((x) => x.id === id)).filter(Boolean)
  // The starred one: the one they picked, or (if none) the first, which is the cover anyway.
  const primaryId = (isBand ? primaryBandId : primaryVenueId) ?? owned[0]?.id
  const pending = all.filter((x) => pendingIds.includes(x.id))
  // The dropdown leaves out ones they already run or already asked for.
  const choices = all.filter((x) => !ownedIds.includes(x.id) && !pendingIds.includes(x.id))

  const [targetId, setTargetId] = useState('')
  const [contact, setContact] = useState('')
  const [keepPrivate, setKeepPrivate] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // The id of the band / venue whose "Remove" was pressed, waiting for Yes or Cancel.
  const [removing, setRemoving] = useState(null)
  const ids = useId()
  const hasAny = owned.length > 0 || pending.length > 0
  // Once they run (or asked for) one, an "Add another" button stands in for the dropdown until
  // it's clicked, like "Add another band" in Add Show.
  const [adding, setAdding] = useState(false)
  const showPicker = !hasAny || adding

  const sendRequest = async () => {
    if (!contact.trim()) return setError('Add a contact so we can verify it’s you.')
    setBusy(true)
    setError('')
    try {
      const name = all.find((x) => x.id === targetId)?.name
      const result = await submitRequest({
        kind: 'account',
        action: 'claim',
        data: { target_kind: kind, target_id: targetId, contact: contact.trim(), keep_private: keepPrivate },
      })
      showToast(result.autoApproved
        ? `${name} is now on your profile.`
        : `Sent! The team will verify it’s you, then ${name} will appear on your profile.`, 'success')
      setTargetId('')
      setContact('')
      setKeepPrivate(false)
      setAdding(false)
      await refresh() // shows it as "waiting" (or as yours, if it was approved on the spot)
    } catch (err) {
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
    }
    setBusy(false)
  }

  // Star a band / venue as the primary one (part 7 of supabase/pending_changes.sql).
  const makePrimary = async (item) => {
    if (item.id === primaryId) return
    setBusy(true)
    setError('')
    const { error: err } = await supabase.rpc('set_primary_owner', { p_kind: kind, p_id: item.id })
    if (err) {
      setError(`Sorry, that didn’t go through. ${/function|schema cache/i.test(err.message) ? 'Primary bands and venues aren’t set up yet (run supabase/pending_changes.sql).' : errorMessage(err)}`)
    } else {
      showToast(`${item.name} is now your primary ${kind}.`, 'success')
      await refresh()
    }
    setBusy(false)
  }

  const remove = async (item) => {
    setBusy(true)
    setError('')
    const { data, error: err } = await supabase.from('owners').delete()
      .eq('user_id', user.id).eq(`${kind}_id`, item.id).select()
    // No error but nothing deleted: the database rule letting owners remove themselves is missing.
    if (err || !data?.length) {
      setError(`Sorry, that didn’t go through. ${err ? errorMessage(err) : 'Removing isn’t set up yet (run supabase/pending_changes.sql).'}`)
    } else {
      showToast(`${item.name} was removed from your profile.`, 'success')
      setRemoving(null)
      await refresh()
    }
    setBusy(false)
  }

  return (
    <div className="ownership">
      {hasAny && (
        <h4 className="ownership__heading">Your {kind}{owned.length + pending.length > 1 ? 's' : ''}</h4>
      )}
      {owned.map((item) => (
        <div key={item.id} className="ownership__owned">
          <div className="ownership__row">
            {removing === item.id ? (
              // Asked right here (not in a second popup) so Escape can't close both at once.
              <div className="ownership__confirm" role="alert">
                <span>Remove {item.name} from your profile? You’ll no longer be able to edit it without a request.</span>
                <span className="ownership__actions">
                  <button type="button" className="button button--danger" disabled={busy} onClick={() => remove(item)}>
                    {busy ? 'Removing…' : 'Yes, remove'}
                  </button>
                  <button type="button" className="button button--light" disabled={busy} onClick={() => setRemoving(null)}>Cancel</button>
                </span>
              </div>
            ) : (
              <>
                <span className="ownership__name">
                  {/* The primary star: only when there's more than one to choose from. */}
                  {owned.length > 1 && (
                    <button type="button" className="ownership__star" disabled={busy}
                      aria-pressed={item.id === primaryId}
                      aria-label={item.id === primaryId ? `${item.name} is your primary ${kind}` : `Make ${item.name} your primary ${kind}`}
                      title={item.id === primaryId ? `Primary ${kind}` : `Make primary ${kind}`}
                      onClick={() => makePrimary(item)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z" />
                      </svg>
                    </button>
                  )}
                  {item.name}
                </span>
                <button type="button" className="ownership__remove" onClick={() => setRemoving(item.id)}>
                  Remove <span aria-hidden="true">✕</span>
                </button>
              </>
            )}
          </div>
        </div>
      ))}

      {pending.map((item) => (
        <div key={item.id} className="ownership__row ownership__row--pending">
          <span className="ownership__name">{item.name}</span>
          <span className="ownership__waiting">Waiting for the team to verify</span>
        </div>
      ))}

      {/* "Add another …" (no limit): a button first, then the dropdown. Choosing one opens the
          rest underneath. */}
      {!showPicker && <AddBubble onClick={() => setAdding(true)}>Add another {kind}</AddBubble>}
      {showPicker && <>
          <label className="field">
            <span className={`field__label ${hasAny ? 'field__label--minor' : ''}`}>{hasAny ? `Add another ${kind}` : `Add your ${kind}`}</span>
            <select autoFocus={adding} value={targetId} onChange={(e) => { setTargetId(e.target.value); setError('') }}>
              <option value="">{hasAny ? `Choose a ${kind}` : `I don’t run a ${kind}`}</option>
              {choices.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <p className="field__hint claim__missing">
            Not listed?{' '}
            {/* `background` keeps the Profile page showing behind the form's popup (see App.jsx),
                instead of going to the Add Music page. */}
            <Link to={`/add-music/${kind}`} state={{ background: location }} onClick={onLeave}>
              Add your {kind} to Madison Music
            </Link>{' '}
            first.
          </p>

          {targetId && (
            <div className="ownership__details">
              <div className="field">
                <label className="field__label claim__heading" htmlFor={`${ids}-contact`}>Contact to verify it’s you</label>
                <p id={`${ids}-why`} className="claim__why">
                  This is private information only viewed by our admin team. When you add a {kind} to your
                  profile you will be able to have admin controls over your {kind}. Please provide a contact
                  so we can verify this is an authentic request.
                </p>
                <textarea id={`${ids}-contact`} className="claim__contact" value={contact} aria-describedby={`${ids}-why`}
                  onChange={(e) => setContact(e.target.value)} placeholder={`@your${kind} or (123)456-7890`} />
              </div>

              {/* A real checkbox drawn as an on/off switch (role="switch" so screen readers say "on"/"off"). */}
              <label className="switch">
                <input type="checkbox" role="switch" checked={keepPrivate}
                  onChange={(e) => setKeepPrivate(e.target.checked)} aria-describedby={`${ids}-private`} />
                <span className="switch__track" aria-hidden="true"><span className="switch__thumb" /></span>
                <span className="switch__text">
                  Keep this private?
                  <small id={`${ids}-private`}>Toggle on to keep this {kind} off of your public profile</small>
                </span>
              </label>

              <button type="button" className="button button--primary" disabled={busy} onClick={sendRequest}>
                {busy ? 'Sending…' : 'Send request'}
              </button>
            </div>
          )}
      </>}

      {error && <p className="form-card__error" role="alert">{error}</p>}
    </div>
  )
}

export default OwnershipField
