// ---------------------------------------------------------------------------
// ProfilePage: the Profile screen. It shows the user's photo, username and bio at the top,
// then two boxes side by side: the band/venue they're part of, and their "Big Two" favorites
// (shown as small picture cards). The pencil "Edit" button in the username banner opens a popup
// for changing them. Anything not filled in yet shows a friendly "+ Add …" prompt instead,
// which opens that same popup.
//
// The "Band(s)" / "Venue(s)" / "Band & Venue" box shows what this account RUNS (an admin approves
// that first), as a carousel when there are several, the starred one first. It's only there when they run one; otherwise the Big Two box sits centered alone.
// Adding or removing a band / venue happens in the Edit Profile popup (OwnershipField.jsx).
// A gray "Unverified" tag sits next to the username until the account's email is verified.
//
// The profile belongs to the user's account. While logged out, the page shows only
// "Not currently logged in" and a button to the Login page.
//
// The same page shows OTHER people's profiles too, at /u/<their id> (from the Community search
// or a follower list), read-only: no Edit, Settings or "+ Add" prompts, and a "+ Follow" button
// under their Following / Followers counts. What shows follows their Settings > Privacy choices,
// which the database enforces: bands / venues they hide aren't sent, and neither is their My
// Music when they hide it.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import MyMusic from '../components/MyMusic'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import EditProfileModal from '../components/EditProfileModal'
import SettingsModal from '../components/SettingsModal'
import ContactLink from '../components/ContactLink'
import UnverifiedTag from '../components/UnverifiedTag'
import FollowListModal from '../components/FollowListModal'
import { follow, unfollow, useFollows } from '../hooks/useFollows'
import { usePublicProfile } from '../hooks/usePublicProfile'
import Avatar from '../components/Avatar'
import { ownedIdsOf } from '../utils/owners'
import { showToast } from '../utils/toast'
import { errorMessage } from '../lib/requests'
import FavoriteButton from '../components/FavoriteButton'
import { useData } from '../context/DataContext'
import { coverOf } from '../utils/photos'
import { contactsOf } from '../utils/contact'
import { UNPICKED_FAV_COLOR, UNPICKED_FAV_COLOR2, baseColor, fillStyle, isDark, isPattern, patternImage } from '../utils/colors'
import CardCarousel from '../components/CardCarousel'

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
    profile: myProfile, bands, venues, updateProfile, user, authChecking,
    emailVerified: myEmailVerified, ownedBandIds: myBandIds, ownedVenueIds: myVenueIds, privacy, owners, refresh,
  } = useData()
  // /u/<id>: someone else's profile (your own id there just shows your own profile).
  const { userId: routeId } = useParams()
  const viewedId = routeId && routeId !== user?.id ? routeId : null
  const isOwn = !viewedId
  // Bumped after following / unfollowing: what they share with followers may change.
  const [followVersion, setFollowVersion] = useState(0)
  const other = usePublicProfile(viewedId, followVersion)
  // Whose profile is showing. (Someone else's starts from the same light grays as a new profile.)
  const profile = isOwn ? myProfile
    : { favColor: UNPICKED_FAV_COLOR, favColor2: UNPICKED_FAV_COLOR2, ...other.profile }
  const emailVerified = isOwn ? myEmailVerified : other.emailVerified
  const ownedBandIds = isOwn ? myBandIds : ownedIdsOf(owners, viewedId, 'band_id')
  const ownedVenueIds = isOwn ? myVenueIds : ownedIdsOf(owners, viewedId, 'venue_id')

  // Is the edit popup open? useState remembers this between redraws. It starts as false (closed).
  // `editing` is false (closed), true (open), or the name of the box to start in, like
  // 'favBand' ("+ Add a favorite band" opens the popup at Big Two, typing in that box).
  const [editing, setEditing] = useState(false)
  const openEditor = () => setEditing(true)
  // Is the Settings popup (the gear) open?
  const [settingsOpen, setSettingsOpen] = useState(false)
  // Following / Followers: the lists, and which one's popup is open ('following', 'followers', null).
  const { following, followers, reload: reloadFollows } = useFollows(isOwn ? user?.id : viewedId)
  const [followList, setFollowList] = useState(null)
  // Someone else's profile: do you follow them? (You're in their followers list.)
  const amFollowing = Boolean(user) && followers.some((p) => p.id === user.id)
  const [followBusy, setFollowBusy] = useState(false)
  const toggleFollow = async () => {
    setFollowBusy(true)
    try {
      if (amFollowing) await unfollow(user.id, viewedId)
      else await follow(user.id, viewedId)
      reloadFollows()
      // Load their music and the band / venue owners again, which may now show more (or less).
      setFollowVersion((v) => v + 1)
      await refresh()
    } catch (err) {
      showToast(`Sorry, that didn’t go through. ${errorMessage(err)}`, 'error')
    }
    setFollowBusy(false)
  }
  // Unfollow from your own Following list.
  const unfollowFromList = async (personId) => {
    try {
      await unfollow(user.id, personId)
      reloadFollows()
    } catch (err) {
      showToast(`Sorry, that didn’t go through. ${errorMessage(err)}`, 'error')
    }
  }
  // Links to My Music (the old /my-music address, the home page's "Spotlighted Bands" title)
  // open this page with { scrollTo: 'my-music' }: once the profile is showing, scroll down to it.
  const location = useLocation()
  const scrollTarget = location.state?.scrollTo
  const ready = isOwn ? !authChecking && Boolean(user) : !other.loading
  useEffect(() => {
    if (ready && scrollTarget) document.getElementById(scrollTarget)?.scrollIntoView()
  }, [ready, scrollTarget])
  // The saved socials/contacts (rows with no handle are left out).
  const contacts = contactsOf({ contact: profile.contacts })

  if (isOwn ? authChecking : other.loading) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }
  if (!isOwn && other.notFound) {
    return <div className="page"><p className="empty-note">We couldn’t find that account.</p></div>
  }

  // The bands and venues this account runs, the starred (primary) one first.
  const myBands = ownedBandIds.map((id) => bands.find((b) => b.id === id)).filter(Boolean)
  const myVenues = ownedVenueIds.map((id) => venues.find((v) => v.id === id)).filter(Boolean)
  const myBand = myBands[0]
  const myVenue = myVenues[0]
  const bandWord = myBands.length > 1 ? 'Bands' : 'Band'
  const venueWord = myVenues.length > 1 ? 'Venues' : 'Venue'
  const sceneTitle = myBand && myVenue ? `${bandWord} & ${venueWord}` : myBand ? bandWord : venueWord
  // One card, or a carousel when there's more than one (the primary is the first, the "cover").
  const ownedCards = (list, kind) => {
    const cards = list.map((x) => (
      <FavoriteCard key={x.id} label={`${isOwn ? 'My ' : ''}${kind}${list.length > 1 ? 's' : ''}`} name={x.name}
        items={kind === 'band' ? bands : venues} basePath={kind === 'band' ? '/bands' : '/venues'} />
    ))
    return cards.length > 1 ? <CardCarousel cards={cards} label={`${isOwn ? 'Your' : 'Their'} ${kind}s`} /> : cards[0]
  }

  // Logged out: nothing else on your own profile until you log in.
  if (isOwn && !user) {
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
        {isOwn ? (
          <ProfilePhotoPicker photo={profile.photo} size={240} onChange={(photo) => updateProfile({ photo })} />
        ) : (
          <div className="profile-photo profile-photo--static"><Avatar src={profile.photo} size={240} /></div>
        )}
        <div className="profile__card">
          <div
            className={`profile__banner ${isDark(profile.favColor) ? 'profile--on-dark' : 'theme-light'} ${isPattern(profile.favColor) ? 'is-patterned' : ''}`}
            style={fillStyle(profile.favColor)}
          >
            {profile.username || !isOwn ? (
              <h2 className="profile__name">{profile.username || 'Unnamed account'}</h2>
            ) : (
              <AddButton onClick={openEditor} className="profile__name-add">Add a username</AddButton>
            )}
            {!emailVerified && <UnverifiedTag />}
            {/* On the right of the banner: click either to see the accounts. On someone else's
                profile the "+ Follow" button sits under them. */}
            <div className="profile__follow-area">
            <div className="profile__follows">
              <button type="button" onClick={() => setFollowList('following')}>
                Following: <strong>{following.length}</strong>
              </button>
              <button type="button" onClick={() => setFollowList('followers')}>
                Followers: <strong>{followers.length}</strong>
              </button>
              {/* The Edit button: a small pencil and the word "Edit". Opens the edit popup. */}
              {isOwn && <>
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
              </>}
            </div>
            {!isOwn && (user ? (
              <button type="button" className={`follow-button ${amFollowing ? 'follow-button--on' : ''}`}
                disabled={followBusy} onClick={toggleFollow} aria-pressed={amFollowing}>
                {amFollowing ? <>Following <span aria-hidden="true">✓</span></> : <><PlusIcon /> Follow</>}
              </button>
            ) : (
              // Logged out: following needs an account.
              <Link to="/login" state={{ from: location.pathname }} className="follow-button">
                <PlusIcon /> Follow
              </Link>
            ))}
            </div>
          </div>
          <div
            className={`profile__text ${isDark(profile.favColor2) ? 'profile--on-dark' : 'theme-light'} ${isPattern(profile.favColor2) ? 'is-patterned' : ''}`}
            style={fillStyle(profile.favColor2)}
          >
            {profile.bio ? (
              <p className="profile__bio">{profile.bio}</p>
            ) : isOwn && (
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
                  {ownedCards(myBands, 'band')}
                  {isOwn && <HiddenNote privacy={privacy} item="band" />}
                </div>
              )}
              {myVenue && (
                <div>
                  {ownedCards(myVenues, 'venue')}
                  {isOwn && <HiddenNote privacy={privacy} item="venue" />}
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
            <FavoriteCard label="Favorite band" addLabel="Add a favorite band" emptyLabel="No favorite band yet"
              name={profile.favBand} items={bands} basePath="/bands" onAdd={isOwn ? () => setEditing('favBand') : null} />
            <FavoriteCard label="Favorite venue" addLabel="Add a favorite venue" emptyLabel="No favorite venue yet"
              name={profile.favVenue} items={venues} basePath="/venues" onAdd={isOwn ? () => setEditing('favVenue') : null} />
          </div>
        </section>
      </div>

      {/* The popup is drawn ONLY while `editing` is true. We pass it the current profile to edit,
          the band/venue lists (for autocomplete), what to do on Save, and what to do on close. */}
      {followList && (
        <FollowListModal which={followList} people={followList === 'following' ? following : followers}
          onClose={() => setFollowList(null)}
          // Your own Following list gets an Unfollow button on each row.
          onUnfollow={isOwn && followList === 'following' ? unfollowFromList : null}
          showSearch={isOwn} />
      )}

      {isOwn && settingsOpen && (
        <SettingsModal profile={profile} onChange={updateProfile} onClose={() => setSettingsOpen(false)} />
      )}

      {isOwn && editing && (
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

    {isOwn ? <MyMusic id="my-music" /> : (
      <MyMusic id="my-music" viewing favorites={other.favorites} username={profile.username} />
    )}
    </>
  )
}

// The "+" on the Follow button.
function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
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
function FavoriteCard({ label, addLabel, emptyLabel, name, items, basePath, onAdd }) {
  // Someone else's profile with nothing picked: a plain dashed card (nothing to click).
  if (!name && !onAdd) {
    return (
      <div className="fav-card fav-card--empty fav-card--none">
        <span className="fav-card__label">{emptyLabel}</span>
      </div>
    )
  }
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
