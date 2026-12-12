// The small gray "Unverified" tag shown next to a username when the account's email hasn't
// been verified yet (profiles.email_verified, see supabase/user_accounts.sql).
function UnverifiedTag() {
  return (
    <span className="unverified-tag" title="This account’s email hasn’t been verified yet">Unverified</span>
  )
}

export default UnverifiedTag
