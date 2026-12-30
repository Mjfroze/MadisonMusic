// The ids in `column` ('band_id' / 'venue_id') of the owners rows belonging to `userId`: the
// starred (primary) one first, then oldest first. Used for the logged-in account
// (DataProvider) and for other people's profiles.
export function ownedIdsOf(owners, userId, column) {
  return owners
    .filter((o) => o.user_id === userId && o[column])
    .sort((a, b) => (b.is_primary === true) - (a.is_primary === true)
      || String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')))
    .map((o) => o[column])
}
