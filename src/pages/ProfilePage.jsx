// ---------------------------------------------------------------------------
// ProfilePage: the Profile screen. It shows the user's photo, username and bio at the top,
// then two boxes side by side: the band/venue they're part of, and their "Big Two" favorites
// (shown as small picture cards). The pencil "Edit" button in the username banner opens a popup
// for changing them. Anything not filled in yet shows a friendly "+ Add …" prompt instead,
// which opens that same popup.
//
// The "Band" / "Venue" / "Band & Venue" box shows what this account RUNS (an admin approves
// that first). It's only there when they run one; otherwise the Big Two box sits centered alone.
// Adding or removing a band / venue happens in the Edit Profile popup (OwnershipField.jsx).
// A gray "Unverified" tag sits next to the username until the account's email is verified.
//
// The profile belongs to the user's account. While logged out, the page shows only
// "Not currently logged in" and a button to the Login page.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import MyMusic from '../components/MyMusic'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import EditProfileModal from '../components/EditProfileModal'
import SettingsModal from '../components/SettingsModal'
import ContactLink from '../components/ContactLink'
import UnverifiedTag from '../components/UnverifiedTag'
import FollowListModal from '../components/FollowListModal'
import { useFollows } from '../hooks/useFollows'
import FavoriteButton from '../components/FavoriteButton'
import { useData } from '../context/DataContext'
import { coverOf } from '../utils/photos'
import { contactsOf } from '../utils/contact'
import { baseColor, fillStyle, isDark, isPattern, patternImage } from '../utils/colors'

// The colors for a box drawn in a favorite color: its border and heading strip use the color
// (a pattern's base color), and a pattern is also drawn on the heading strip.
// The Band & Venue and Big Two boxes: border and heading strip in the favorite color (`value`),
// the inside in the second favorite color (`inside`, its pattern too if it's one).
const panelColors = (value, inside) => ({
  '--panel-accent': baseColor(value), '--panel-pattern': patternImage(value), '--fill-base': baseColor(value),
  backgroundColor: baseColor(inside), backgroundImage: patternImage(inside) ?? 'none',
  '--inside-base': baseColor(inside),
})
// White text inside those boxes when the second favorite color is dark, and a soft outline
// around the text when it's a pattern (so the words read over dots and stripes).
const insideClass = (inside) =>
  `${isDark(inside) ? 'profile--on-dark' : ''} ${isPattern(inside) ? 'inside-patterned' : ''}`

// Finds the band/venue whose name matches (ignoring capitals and extra spaces), or undefined.
function findByName(items, name) {
  const wanted = name.trim().toLowerCase()
  return items.find((item) => item.name.toLowerCase() === wanted)
}

function ProfilePage() {
  // `updateProfile` is the function (from DataProvider) that saves profile changes.
  const {
    profile, bands, venues, updateProfile, user, authChecking,
    emailVerified, ownedBandIds, ownedVenueIds, privacy,
  } = useData()

  // Is the edit popup open? useState remembers this between redraws. It starts as false (closed).
  // `editing` is false (closed), true (open), or the name of the box to start in, like
  // 'favBand' ("+ Add a favorite band" opens the popup at Big Two, typing in that box).
  const [editing, setEditing] = useState(false)
  const openEditor = () => setEditing(true)
  // Is the Settings popup (the gear) open?
  const [settingsOpen, setSettingsOpen] = useState(false)
  // Following / Followers: the lists, and which one's popup is open ('following', 'followers', null).
  const { following, followers } = useFollows(user?.id)
  const [followList, setFollowList] = useState(null)
  // Links to My Music (the old /my-music address, the home page's "Spotlighted Bands" title)
  // open this page with { scrollTo: 'my-music' }: once the profile is showing, scroll down to it.
  const location = useLocation()
  const scrollTarget = location.state?.scrollTo
  const ready = !authChecking && Boolean(user)
  useEffect(() => {
    if (ready && scrollTarget) document.getElementById(scrollTarget)?.scrollIntoView()
  }, [ready, scrollTarget])
  // The saved socials/contacts (rows with no handle are left out).
  const contacts = contactsOf({ contact: profile.contacts })

  if (authChecking) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }

  // The band and venue this account runs (undefined if none).
  const myBand = bands.find((b) => ownedBandIds.includes(b.id))
  const myVenue = venues.find((v) => ownedVenueIds.includes(v.id))
  const sceneTitle = myBand && myVenue ? 'Band & Venue' : myBand ? 'Band' : 'Venue'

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
    // Two parts: the profile itself, then My Music under it (kept outside the profile's box so
    // the profile's bigger text sizes don't apply to the My Music cards).
    <>
    <div className="page profile">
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
            className={`profile__banner ${isDark(profile.favColor) ? 'profile--on-dark' : 'theme-light'} ${isPattern(profile.favColor) ? 'is-patterned' : ''}`}
            style={fillStyle(profile.favColor)}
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
              {/* The Edit button: a small pencil and the word "Edit". Opens the edit popup. */}
              <button type="button" className="profile__edit" onClick={openEditor}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25Zm17.7-10.2a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z" />
                </svg>
                Edit
              </button>
              {/* The Settings button: just a gear. Opens the Settings popup (privacy, accessibility). */}
              <button type="button" className="profile__settings" onClick={() => setSettingsOpen(true)}
                aria-label="Settings" title="Settings">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M19.14 12.94a7.07 7.07 0 0 0 .06-.94 7.07 7.07 0 0 0-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7 7 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7 7 0 0 0-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7.07 7.07 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.5.38 1.05.7 1.63.94l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54a7 7 0 0 0 1.63-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" />
                </svg>
              </button>
            </div>
          </div>
          <div
            className={`profile__text ${isDark(profile.favColor2) ? 'profile--on-dark' : 'theme-light'} ${isPattern(profile.favColor2) ? 'is-patterned' : ''}`}
            style={fillStyle(profile.favColor2)}
          >
            {profile.bio ? (
              <p className="profile__bio">{profile.bio}</p>
            ) : (
              <AddButton onClick={openEditor}>Add a bio</AddButton>
            )}
            {/* Socials/contacts in a row under the bio (wrapping to a new row when out of space):
                each is its logo plus the clickable handle. */}
            {/* (No socials yet: nothing shows here. They're added in the Edit popup.) */}
            {contacts.length > 0 && (
              <ul className="profile__contacts" aria-label="Socials and contacts">
                {contacts.map((c, i) => (
                  <li key={`${c.type}-${i}`}><ContactLink contact={c} showType={false} logoSize={24} /></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* The boxes. They sit side by side on wide screens and stack on narrow ones. With only
          the Big Two box, "--single" centers it. */}
      <div className={`profile__boxes ${myBand || myVenue ? '' : 'profile__boxes--single'}`}>
        {/* The band / venue this account runs, as picture cards (dark red box). Left out when
            they run neither. With just one card, "--single" centers it. */}
        {(myBand || myVenue) && (
          <section className={`panel panel--outline panel--scene ${isDark(profile.favColor) ? '' : 'panel--light-accent'} ${isPattern(profile.favColor) ? 'is-patterned' : ''} ${insideClass(profile.favColor2)}`}
            style={panelColors(profile.favColor, profile.favColor2)} aria-labelledby="scene-heading">
            <h2 id="scene-heading" className="panel__title">{sceneTitle}</h2>
            <div className={`bigtwo ${myBand && myVenue ? '' : 'bigtwo--single'}`}>
              {myBand && (
                <div>
                  <FavoriteCard label="My band" name={myBand.name} items={bands} basePath="/bands" />
                  <HiddenNote privacy={privacy} item="band" />
                </div>
              )}
              {myVenue && (
                <div>
                  <FavoriteCard label="My venue" name={myVenue.name} items={venues} basePath="/venues" />
                  <HiddenNote privacy={privacy} item="venue" />
                </div>
              )}
            </div>
          </section>
        )}

        {/* "Big Two": the user's favorite local band and venue, as two picture cards (deep blue box). */}
        <section className={`panel panel--outline panel--bigtwo ${isDark(profile.favColor) ? '' : 'panel--light-accent'} ${isPattern(profile.favColor) ? 'is-patterned' : ''} ${insideClass(profile.favColor2)}`}
          style={panelColors(profile.favColor, profile.favColor2)} aria-labelledby="bigtwo-heading">
          <h2 id="bigtwo-heading" className="panel__title">
            {profile.username ? `${profile.username}’s Big Two` : 'Big Two'}
          </h2>
          <div className="bigtwo">
            <FavoriteCard label="Favorite band" addLabel="Add a favorite band" name={profile.favBand} items={bands} basePath="/bands" onAdd={() => setEditing('favBand')} />
            <FavoriteCard label="Favorite venue" addLabel="Add a favorite venue" name={profile.favVenue} items={venues} basePath="/venues" onAdd={() => setEditing('favVenue')} />
          </div>
        </section>
      </div>

      {/* The popup is drawn ONLY while `editing` is true. We pass it the current profile to edit,
          the band/venue lists (for autocomplete), what to do on Save, and what to do on close. */}
      {followList && (
        <FollowListModal which={followList} people={followList === 'following' ? following : followers}
          onClose={() => setFollowList(null)} />
      )}

      {settingsOpen && (
        <SettingsModal profile={profile} onChange={updateProfile} onClose={() => setSettingsOpen(false)} />
      )}

      {editing && (
        <EditProfileModal
          profile={profile}
          bands={bands}
          venues={venues}
          onSave={updateProfile}
          onClose={() => setEditing(false)}
          focusField={typeof editing === 'string' ? editing : null}
        />
      )}
    </div>

    <MyMusic id="my-music" />
    </>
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

// Under your band / venue card: who else can see it, when Settings > Privacy hides it.
// (Others viewing your profile won't see the card at all.) Nothing when it's public.
function HiddenNote({ privacy, item }) {
  const fromPublic = privacy.private || privacy.public?.[item]
  if (!fromPublic) return null
  const fromFollowers = privacy.followers?.[item]
  return (
    <p className="profile__hidden-note">
      <span aria-hidden="true">🔒</span> {fromFollowers ? 'Only you can see this' : 'Only your followers can see this'}
    </p>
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
