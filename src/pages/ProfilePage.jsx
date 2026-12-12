// ---------------------------------------------------------------------------
// ProfilePage: the Profile screen. It shows the user's photo, username and bio at the top,
// then two boxes side by side: the band/venue they're part of, and their "Big Two" favorites
// (shown as small picture cards). The pencil "Edit" button in the top-right opens a popup
// for changing them. Anything not filled in yet shows a friendly "+ Add …" prompt instead,
// which opens that same popup.
//
// "Band & Venue" shows the band / venue this account RUNS (an admin approves that first).
// "+ Add your band" opens ClaimModal, which sends that request; while it waits, the card says so.
// A gray "Unverified" tag sits next to the username until the account's email is verified.
//
// The profile belongs to the user's account. While logged out, the page shows only
// "Not currently logged in" and a button to the Login page.
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { Link } from 'react-router-dom'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import EditProfileModal from '../components/EditProfileModal'
import ContactLink from '../components/ContactLink'
import ClaimModal from '../components/ClaimModal'
import UnverifiedTag from '../components/UnverifiedTag'
import FollowListModal from '../components/FollowListModal'
import { useFollows } from '../hooks/useFollows'
import FavoriteButton from '../components/FavoriteButton'
import { useData } from '../context/DataContext'
import { coverOf } from '../utils/photos'
import { contactsOf } from '../utils/contact'
import { isDark } from '../utils/colors'

// Finds the band/venue whose name matches (ignoring capitals and extra spaces), or undefined.
function findByName(items, name) {
  const wanted = name.trim().toLowerCase()
  return items.find((item) => item.name.toLowerCase() === wanted)
}

function ProfilePage() {
  // `updateProfile` is the function (from DataProvider) that saves profile changes.
  const {
    profile, bands, venues, updateProfile, user, authChecking, refresh,
    emailVerified, ownedBandIds, ownedVenueIds, pendingClaims, owners,
  } = useData()

  // Is the edit popup open? useState remembers this between redraws. It starts as false (closed).
  const [editing, setEditing] = useState(false)
  const openEditor = () => setEditing(true)
  // Which "Add your band / venue" popup is open: 'band', 'venue', or null.
  const [claiming, setClaiming] = useState(null)
  // Following / Followers: the lists, and which one's popup is open ('following', 'followers', null).
  const { following, followers } = useFollows(user?.id)
  const [followList, setFollowList] = useState(null)
  // The saved socials/contacts (rows with no handle are left out).
  const contacts = contactsOf({ contact: profile.contacts })

  if (authChecking) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }

  // Logged out: nothing else on the page until they log in.
  if (!user) {
    return (
      <div className="page profile-signed-out">
        <p className="profile-signed-out__note">Not currently logged in</p>
        <Link to="/login" state={{ from: '/profile' }} className="button button--primary profile-signed-out__button">
          Register/login
        </Link>
      </div>
    )
  }

  return (
    <div className="page profile">
      {/* The Edit button: a pencil icon (an SVG drawing) with the word "Edit" under it.
          The CSS places it under the MM logo in the top-right corner. Clicking it opens the popup. */}
      <button type="button" className="edit-button" onClick={openEditor}>
        <svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor" aria-hidden="true">
          <path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25Zm17.7-10.2a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z" />
        </svg>
        <span>Edit</span>
      </button>

      {/* The top of the page: the photo on the left, sitting on top of a colored card that comes
          out from behind it. The card is a username banner (favorite color, lined up with the
          top of the photo) joined to a bio box (second favorite color) holding the bio and the
          socials, reaching at least the bottom of the photo. Text turns white on dark colors.
          On light colors, "theme-light" keeps the text dark even when the site is in dark mode. */}
      <div className="profile__top" style={{ '--photo-size': '240px' }}>
        {/* The round photo (or a gray person icon if there's none). Clicking it asks whether to
            take a new picture with the camera or upload one. */}
        <ProfilePhotoPicker photo={profile.photo} size={240} onChange={(photo) => updateProfile({ photo })} />
        <div className="profile__card">
          <div
            className={`profile__banner ${isDark(profile.favColor) ? 'profile--on-dark' : 'theme-light'}`}
            style={{ background: profile.favColor }}
          >
            {profile.username ? (
              <h2 className="profile__name">{profile.username}</h2>
            ) : (
              <AddButton onClick={openEditor} className="profile__name-add">Add a username</AddButton>
            )}
            {!emailVerified && <UnverifiedTag />}
            {/* On the right of the banner: click either to see the accounts. */}
            <div className="profile__follows">
              <button type="button" onClick={() => setFollowList('following')}>
                Following: <strong>{following.length}</strong>
              </button>
              <button type="button" onClick={() => setFollowList('followers')}>
                Followers: <strong>{followers.length}</strong>
              </button>
            </div>
          </div>
          <div
            className={`profile__text ${isDark(profile.favColor2) ? 'profile--on-dark' : 'theme-light'}`}
            style={{ background: profile.favColor2 }}
          >
            {profile.bio ? (
              <p className="profile__bio">{profile.bio}</p>
            ) : (
              <AddButton onClick={openEditor}>Add a bio</AddButton>
            )}
            {/* Socials/contacts in a row under the bio (wrapping to a new row when out of space):
                each is its logo plus the clickable handle. */}
            {contacts.length > 0 ? (
              <ul className="profile__contacts" aria-label="Socials and contacts">
                {contacts.map((c, i) => (
                  <li key={`${c.type}-${i}`}><ContactLink contact={c} showType={false} logoSize={24} /></li>
                ))}
              </ul>
            ) : (
              <AddButton onClick={openEditor}>Add your socials</AddButton>
            )}
          </div>
        </div>
      </div>

      {/* The two boxes. They sit side by side on wide screens and stack on narrow ones. */}
      <div className="profile__boxes">
        {/* The band the user plays in and the venue they run, as two picture cards (dark red box). */}
        <section className="panel panel--outline panel--scene" aria-labelledby="scene-heading">
          <h2 id="scene-heading" className="panel__title">Band &amp; Venue</h2>
          <div className="bigtwo">
            <OwnedCard label="My band" kind="band" items={bands} ownedIds={ownedBandIds} owners={owners} userId={user.id}
              pendingId={pendingClaims.find((c) => c.band_id)?.band_id} onAdd={() => setClaiming('band')} />
            <OwnedCard label="My venue" kind="venue" items={venues} ownedIds={ownedVenueIds} owners={owners} userId={user.id}
              pendingId={pendingClaims.find((c) => c.venue_id)?.venue_id} onAdd={() => setClaiming('venue')} />
          </div>
        </section>

        {/* "Big Two": the user's favorite local band and venue, as two picture cards (deep blue box). */}
        <section className="panel panel--outline panel--bigtwo" aria-labelledby="bigtwo-heading">
          <h2 id="bigtwo-heading" className="panel__title">
            {profile.username ? `${profile.username}’s Big Two` : 'Big Two'}
          </h2>
          <div className="bigtwo">
            <FavoriteCard label="Favorite band" addLabel="Add a favorite band" name={profile.favBand} items={bands} basePath="/bands" onAdd={openEditor} />
            <FavoriteCard label="Favorite venue" addLabel="Add a favorite venue" name={profile.favVenue} items={venues} basePath="/venues" onAdd={openEditor} />
          </div>
        </section>
      </div>

      {/* A link that looks like a peach button with a dark orange border. */}
      <Link to="/my-music" className="button button--peach profile__music">My Music</Link>

      {/* The popup is drawn ONLY while `editing` is true. We pass it the current profile to edit,
          the band/venue lists (for autocomplete), what to do on Save, and what to do on close. */}
      {followList && (
        <FollowListModal which={followList} people={followList === 'following' ? following : followers}
          onClose={() => setFollowList(null)} />
      )}

      {claiming && (
        <ClaimModal kind={claiming} onClose={(sent) => {
          setClaiming(null)
          if (sent) refresh() // shows the new "waiting for approval" card (or the approved one)
        }} />
      )}

      {editing && (
        <EditProfileModal
          profile={profile}
          bands={bands}
          venues={venues}
          onSave={updateProfile}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  )
}

// A soft "+ Add …" button shown in place of anything not filled in yet. It opens the Edit popup.
function AddButton({ onClick, className = '', children }) {
  return (
    <button type="button" className={`profile-add ${className}`} onClick={onClick}>
      <span aria-hidden="true">+</span> {children}
    </button>
  )
}

// The band / venue this account runs: its picture card once approved, a "waiting for
// approval" card while the request is pending, or a "+ Add your band" button.
// Under it: the contact they gave to verify themselves, if they chose not to keep it private.
function OwnedCard({ label, kind, items, ownedIds, pendingId, onAdd, owners, userId }) {
  const owned = items.find((x) => ownedIds.includes(x.id))
  if (owned) {
    const contact = owners.find((o) => o.user_id === userId && o[`${kind}_id`] === owned.id)?.public_contact
    return (
      <div>
        <FavoriteCard label={label} name={owned.name} items={items} basePath={`/${kind}s`} />
        {contact && <p className="fav-card__contact">Contact: {contact}</p>}
      </div>
    )
  }
  const pending = items.find((x) => x.id === pendingId)
  if (pending) {
    return (
      <div className="fav-card fav-card--pending">
        <span className="fav-card__plus" aria-hidden="true">⏳</span>
        <span className="fav-card__label">{pending.name}</span>
        <span className="fav-card__name">Waiting for the team to verify</span>
      </div>
    )
  }
  return (
    <button type="button" className="fav-card fav-card--empty" onClick={onAdd}>
      <span className="fav-card__plus" aria-hidden="true">+</span>
      <span className="fav-card__label">Add your {kind}</span>
    </button>
  )
}

// One picture card (used in both the Band & Venue and Big Two boxes): the band's/venue's
// cover photo with a small label and its name under it.
// It links to that band's/venue's page when the name matches one in the app.
// With no favorite picked yet, it shows a dashed "+ Add" card that opens the Edit popup.
function FavoriteCard({ label, addLabel, name, items, basePath, onAdd }) {
  if (!name) {
    return (
      <button type="button" className="fav-card fav-card--empty" onClick={onAdd}>
        <span className="fav-card__plus" aria-hidden="true">+</span>
        <span className="fav-card__label">{addLabel}</span>
      </button>
    )
  }

  const match = findByName(items, name)
  const content = (
    <>
      {match ? (
        <img className="fav-card__image" src={coverOf(match)} alt="" />
      ) : (
        // A name the app doesn't know about: no photo to show, so use a music-note tile.
        <span className="fav-card__image fav-card__image--blank" aria-hidden="true">♪</span>
      )}
      <span className="fav-card__label">{label}</span>
      <span className="fav-card__name">{match ? match.name : name}</span>
    </>
  )

  if (!match) return <div className="fav-card">{content}</div>

  // A known band/venue: the card links to its page, with a heart on the photo's top-right
  // corner to save it to My Music (it appears on hover until saved, like the other cards).
  // The heart sits NEXT TO the link, not inside it (a button inside a link isn't allowed).
  const kind = basePath === '/bands' ? 'band' : 'venue'
  return (
    <div className="fav-card-wrap">
      <Link to={`${basePath}/${match.id}`} className="fav-card">{content}</Link>
      <FavoriteButton kind={kind} id={match.id} name={match.name} className="media-card__fav" />
    </div>
  )
}

export default ProfilePage
