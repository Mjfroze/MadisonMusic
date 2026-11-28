import { Link } from 'react-router-dom'

// Shows a name as a link to its page IF that name matches an item in `items`; otherwise plain text.
// Example: <EntityLink name="Radiohead" items={bands} basePath="/bands" /> links to /bands/<id>
// when a band named Radiohead exists.
// The comparison ignores capital letters and extra spaces.
function EntityLink({ name, items, basePath }) {
  const match = items.find((item) => item.name.toLowerCase() === name.trim().toLowerCase())
  return match ? <Link to={`${basePath}/${match.id}`}>{match.name}</Link> : <span>{name}</span>
}

export default EntityLink
