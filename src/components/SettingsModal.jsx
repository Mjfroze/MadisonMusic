import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSectionNav } from '../hooks/useSectionNav'
import { useOverlay } from '../hooks/useOverlay'
import { showToast } from '../utils/toast'
import { useData } from '../context/DataContext'

// The three color theme choices in the Accessibility section, each with a small icon.
const THEMES = [
  { value: 'light', label: 'Light', icon: <SunIcon /> },
  { value: 'dark', label: 'Dark', icon: <MoonIcon /> },
  { value: 'system', label: 'Match my device', icon: <DeviceIcon /> },
]

// The things that can be hidden, in the order they're listed in Privacy. `key` is the name
// saved in the database (see part 2 of supabase/pending_changes.sql).
const PRIVACY_ITEMS = [
  { key: 'music', label: 'Hide My Music' },
  { key: 'likes', label: 'Hide My Likes' },
  { key: 'rsvps', label: 'Hide My RSVPs' },
  // For reviews of shows / bands / venues (coming later): hidden ones show "Anonymous"
  // instead of the username.
  { key: 'reviews', label: 'Hide My Reviews' },
  { key: 'band', label: 'Hide My Band' },
  { key: 'venue', label: 'Hide My Venue' },
]

// The sections, in order. The left column lists them; clicking one scrolls to it.
const SECTIONS = [
  { id: 'privacy', label: 'Privacy' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'account', label: 'Account' },
]
const SECTION_IDS = SECTIONS.map((s) => s.id)

// The Settings popup, opened with the gear on the Profile page.
// Two columns: a skinny list of sections on the left, and the sections themselves on the right
// (they scroll; clicking a name on the left scrolls to that section).
// Changes are a DRAFT until Save (in the footer along the bottom) is pressed. Closing with the X,
// Escape, or a click outside throws them away.
// Props:
//   profile  - the current profile (holds the Accessibility settings: theme, reduceMotion)
//   onChange - saves Accessibility changes, e.g. onChange({ theme: 'dark' }) (DataProvider's updateProfile)
//   onClose  - closes the popup
function SettingsModal({ profile, onChange, onClose }) {
  const titleId = useId()
  const themeId = useId()
  const boxRef = useRef(null)
  // The left-column links: which section is on screen (highlighted), and scrolling to one.
  const { scrollRef, sectionId, current, goTo } = useSectionNav(SECTION_IDS, profile.reduceMotion)
  useOverlay(true, onClose, boxRef)

  // The drafts: copies of the saved settings that the switches change until Save.
  const { privacy, updatePrivacy, user, signOut } = useData()
  const [draftPrivacy, setDraftPrivacy] = useState(privacy)
  const [draftA11y, setDraftA11y] = useState({ theme: profile.theme ?? 'light', reduceMotion: Boolean(profile.reduceMotion) })
  const [saving, setSaving] = useState(false)

  // Save: Accessibility is saved on this device; Privacy to the account (only if it changed).
  // If the privacy save fails, the popup stays open (updatePrivacy shows what went wrong).
  const save = async () => {
    setSaving(true)
    onChange(draftA11y)
    const privacyChanged = JSON.stringify(draftPrivacy) !== JSON.stringify(privacy)
    if (privacyChanged && !(await updatePrivacy(draftPrivacy))) {
      setSaving(false)
      return
    }
    showToast('Settings saved', 'success')
    onClose()
  }

  return (
    // A click on the dark backdrop itself (not inside the popup) closes it.
    <div className="modal-backdrop modal-backdrop--center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={boxRef} className="modal form-card settings" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="form-card__header">
          <h2 id={titleId}>Settings</h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close settings">×</button>
        </div>

        <div className="settings__body">
          {/* The skinny left column: one link per section. */}
          <nav className="settings__nav" aria-label="Settings sections">
            {SECTIONS.map(({ id, label }) => (
              <button key={id} type="button" className="settings__link"
                aria-current={current === id ? 'true' : undefined} onClick={() => goTo(id)}>
                {label}
              </button>
            ))}
          </nav>

          {/* The right column: every section, one after another. It scrolls on its own. */}
          <div ref={scrollRef} className="settings__content">
            <section id={sectionId('privacy')} className="settings__section" aria-labelledby={`${titleId}-privacy`}>
              <h3 id={`${titleId}-privacy`} className="settings__title">Privacy</h3>
              <PrivacySettings privacy={draftPrivacy} onChange={setDraftPrivacy} />
            </section>

            {/* ACCESSIBILITY: dark mode and reduced motion. They're saved on this device (not the
                account) and applied to the whole site by useTheme.js once Save is pressed. */}
            <section id={sectionId('accessibility')} className="settings__section" aria-labelledby={`${titleId}-accessibility`}>
              <h3 id={`${titleId}-accessibility`} className="settings__title">Accessibility</h3>
              <fieldset className="a11y-settings">
                <legend>Color theme</legend>
                {/* Real radio buttons (arrow keys move between them, screen readers say "1 of 3"),
                    drawn as pills by the CSS. */}
                <div className="theme-choice">
                  {THEMES.map(({ value, label, icon }) => (
                    <div key={value} className="theme-choice__option">
                      <input type="radio" id={`${themeId}-${value}`} name={themeId} value={value}
                        className="visually-hidden" checked={draftA11y.theme === value}
                        onChange={() => setDraftA11y((d) => ({ ...d, theme: value }))} />
                      <label htmlFor={`${themeId}-${value}`}>{icon}{label}</label>
                    </div>
                  ))}
                </div>
                <span className="field__hint">“Match my device” follows your phone or computer’s light/dark setting.</span>
              </fieldset>
              <div className="a11y-settings">
                <label className="a11y-check">
                  <input type="checkbox" checked={draftA11y.reduceMotion}
                    onChange={(e) => setDraftA11y((d) => ({ ...d, reduceMotion: e.target.checked }))} />
                  <span>
                    Reduce motion
                    <small>Turns off animations and stops photo slideshows from moving on their own.</small>
                  </span>
                </label>
              </div>
            </section>

            {/* ACCOUNT: who's logged in, logging out, and switching to another account. These
                happen straight away (they don't wait for Save). */}
            <section id={sectionId('account')} className="settings__section" aria-labelledby={`${titleId}-account`}>
              <h3 id={`${titleId}-account`} className="settings__title">Account</h3>
              <p className="account-settings__email">
                Logged in as <strong>{user?.email}</strong>
              </p>
              <div className="account-settings__actions">
                <button type="button" className="button button--light" onClick={() => { onClose(); signOut() }}>
                  Log out
                </button>
                {/* Opens the Login page. Only once the new email and password work is this
                    account logged out and the other one logged in; a wrong password changes
                    nothing. */}
                <Link to="/login" state={{ switchAccount: true, from: '/profile' }} className="button button--light"
                  onClick={onClose}>
                  Log in to a different account
                </Link>
              </div>
            </section>
          </div>
        </div>

        {/* The footer along the bottom, with the Save button in the middle. */}
        <div className="settings__footer">
          <button type="button" className="settings__save" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

// PRIVACY, in layers. The switches change the draft (`privacy`, via `onChange`); Save saves it.
//   - "Private Account": hides everything from the public (people who don't follow you).
//     While it's on, the Public switches all show as on and can't be changed. Turning it off
//     brings back whatever they were set to before.
//   - Public column: what's hidden from everyone.
//   - Followers column: what's ALSO hidden from your followers. Followers are part of
//     "everyone", so they can always see what's public: a Followers switch can only be used
//     once that thing is hidden from the public (otherwise it's grayed out).
// The two columns share their rows (CSS subgrid), so each switch lines up with the one beside
// it even when the notes under the headings are different lengths.
// The database enforces these too (can_view in supabase/pending_changes.sql).
function PrivacySettings({ privacy, onChange }) {
  const { ownedBandIds, ownedVenueIds } = useData()
  const ids = useId()
  // "Hide My Band" / "Hide My Venue" only show for accounts that run one.
  const items = PRIVACY_ITEMS.filter(({ key }) =>
    (key !== 'band' || ownedBandIds.length > 0) && (key !== 'venue' || ownedVenueIds.length > 0))
  const isPrivate = Boolean(privacy.private)
  const hiddenFromPublic = (key) => isPrivate || Boolean(privacy.public?.[key])

  // Flips one switch: `column` is 'public' or 'followers'.
  const setHidden = (column, key, hide) =>
    onChange({ ...privacy, [column]: { ...privacy[column], [key]: hide } })
  // How many rows each column spans: heading, note, then one per switch.
  const rows = { gridRow: `span ${items.length + 2}` }

  return (
    <div className="privacy">
      <PrivacySwitch id={`${ids}-private`} label="Private Account" checked={isPrivate}
        hint="Only your followers can see your activity."
        onChange={(on) => onChange({ ...privacy, private: on })} />

      <div className="privacy__columns">
        <div className="privacy__column" style={rows}>
          <h4 className="privacy__heading">Public</h4>
          <p className="privacy__note">Hidden from everyone</p>
          {items.map(({ key, label }) => (
            <PrivacySwitch key={key} id={`${ids}-public-${key}`} label={label}
              checked={hiddenFromPublic(key)} disabled={isPrivate}
              onChange={(on) => setHidden('public', key, on)} />
          ))}
        </div>
        <div className="privacy__column" style={rows}>
          <h4 className="privacy__heading">Followers</h4>
          <p className="privacy__note">Also hidden from your followers. Hide it from the public first.</p>
          {items.map(({ key, label }) => (
            <PrivacySwitch key={key} id={`${ids}-followers-${key}`} label={label}
              checked={hiddenFromPublic(key) && Boolean(privacy.followers?.[key])}
              disabled={!hiddenFromPublic(key)}
              onChange={(on) => setHidden('followers', key, on)} />
          ))}
        </div>
      </div>
    </div>
  )
}

// One on/off switch (a real checkbox drawn as a sliding pill). Grayed out when `disabled`.
// Only the switch itself is clickable, not the words next to it: the wrapper is a plain <div>
// (not a <label>, which would make the words clickable too). Screen readers still read the
// words as the switch's name through aria-labelledby / aria-describedby.
function PrivacySwitch({ id, label, hint, checked, disabled = false, onChange }) {
  return (
    <div className={`switch switch--toggle-only privacy__switch ${disabled ? 'switch--disabled' : ''}`}>
      <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled}
        aria-labelledby={`${id}-label`} aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__track" aria-hidden="true"><span className="switch__thumb" /></span>
      <span className="switch__text">
        <span id={`${id}-label`}>{label}</span>
        {hint && <small id={`${id}-hint`}>{hint}</small>}
      </span>
    </div>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
    </svg>
  )
}

function DeviceIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  )
}

export default SettingsModal
